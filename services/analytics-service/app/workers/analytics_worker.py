import logging
from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy.orm import Session
from app.database import sync_engine
from app.services.materialized_views import MaterializedViewService
from app.services.metrics import MetricsService
from app.services.cohorts import CohortService
from app.services.leaderboard import LeaderboardService
from app.config import get_settings

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

settings = get_settings()

class AnalyticsWorker:
    
    def __init__(self):
        self.scheduler = BackgroundScheduler()
        self.is_running = False
    
    def _get_db_session(self) -> Session:
                                           
        from sqlalchemy.orm import sessionmaker
        SessionLocal = sessionmaker(bind=sync_engine)
        return SessionLocal()
    
    def run_hourly_jobs(self):
                                      
        logger.info("\n╔═══════════════════════════════════╗")
        logger.info("║   HOURLY ANALYTICS JOBS STARTED   ║")
        logger.info("╚═══════════════════════════════════╝\n")
        
        db = self._get_db_session()
        try:
                                                 
            mv_service = MaterializedViewService(db)
            mv_service.refresh_view('mv_user_engagement_daily')
            mv_service.refresh_view('mv_document_analytics')
            
                                  
            lb_service = LeaderboardService(db)
            lb_service.cleanup_expired_rate_limits()
            
        except Exception as e:
            logger.error(f"Error in hourly jobs: {str(e)}")
        finally:
            db.close()
        
        logger.info("═════════════════════════════════════\n")
    
    def run_daily_jobs(self):
                                 
        logger.info("\n╔═══════════════════════════════════╗")
        logger.info("║    DAILY ANALYTICS JOBS STARTED   ║")
        logger.info("╚═══════════════════════════════════╝\n")
        
        db = self._get_db_session()
        try:
                                            
            mv_service = MaterializedViewService(db)
            mv_service.refresh_all_views()
            
                                   
            metrics_service = MetricsService(db)
            metrics_service.compute_daily_metrics()
            metrics_service.recalculate_streaks()
            
                                 
            lb_service = LeaderboardService(db)
            lb_service.update_global_leaderboard()
            
        except Exception as e:
            logger.error(f"Error in daily jobs: {str(e)}")
        finally:
            db.close()
        
        logger.info("═════════════════════════════════════\n")
    
    def run_weekly_jobs(self):
                                  
        logger.info("\n╔═══════════════════════════════════╗")
        logger.info("║   WEEKLY ANALYTICS JOBS STARTED   ║")
        logger.info("╚═══════════════════════════════════╝\n")
        
        db = self._get_db_session()
        try:
                                      
            cohort_service = CohortService(db)
            cohort_service.compute_cohort_retention(months_back=12)
            
        except Exception as e:
            logger.error(f"Error in weekly jobs: {str(e)}")
        finally:
            db.close()
        
        logger.info("═════════════════════════════════════\n")
    
    def start(self):
                                        
        if self.is_running:
            logger.warning("Analytics worker is already running")
            return
        
        logger.info("🚀 Analytics Worker Starting...")
        logger.info("Schedule:")
        logger.info(f"  - Hourly jobs: {settings.SCHEDULE_HOURLY_JOBS}")
        logger.info(f"  - Daily jobs:  {settings.SCHEDULE_DAILY_JOBS}")
        logger.info(f"  - Weekly jobs: {settings.SCHEDULE_WEEKLY_JOBS}\n")
        
                       
        self.scheduler.add_job(
            self.run_hourly_jobs,
            trigger=CronTrigger.from_crontab(settings.SCHEDULE_HOURLY_JOBS),
            id='hourly_analytics',
            name='Hourly Analytics Jobs',
            replace_existing=True
        )
        
        self.scheduler.add_job(
            self.run_daily_jobs,
            trigger=CronTrigger.from_crontab(settings.SCHEDULE_DAILY_JOBS),
            id='daily_analytics',
            name='Daily Analytics Jobs',
            replace_existing=True
        )
        
        self.scheduler.add_job(
            self.run_weekly_jobs,
            trigger=CronTrigger.from_crontab(settings.SCHEDULE_WEEKLY_JOBS),
            id='weekly_analytics',
            name='Weekly Analytics Jobs',
            replace_existing=True
        )
        
        self.scheduler.start()
        self.is_running = True
        logger.info("✓ Analytics Worker Started Successfully\n")
    
    def stop(self):
                                       
        if not self.is_running:
            return
        
        logger.info("Stopping Analytics Worker...")
        self.scheduler.shutdown()
        self.is_running = False
        logger.info("Analytics Worker Stopped")

                    
analytics_worker = AnalyticsWorker()
