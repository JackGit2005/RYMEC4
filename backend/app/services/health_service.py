"""Health-check logic, kept out of the route so it can be unit-tested and reused."""

import importlib
import time
from datetime import UTC, datetime

from app.core.config import APP_VERSION, SERVICE_ID, Settings
from app.schemas.health import DependencyHealth, HealthResponse

_STARTED_AT = time.monotonic()

# Libraries the analytics engine depends on; a missing one means a broken deploy.
_REQUIRED_LIBS = ("pandas", "numpy", "sklearn", "statsmodels")


def check_analytics_stack() -> DependencyHealth:
    versions: list[str] = []
    for lib in _REQUIRED_LIBS:
        try:
            mod = importlib.import_module(lib)
        except ImportError:
            return DependencyHealth(name="analytics_stack", status="error", detail=f"{lib} is not installed")
        versions.append(f"{lib} {getattr(mod, '__version__', '?')}")
    return DependencyHealth(name="analytics_stack", status="ok", detail=", ".join(versions))


def check_database(settings: Settings) -> DependencyHealth:
    # Phase 1 only reports whether credentials exist; Phase 2 adds a live connectivity probe.
    if not settings.supabase_configured:
        return DependencyHealth(
            name="database",
            status="not_configured",
            detail="Supabase credentials not set (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY). Connected in Phase 2.",
        )
    return DependencyHealth(
        name="database",
        status="not_configured",
        detail="Supabase credentials present; live connectivity check is added in Phase 2.",
    )


def build_health(settings: Settings) -> HealthResponse:
    deps = [check_analytics_stack(), check_database(settings)]
    overall = "degraded" if any(d.status == "error" for d in deps) else "ok"
    return HealthResponse(
        status=overall,
        service=SERVICE_ID,
        version=APP_VERSION,
        environment=settings.app_env,
        timestamp=datetime.now(UTC),
        uptime_seconds=round(time.monotonic() - _STARTED_AT, 2),
        dependencies=deps,
    )
