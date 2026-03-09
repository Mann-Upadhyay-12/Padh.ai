from app.schemas.user import UserCreate
from app.core.security import get_password_hash
from prisma import Prisma
import uuid
from datetime import datetime, timedelta

async def get_user_by_email(db: Prisma, email: str):
    return await db.user.find_unique(where={"email": email})

async def get_user(db: Prisma, user_id: str):
    return await db.user.find_unique(where={"user_id": user_id})

async def create_user(db: Prisma, user: UserCreate):
    hashed_password = get_password_hash(user.password)
    # Generate verification token
    verification_token = str(uuid.uuid4())
    expires = datetime.utcnow() + timedelta(hours=24)
    
    return await db.user.create(
        data={
            "email": user.email,
            "password_hash": hashed_password,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "role": user.role,
            "email_verification_token": verification_token,
            "email_verification_expires": expires
        }
    )

async def update_last_login(db: Prisma, user_id: str):
    return await db.user.update(
        where={"user_id": user_id},
        data={"last_login_at": datetime.utcnow()}
    )

async def verify_email_token(db: Prisma, token: str):
    user = await db.user.find_first(
        where={
            "email_verification_token": token,
            "email_verification_expires": {"gt": datetime.utcnow()}
        }
    )
    if not user:
        return None
    
    return await db.user.update(
        where={"user_id": user.user_id},
        data={
            "email_verified": True,
            "email_verification_token": None,
            "email_verification_expires": None
        }
    )

async def get_user_by_oauth(db: Prisma, provider: str, provider_user_id: str):
    connection = await db.oauthconnection.find_unique(
        where={
            "provider_provider_user_id": {
                "provider": provider,
                "provider_user_id": provider_user_id
            }
        },
        include={"user": True}
    )
    return connection.user if connection else None

async def create_user_oauth(db: Prisma, provider: str, provider_user_id: str, email: str, first_name: str, last_name: str):
    return await db.user.create(
        data={
            "email": email,
            "password_hash": "OAUTH_USER", # Dummy password hash
            "first_name": first_name,
            "last_name": last_name,
            "email_verified": True, # OAuth emails are usually verified
            "oauth_connections": {
                "create": {
                    "provider": provider,
                    "provider_user_id": provider_user_id
                }
            }
        }
    )

async def link_oauth_to_user(db: Prisma, user_id: str, provider: str, provider_user_id: str):
    return await db.oauthconnection.create(
        data={
            "user_id": user_id,
            "provider": provider,
            "provider_user_id": provider_user_id
        }
    )
