from fastapi import FastAPI
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Padhai Event Bus Service")

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "event-bus-service"}

@app.get("/")
async def root():
    return {"message": "Event Bus Service is running"}
