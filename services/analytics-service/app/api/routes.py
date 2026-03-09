from fastapi import APIRouter, Depends, BackgroundTasks
from sqlalchemy.orm import Session
from app.database import get_db, sync_engine
from app.services.materialized_views import MaterializedViewService
from app.services.metrics import MetricsService
from app.services.cohorts import CohortService
from app.services.leaderboard import LeaderboardService
from datetime import date

router = APIRouter()

def get_sync_db():
    """Get synchronous database session for background tasks"""
    from sqlalchemy.orm import sessionmaker
    SessionLocal = sessionmaker(bind=sync_engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/refresh-views")
async def trigger_refresh_views(background_tasks: BackgroundTasks):
    """Manually trigger materialized view refresh"""
    def refresh_task():
        db = next(get_sync_db())
        service = MaterializedViewService(db)
        service.refresh_all_views()
    
    background_tasks.add_task(refresh_task)
    return {"message": "View refresh job queued"}

@router.post("/compute-metrics")
async def trigger_compute_metrics(
    target_date: date = None,
    background_tasks: BackgroundTasks = None
):
    """Manually trigger metrics computation"""
    def compute_task():
        db = next(get_sync_db())
        service = MetricsService(db)
        service.compute_daily_metrics(target_date)
    
    background_tasks.add_task(compute_task)
    return {"message": "Metrics computation job queued", "target_date": target_date or date.today()}

@router.post("/update-leaderboard")
async def trigger_leaderboard_update(background_tasks: BackgroundTasks):
    """Manually trigger leaderboard update"""
    def update_task():
        db = next(get_sync_db())
        service = LeaderboardService(db)
        service.update_global_leaderboard()
    
    background_tasks.add_task(update_task)
    return {"message": "Leaderboard update job queued"}

@router.get("/jobs/recent")
async def get_recent_jobs(limit: int = 20, db: Session = Depends(get_db)):
    """Get recent analytics jobs"""
    from sqlalchemy import text
    result = await db.execute(
        text("""
            SELECT job_id, job_name, job_type, status, 
                   started_at, completed_at, execution_time_ms, error_message
            FROM analytics_jobs
            ORDER BY started_at DESC
            LIMIT :limit
        """),
        {"limit": limit}
    )
    return [dict(row._mapping) for row in result]

@router.get("/metrics/daily")
async def get_daily_metrics(days: int = 7, db: Session = Depends(get_db)):
    """Get daily system metrics"""
    from sqlalchemy import text
    result = await db.execute(
        text("""
            SELECT *
            FROM analytics_system_metrics
            ORDER BY metric_date DESC
            LIMIT :days
        """),
        {"days": days}
    )
    return [dict(row._mapping) for row in result]
