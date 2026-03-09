from fastapi import FastAPI
from app.api.v1.endpoints import mail
from app.services.event_consumer import event_consumer
import asyncio

app = FastAPI()

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "mail-service"}

app.include_router(mail.router, prefix="/api/v1", tags=["mail"])

@app.on_event("startup")
async def startup():
    asyncio.create_task(event_consumer.start_consuming())

@app.on_event("shutdown")
async def shutdown():
    await event_consumer.disconnect()
