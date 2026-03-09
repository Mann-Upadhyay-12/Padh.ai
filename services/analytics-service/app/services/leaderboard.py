import logging
from datetime import datetime
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.models.analytics import AnalyticsJob

logger = logging.getLogger(__name__)

class LeaderboardService:
    
    def __init__(self, db: Session):
        self.db = db
    
    def _log_job_start(self, job_name: str, job_type: str = 'leaderboard') -> str:
        job = AnalyticsJob(
            job_name=job_name,
            job_type=job_type,
            started_at=datetime.utcnow(),
            status='running'
        )
        self.db.add(job)
        self.db.commit()
        self.db.refresh(job)
        return str(job.job_id)
    
    def _log_job_complete(self, job_id: str, rows_affected: int = None, error: Exception = None):
        job = self.db.query(AnalyticsJob).filter(AnalyticsJob.job_id == job_id).first()
        if job:
            job.completed_at = datetime.utcnow()
            job.status = 'failed' if error else 'completed'
            job.error_message = str(error) if error else None
            job.rows_affected = rows_affected
            
            if job.started_at and job.completed_at:
                delta = job.completed_at - job.started_at
                job.execution_time_ms = int(delta.total_seconds() * 1000)
            
            self.db.commit()
    
    def update_global_leaderboard(self) -> bool:
        """Update global leaderboard rankings"""
        job_id = self._log_job_start('update_global_leaderboard')
        
        try:
            logger.info(f"[{datetime.utcnow().isoformat()}] Updating global leaderboard...")
            
            self.db.execute(text("SELECT update_global_leaderboard()"))
            self.db.commit()
            
            logger.info(f"[{datetime.utcnow().isoformat()}] ✓ Global leaderboard updated")
            self._log_job_complete(job_id, rows_affected=1)
            return True
            
        except Exception as e:
            logger.error(f"[{datetime.utcnow().isoformat()}] ✗ Failed to update leaderboard: {str(e)}")
            self._log_job_complete(job_id, error=e)
            return False
    
    def cleanup_expired_rate_limits(self) -> int:
        """Clean up expired rate limits"""
        job_id = self._log_job_start('cleanup_rate_limits', 'cleanup')
        
        try:
            logger.info(f"[{datetime.utcnow().isoformat()}] Cleaning up expired rate limits...")
            
            result = self.db.execute(text("SELECT cleanup_expired_rate_limits()"))
            deleted_count = result.scalar()
            self.db.commit()
            
            logger.info(f"[{datetime.utcnow().isoformat()}] ✓ Cleaned up {deleted_count} expired rate limits")
            self._log_job_complete(job_id, rows_affected=deleted_count)
            return deleted_count
            
        except Exception as e:
            logger.error(f"[{datetime.utcnow().isoformat()}] ✗ Failed to cleanup rate limits: {str(e)}")
            self._log_job_complete(job_id, error=e)
            return 0
