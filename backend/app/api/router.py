"""Aggregates all versioned API routers. New modules register their router here."""

from fastapi import APIRouter

from app.api.routes import health

api_router = APIRouter()
api_router.include_router(health.router)
