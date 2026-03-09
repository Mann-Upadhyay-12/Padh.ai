import logging
from datetime import datetime, date
from dateutil.relativedelta import relativedelta
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.models.analytics import AnalyticsJob

logger = logging.getLogger(__name__)

class CohortService:
    
    def __init__(self, db: Session):
        self.db = db
    
    def _log_job_start(self, job_name: str, job_type: str = 'cohort') -> str:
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
    
    def compute_cohort_retention(self, months_back: int = 12) -> bool:
        """Compute cohort retention for last N months"""
        job_id = self._log_job_start('compute_cohort_retention')
        
        try:
            logger.info(f"[{datetime.utcnow().isoformat()}] Computing cohort retention...")
            
            # Generate list of months
            today = date.today()
            months = []
            for i in range(months_back):
                cohort_month = today - relativedelta(months=i)
                cohort_month = cohort_month.replace(day=1)
                months.append(cohort_month)
            
            # Compute for each month
            for cohort_month in months:
                self.db.execute(
                    text("SELECT compute_cohort_retention(:cohort_month)"),
                    {"cohort_month": cohort_month}
                )
                self.db.commit()
            
            logger.info(f"[{datetime.utcnow().isoformat()}] ✓ Cohort retention computed for {len(months)} months")
            self._log_job_complete(job_id, rows_affected=len(months))
            return True
            
        except Exception as e:
            logger.error(f"[{datetime.utcnow().isoformat()}] ✗ Failed to compute cohort retention: {str(e)}")
            self._log_job_complete(job_id, error=e)
            return False
