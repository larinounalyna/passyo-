"""schemas/task.py — Task request and response schemas"""
from datetime import datetime, date
from typing import Optional
from pydantic import BaseModel

from core.models.task import TaskStatus, TaskPriority, TaskCategory


class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    category: Optional[TaskCategory] = None
    team_id: Optional[int] = None
    status: Optional[TaskStatus] = TaskStatus.todo
    priority: Optional[TaskPriority] = TaskPriority.medium
    assigned_to: Optional[int] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[TaskCategory] = None
    team_id: Optional[int] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
    assigned_to: Optional[int] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


class TaskOut(TaskBase):
    id: int
    project_id: int
    created_by: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
