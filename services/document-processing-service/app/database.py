from prisma import Prisma
from app.config import get_settings

settings = get_settings()

               
db = Prisma()

async def get_db():
    if not db.is_connected():
        await db.connect()
    return db
