"""routers/projects.py — Project CRUD, team assignment, file upload, overview."""
import json
import os
import shutil
from datetime import datetime
from pathlib import Path
from typing import List, Optional

import httpx
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import settings
from core.database import get_db
from core.models.project import Project, ProjectMember, ProjectStatus
from core.models.flag import DeadlineFlag
from core.models.project_file import ProjectFile
from core.schemas.flag import DeadlineFlagOut
from core.models.project_team_invitation import ProjectTeamInvitation
from core.models.task import Task, TaskCategory, TaskStatus
from core.models.team import Team
from core.models.user import User
from core.schemas.project import ProjectCreate, ProjectOut, ProjectUpdate
from core.schemas.project_team_invitation import (
    ProjectCreateResponse,
    ProjectTeamInvitationOut,
    TeamAssignmentResult,
    TeamBriefOut,
)
from core.utils.dependencies import get_current_user
from core.utils.project_helpers import (
    assign_teams_to_project,
    require_project_access,
    require_project_chef,
    serialize_project,
)

router = APIRouter(prefix="/projects", tags=["Projects"])

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads" / "projects"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


class AssignTeamsRequest(BaseModel):
    team_usernames: List[str]


class ProjectOverviewOut(BaseModel):
    project: ProjectOut
    task_count: int
    tasks_done: int
    estimated_cost: Optional[float] = None
    estimated_duration_days: Optional[int] = None
    files: List[dict] = []


def _team_chef_id(team: Team) -> Optional[int]:
    return team.lead_id


