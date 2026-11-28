"""
Base Repository

Abstract base class for repository pattern implementation.
Provides common CRUD operations for SQLAlchemy models.
"""

from abc import ABC, abstractmethod
from typing import TypeVar, Generic, List, Optional, Type
from uuid import UUID

from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import Base


T = TypeVar("T", bound=Base)


class BaseRepository(ABC, Generic[T]):
    """
    Abstract base repository with common CRUD operations.

    Subclasses must specify the model class and can override
    methods for custom behavior.
    """

    def __init__(self, session: AsyncSession, model_class: Type[T]):
        self._session = session
        self._model_class = model_class

    async def get_by_id(self, id: UUID) -> Optional[T]:
        """Get entity by ID"""
        result = await self._session.execute(
            select(self._model_class).where(self._model_class.id == id)
        )
        return result.scalar_one_or_none()

    async def get_all(self, limit: int = 100, offset: int = 0) -> List[T]:
        """Get all entities with pagination"""
        result = await self._session.execute(
            select(self._model_class).limit(limit).offset(offset)
        )
        return list(result.scalars().all())

    async def add(self, entity: T) -> T:
        """Add new entity"""
        self._session.add(entity)
        await self._session.flush()
        await self._session.refresh(entity)
        return entity

    async def update(self, entity: T) -> T:
        """Update existing entity"""
        await self._session.flush()
        await self._session.refresh(entity)
        return entity

    async def delete(self, entity: T) -> None:
        """Delete entity"""
        await self._session.delete(entity)
        await self._session.flush()

    async def delete_by_id(self, id: UUID) -> bool:
        """Delete entity by ID, returns True if deleted"""
        result = await self._session.execute(
            delete(self._model_class).where(self._model_class.id == id)
        )
        await self._session.flush()
        return result.rowcount > 0

    async def count(self) -> int:
        """Count total entities"""
        from sqlalchemy import func
        result = await self._session.execute(
            select(func.count()).select_from(self._model_class)
        )
        return result.scalar() or 0
