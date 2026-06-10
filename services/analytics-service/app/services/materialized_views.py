import logging
from datetime import datetime
from sqlalchemy import text
from sqlalchemy.orm import Session
from typing import List
from app.models.analytics import AnalyticsJob

logger = logging.getLogger(__name__)

class MaterializedViewService:
    
    VIEWS = [
        'mv_daily_active_users',
        'mv_document_stats',
        'mv_popular_documents',
        'mv_user_engagement',
        'mv_user_engagement_daily',
        'mv_document_analytics',
        'mv_quiz_performance_by_section',
        'mv_user_learning_journey',
        'mv_leaderboard_rankings'
    ]
    
    def __init__(self, db: Session):
        self.db = db
    
    def _log_job_start(self, job_name: str, job_type: str = 'materialized_view') -> str:
                                             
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
    
    def refresh_view(self, view_name: str) -> bool:
                                                
        job_id = self._log_job_start(f'refresh_{view_name}')
        start_time = datetime.utcnow()
        
        try:
            logger.info(f"[{datetime.utcnow().isoformat()}] Refreshing {view_name}...")
            
                                              
            self.db.execute(text(f"REFRESH MATERIALIZED VIEW CONCURRENTLY {view_name}"))
            self.db.commit()
            
            duration = (datetime.utcnow() - start_time).total_seconds() * 1000
            logger.info(f"[{datetime.utcnow().isoformat()}] ✓ {view_name} refreshed in {duration:.0f}ms")
            
            self._log_job_complete(job_id)
            return True
            
        except Exception as e:
            logger.info(f"[{datetime.utcnow().isoformat()}] ✗ Failed to refresh {view_name}: {str(e)}")
            self._log_job_complete(job_id, error=e)
            return False
    
    def refresh_all_views(self) -> dict:
                                            
        logger.info("\n=== Starting Materialized Views Refresh ===")
        
        results = {
            'total': len(self.VIEWS),
            'successful': 0,
            'failed': 0,
            'views': {}
        }
        
        for view_name in self.VIEWS:
            success = self.refresh_view(view_name)
            results['views'][view_name] = 'success' if success else 'failed'
            if success:
                results['successful'] += 1
            else:
                results['failed'] += 1
        
        logger.info(f"=== Completed: {results['successful']}/{results['total']} views refreshed ===\n")
        return results