@router.post("", response_model=ProjectCreateResponse, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=ProjectCreateResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = Project(
        name=payload.name,
        description=payload.description,
        location=payload.location,
        budget=payload.budget,
        start_date=payload.start_date,
        end_date=payload.end_date,
        status=ProjectStatus.active,
        company_id=current_user.company_id,
        created_by=current_user.id,
        project_chef_id=current_user.id,
    )
    db.add(project)
    await db.flush()

    db.add(
        ProjectMember(
            project_id=project.id,
            user_id=current_user.id,
            role="project_chef",
        )
    )

    team_usernames = payload.team_usernames or []
    invited, failed = await assign_teams_to_project(db, project, team_usernames, current_user)
    await db.commit()
    await db.refresh(project)

    team_results = []
    for inv in invited:
        team_res = await db.execute(select(Team).where(Team.id == inv.team_id))
        team = team_res.scalar_one_or_none()
        team_results.append(
            TeamAssignmentResult(
                username=team.username if team and team.username else str(inv.team_id),
                status="invited",
                invitation_id=inv.id,
                team_id=inv.team_id,
            )
        )
    for uname in failed:
        team_results.append(TeamAssignmentResult(username=uname, status="not_found"))

    return ProjectCreateResponse(
        project_id=project.id,
        project_name=project.name,
        status=project.status.value,
        team_results=team_results,
        failed_usernames=failed,
    )


@router.get("", response_model=List[ProjectOut])
@router.get("/", response_model=List[ProjectOut])
async def list_projects(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from core.models.team import TeamMember, TeamProject

    direct = await db.execute(
        select(Project)
        .outerjoin(ProjectMember, ProjectMember.project_id == Project.id)
        .where(
            (Project.created_by == current_user.id)
            | (ProjectMember.user_id == current_user.id)
        )
        .distinct()
    )
    direct_projects = direct.scalars().all()

    team_proj = await db.execute(
        select(Project)
        .join(TeamProject, TeamProject.project_id == Project.id)
        .join(TeamMember, TeamMember.team_id == TeamProject.team_id)
        .where(TeamMember.user_id == current_user.id)
        .distinct()
    )
    team_projects = team_proj.scalars().all()

    seen = set()
    projects = []
    for p in [*direct_projects, *team_projects]:
        if p.id not in seen:
            seen.add(p.id)
            projects.append(p)

    if current_user.company_id:
        company_res = await db.execute(
            select(Project).where(Project.company_id == current_user.company_id)
        )
        for p in company_res.scalars().all():
            if p.id not in seen:
                seen.add(p.id)
                projects.append(p)

    return [serialize_project(p) for p in projects]


@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await require_project_access(project_id, current_user, db)
    return serialize_project(project)


@router.get("/{project_id}/overview", response_model=ProjectOverviewOut)
async def get_project_overview(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await require_project_access(project_id, current_user, db)
    tasks_res = await db.execute(select(Task).where(Task.project_id == project_id))
    tasks = tasks_res.scalars().all()
    files_res = await db.execute(select(ProjectFile).where(ProjectFile.project_id == project_id))
    files = files_res.scalars().all()

    return ProjectOverviewOut(
        project=serialize_project(project),
        task_count=len(tasks),
        tasks_done=sum(1 for t in tasks if t.status == TaskStatus.done),
        estimated_cost=project.estimated_cost,
        estimated_duration_days=project.estimated_duration_days,
        files=[
            {
                "id": f.id,
                "filename": f.filename,
                "file_type": f.file_type,
                "estimated_cost": f.estimated_cost,
                "estimated_duration_days": f.estimated_duration_days,
            }
            for f in files
        ],
    )


@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await require_project_chef(project_id, current_user, db)
    data = payload.dict(exclude_unset=True)

    if "project_chef_id" in data and data["project_chef_id"]:
        new_chef = data["project_chef_id"]
        mem_res = await db.execute(
            select(ProjectMember).where(
                ProjectMember.project_id == project_id,
                ProjectMember.user_id == new_chef,
            )
        )
        if not mem_res.scalar_one_or_none():
            db.add(ProjectMember(project_id=project_id, user_id=new_chef, role="project_chef"))
        project.project_chef_id = new_chef
        data.pop("project_chef_id", None)

    if "status" in data and data["status"]:
        try:
            project.status = ProjectStatus(data["status"])
        except ValueError:
            pass
        data.pop("status", None)

    for field, value in data.items():
        setattr(project, field, value)

    project.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(project)
    return serialize_project(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await require_project_chef(project_id, current_user, db)
    await db.delete(project)
    await db.commit()


@router.get("/{project_id}/team-invitations", response_model=List[ProjectTeamInvitationOut])
async def get_project_team_invitations(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(project_id, current_user, db)
    result = await db.execute(
        select(ProjectTeamInvitation).where(ProjectTeamInvitation.project_id == project_id)
    )
    invitations = result.scalars().all()
    response = []
    for inv in invitations:
        team_res = await db.execute(select(Team).where(Team.id == inv.team_id))
        team = team_res.scalar_one_or_none()
        team_brief = (
            TeamBriefOut(
                id=team.id,
                name=team.name,
                username=team.username,
                chef_id=_team_chef_id(team),
            )
            if team
            else None
        )
        response.append(
            ProjectTeamInvitationOut(
                id=inv.id,
                project_id=inv.project_id,
                team_id=inv.team_id,
                invited_by=inv.invited_by,
                status=inv.status.value,
                created_at=inv.created_at,
                team=team_brief,
            )
        )
    return response


@router.post("/{project_id}/assign-teams", response_model=List[TeamAssignmentResult])
async def assign_teams(
    project_id: int,
    payload: AssignTeamsRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await require_project_chef(project_id, current_user, db)
    invited, failed = await assign_teams_to_project(db, project, payload.team_usernames, current_user)
    await db.commit()

    results = []
    for inv in invited:
        team_res = await db.execute(select(Team).where(Team.id == inv.team_id))
        team = team_res.scalar_one_or_none()
        results.append(
            TeamAssignmentResult(
                username=team.username if team and team.username else str(inv.team_id),
                status="invited",
                invitation_id=inv.id,
                team_id=inv.team_id,
            )
        )
    for uname in failed:
        results.append(TeamAssignmentResult(username=uname, status="not_found"))
    return results


@router.get("/{project_id}/flags", response_model=List[DeadlineFlagOut])
async def get_project_flags(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(project_id, current_user, db)
    result = await db.execute(
        select(DeadlineFlag)
        .where(DeadlineFlag.project_id == project_id, DeadlineFlag.is_dismissed == False)  # noqa: E712
        .order_by(DeadlineFlag.triggered_at.desc())
    )
    return result.scalars().all()


@router.post("/{project_id}/files", status_code=status.HTTP_201_CREATED)
async def upload_project_file(
    project_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await require_project_chef(project_id, current_user, db)

    ext = Path(file.filename or "upload").suffix.lower()
    allowed = {".pdf", ".csv", ".xlsx", ".xls", ".ifc"}
    if ext not in allowed:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    project_dir = UPLOAD_DIR / str(project_id)
    project_dir.mkdir(parents=True, exist_ok=True)
    dest = project_dir / (file.filename or f"upload{ext}")

    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    estimated_cost = None
    estimated_duration_days = None
    parsed_summary = None
    tasks_from_file = []

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            with dest.open("rb") as f:
                resp = await client.post(
                    f"{settings.estimator_url}/estimate/upload",
                    files={"file": (dest.name, f, file.content_type or "application/octet-stream")},
                )
            if resp.status_code == 200:
                data = resp.json()
                estimated_cost = data.get("total_cost") or data.get("estimated_cost")
                estimated_duration_days = data.get("duration_days") or data.get("estimated_duration_days")
                parsed_summary = json.dumps(data.get("summary") or data)[:5000]
                tasks_from_file = data.get("tasks") or data.get("phases") or []
    except Exception:
        parsed_summary = f"File stored: {file.filename}"

    pf = ProjectFile(
        project_id=project.id,
        filename=file.filename or dest.name,
        file_type=ext.lstrip("."),
        file_path=str(dest),
        file_size=dest.stat().st_size,
        parsed_summary=parsed_summary,
        estimated_cost=estimated_cost,
        estimated_duration_days=estimated_duration_days,
        uploaded_by=current_user.id,
    )
    db.add(pf)

    if estimated_cost:
        project.estimated_cost = estimated_cost
    if estimated_duration_days:
        project.estimated_duration_days = estimated_duration_days

    category_map = {
        "gros oeuvre": TaskCategory.gros_oeuvre,
        "gros_oeuvre": TaskCategory.gros_oeuvre,
        "second oeuvre": TaskCategory.second_oeuvre,
        "second_oeuvre": TaskCategory.second_oeuvre,
        "finitions": TaskCategory.finitions,
        "vrd": TaskCategory.vrd,
        "equipements": TaskCategory.equipements,
    }

    for item in tasks_from_file[:50]:
        title = item.get("title") or item.get("name") or item.get("phase")
        if not title:
            continue
        cat_raw = str(item.get("category") or item.get("phase") or "other").lower()
        category = category_map.get(cat_raw, TaskCategory.other)
        db.add(
            Task(
                project_id=project.id,
                title=str(title)[:255],
                description=item.get("description"),
                category=category,
                status=TaskStatus.todo,
                created_by=current_user.id,
                start_date=project.start_date,
                end_date=project.end_date,
            )
        )

    await db.commit()
    await db.refresh(pf)
    return {
        "id": pf.id,
        "filename": pf.filename,
        "estimated_cost": pf.estimated_cost,
        "estimated_duration_days": pf.estimated_duration_days,
        "tasks_created": len(tasks_from_file),
    }