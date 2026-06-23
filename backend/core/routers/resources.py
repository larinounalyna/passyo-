"""routers/resources.py — Project resource management (chef-only mutations)."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from core.database import get_db
from core.models.resource import Resource
from core.models.user import User
from core.schemas.resource import ResourceCreate, ResourceOut, ResourceUpdate
from core.utils.dependencies import get_current_user
from core.utils.project_helpers import require_project_access, require_project_chef

router = APIRouter(prefix="/resources", tags=["Resources"])


@router.get("", response_model=List[ResourceOut])
@router.get("/", response_model=List[ResourceOut])
async def list_resources(
    project_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from core.models.project import Project, ProjectMember
    from core.models.team import TeamMember, TeamProject

    if project_id:
        await require_project_access(project_id, current_user, db)
        result = await db.execute(select(Resource).where(Resource.project_id == project_id))
        return result.scalars().all()

    proj_res = await db.execute(
        select(Project)
        .outerjoin(ProjectMember, ProjectMember.project_id == Project.id)
        .where(
            (Project.created_by == current_user.id) | (ProjectMember.user_id == current_user.id)
        )
        .distinct()
    )
    project_ids = [p.id for p in proj_res.scalars().all()]

    team_res = await db.execute(
        select(TeamProject.project_id)
        .join(TeamMember, TeamMember.team_id == TeamProject.team_id)
        .where(TeamMember.user_id == current_user.id)
    )
    project_ids.extend(team_res.scalars().all())
    project_ids = list(set(project_ids))

    if not project_ids:
        return []

    result = await db.execute(select(Resource).where(Resource.project_id.in_(project_ids)))
    return result.scalars().all()


@router.post("", response_model=ResourceOut, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=ResourceOut, status_code=status.HTTP_201_CREATED)
async def create_resource(
    payload: ResourceCreate,
    project_id: int = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_project_chef(project_id, current_user, db)
    resource = Resource(project_id=project_id, **payload.dict())
    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.patch("/{resource_id}", response_model=ResourceOut)
async def update_resource(
    resource_id: int,
    payload: ResourceUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Resource).where(Resource.id == resource_id))
    resource = result.scalar_one_or_none()
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    await require_project_chef(resource.project_id, current_user, db)

    for field, val in payload.dict(exclude_unset=True).items():
        setattr(resource, field, val)

    await db.commit()
    await db.refresh(resource)
    return resource


@router.delete("/{resource_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resource(
    resource_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Resource).where(Resource.id == resource_id))
    resource = result.scalar_one_or_none()
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    await require_project_chef(resource.project_id, current_user, db)
    await db.delete(resource)
    await db.commit()