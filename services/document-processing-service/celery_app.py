from app.workers.processing_worker import celery_app

# This file is used to run Celery worker
# Command: celery -A celery_app worker --loglevel=info

if __name__ == '__main__':
    celery_app.start()
