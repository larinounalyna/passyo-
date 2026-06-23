"""routers/chatbot.py — Chatbot assistant endpoints"""
from typing import List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from core.database import get_db
from core.models.user import User
from core.models.chat import ChatSession, ChatMessage, MessageRole
from core.schemas.chat import ChatSessionOut, ChatSessionCreate, ChatMessageOut, ChatMessageCreate
from core.utils.dependencies import get_current_user
from core.services.chatbot_service import generate_rag_response

router = APIRouter(prefix="/chatbot", tags=["AI Chatbot"])


async def get_session_or_raise(session_id: int, user: User, db: AsyncSession) -> ChatSession:
    result = await db.execute(
        select(ChatSession)
        .where(ChatSession.id == session_id, ChatSession.user_id == user.id)
        .options(selectinload(ChatSession.messages))
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found",
        )
    return session


@router.get("/sessions", response_model=List[ChatSessionOut])
async def list_chat_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession)
        .where(ChatSession.user_id == current_user.id)
        .order_by(ChatSession.updated_at.desc())
    )
    return result.scalars().all()


@router.post("/sessions", response_model=ChatSessionOut, status_code=status.HTTP_201_CREATED)
async def create_chat_session(
    payload: ChatSessionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    db_session = ChatSession(
        user_id=current_user.id,
        title=payload.title or "New Chat",
    )
    db.add(db_session)
    await db.commit()
    await db.refresh(db_session)
    return db_session


@router.get("/sessions/{id}/messages", response_model=List[ChatMessageOut])
async def get_chat_history(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session = await get_session_or_raise(id, current_user, db)
    return session.messages


@router.post("/sessions/{id}/message", response_model=ChatMessageOut)
async def send_chat_message(
    id: int,
    payload: ChatMessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session = await get_session_or_raise(id, current_user, db)

    # 1. Add User Message
    user_msg = ChatMessage(
        session_id=id,
        role=MessageRole.user,
        content=payload.content,
    )
    db.add(user_msg)
    await db.flush()

    # 2. Get history (excluding the user message we just flushed)
    history = session.messages

    # 3. Call Chatbot service to get response
    assistant_content = await generate_rag_response(db, id, payload.content, history)

    # 4. Add Assistant Message
    assistant_msg = ChatMessage(
        session_id=id,
        role=MessageRole.assistant,
        content=assistant_content,
    )
    db.add(assistant_msg)

    # 5. Update session updated_at
    session.updated_at = datetime.utcnow()

    await db.commit()
    await db.refresh(assistant_msg)
    return assistant_msg


@router.delete("/sessions/{id}")
async def delete_chat_session(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session = await get_session_or_raise(id, current_user, db)
    await db.delete(session)
    await db.commit()
    return {"message": "Chat session deleted successfully"}
