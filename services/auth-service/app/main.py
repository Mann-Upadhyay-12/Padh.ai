from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.endpoints import auth, content
from app.db.session import db, connect_db
from app.core.event_publisher import event_publisher

app = FastAPI()

                     
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    await connect_db()
    await event_publisher.connect()

@app.on_event("shutdown")
async def shutdown():
    await db.disconnect()
    await event_publisher.disconnect()

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "auth-service"}

app.include_router(auth.router, prefix="/api/v1", tags=["auth"])
app.include_router(content.router, prefix="/api/v1/content", tags=["content"])
