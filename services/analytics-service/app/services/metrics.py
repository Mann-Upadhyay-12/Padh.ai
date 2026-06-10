import logging
from datetime import datetime, date
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.models.analytics import AnalyticsJob

logger = logging.getLogger(__name__)

class MetricsService:
    
    def __init__(self, db: Session):
        self.db = db
    
    def _log_job_start(self, job_name: str, job_type: str = 'metrics') -> str:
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
    
    def compute_daily_metrics(self, target_date: date = None) -> bool:
                                          
        if target_date is None:
            target_date = date.today()
        
        job_id = self._log_job_start('compute_daily_metrics')
        
        try:
            logger.info(f"[{datetime.utcnow().isoformat()}] Computing daily metrics for {target_date}...")
            
                                          
            self.db.execute(
                text("SELECT compute_daily_system_metrics(:target_date)"),
                {"target_date": target_date}
            )
            self.db.commit()
            
            logger.info(f"[{datetime.utcnow().isoformat()}] ✓ Daily metrics computed")
            self._log_job_complete(job_id, rows_affected=1)
            return True
            
        except Exception as e:
            logger.error(f"[{datetime.utcnow().isoformat()}] ✗ Failed to compute metrics: {str(e)}")
            self._log_job_complete(job_id, error=e)
            return False
    
    def recalculate_streaks(self) -> bool:
                                            
        job_id = self._log_job_start('recalculate_streaks')
        
        try:
            logger.info(f"[{datetime.utcnow().isoformat()}] Recalculating user streaks...")
            
            self.db.execute(text("SELECT recalculate_daily_streaks()"))
            self.db.commit()
            
            logger.info(f"[{datetime.utcnow().isoformat()}] ✓ User streaks recalculated")
            self._log_job_complete(job_id, rows_affected=1)
            return True
            
        except Exception as e:
            logger.error(f"[{datetime.utcnow().isoformat()}] ✗ Failed to recalculate streaks: {str(e)}")
            self._log_job_complete(job_id, error=e)
            return False
