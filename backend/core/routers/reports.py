"""routers/reports.py — Daily/weekly/monthly report CRUD."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from core.database import get_db
from core.models.report import Report, ReportType
from core.models.user import User
from core.schemas.report import ReportCreate, ReportOut, ReportUpdate
from core.utils.dependencies import get_current_user
from core.utils.project_helpers import require_project_access

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/project/{project_id}", response_model=List[ReportOut])
async def list_reports(
    project_id: int,
    report_type: Optional[ReportType] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(project_id, current_user, db)
    query = select(Report).where(Report.project_id == project_id)
    if report_type:
        query = query.where(Report.type == report_type)
    query = query.order_by(Report.report_date.desc(), Report.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/project/{project_id}", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
async def create_report(
    project_id: int,
    payload: ReportCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(project_id, current_user, db)
    report = Report(
        project_id=project_id,
        created_by=current_user.id,
        **payload.dict(),
    )
    db.add(report)
    await db.commit()
    await db.refresh(report)
    return report


@router.get("/{report_id}", response_model=ReportOut)
async def get_report(
    report_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Report).where(Report.id == report_id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    await require_project_access(report.project_id, current_user, db)
    return report


@router.patch("/{report_id}", response_model=ReportOut)
async def update_report(
    report_id: int,
    payload: ReportUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Report).where(Report.id == report_id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    await require_project_access(report.project_id, current_user, db)

    for field, val in payload.dict(exclude_unset=True).items():
        setattr(report, field, val)

    await db.commit()
    await db.refresh(report)
    return report


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_report(
    report_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Report).where(Report.id == report_id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    await require_project_access(report.project_id, current_user, db)
    await db.delete(report)
    await db.commit()