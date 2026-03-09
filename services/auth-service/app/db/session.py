from prisma import Prisma
import asyncio

db = Prisma()

async def connect_db(max_retries=10, retry_delay=2):
    retries = 0
    while retries < max_retries:
        try:
            if not db.is_connected():
                await db.connect()
            print("Connected to Database")
            return
        except Exception as e:
            retries += 1
            if retries >= max_retries:
                print(f"Failed to connect to Database after {max_retries} attempts: {e}")
                raise
            print(f"Connection to Database failed (attempt {retries}/{max_retries}): {e}. Retrying in {retry_delay}s...")
            await asyncio.sleep(retry_delay)
            retry_delay *= 1.5

async def get_db():
    if not db.is_connected():
        await db.connect()
    return db
