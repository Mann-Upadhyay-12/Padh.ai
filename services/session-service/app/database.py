from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.config import get_settings
from prisma import Prisma

settings = get_settings()

# Prisma client for main database
db = Prisma()

async def get_db():
    if not db.is_connected():
        await db.connect()
    return db

# Async engine for events database
events_url = settings.EVENTS_DATABASE_URL
if events_url.startswith("postgresql://"):
    events_url = events_url.replace("postgresql://", "postgresql+asyncpg://", 1)

events_engine = create_async_engine(
    events_url,
    echo=settings.DEBUG,
    pool_size=20,
    max_overflow=10,
    pool_pre_ping=True
)

EventsSessionLocal = async_sessionmaker(
    events_engine,
    class_=AsyncSession,
    expire_on_commit=False
)

Base = declarative_base()

# Dependency for Events DB
async def get_events_db():
    async with EventsSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
