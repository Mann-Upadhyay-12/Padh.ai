from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel
from app.db.session import get_db
from app.schemas.user import UserCreate, User
from app.schemas.token import Token
from app.crud import crud_user
from app.core.security import (
    create_access_token,
    create_refresh_token,
    verify_password,
)
from app.core.config import settings
from app.core.redis_client import get_redis
from app.core.event_publisher import event_publisher
from fastapi.security import OAuth2PasswordRequestForm
from datetime import timedelta
from prisma import Prisma
import redis.asyncio as redis
from jose import jwt, JWTError
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

router = APIRouter()

class GoogleLoginRequest(BaseModel):
    id_token: str

@router.post("/register", response_model=User)
async def register(user: UserCreate, db: Prisma = Depends(get_db)):
    db_user = await crud_user.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(
            status_code=400, detail="Email already registered"
        )
    new_user = await crud_user.create_user(db=db, user=user)
    
                                      
    try:
        await event_publisher.publish_email_event({
            "to_email": new_user.email,
            "subject": "Verify your email",
            "body": f"Please verify your email using this token: {new_user.email_verification_token}",
            "template": "verification",
            "context": {
                "name": f"{new_user.first_name} {new_user.last_name}",
                "token": new_user.email_verification_token
            }
        })
    except Exception as e:
                                                                  
        print(f"Failed to publish email event: {e}")
        
    return new_user


@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Prisma = Depends(get_db),
    redis_conn: redis.Redis = Depends(get_redis),
):
    user = await crud_user.get_user_by_email(db, email=form_data.username)
    if not user or not verify_password(
        form_data.password, user.password_hash
    ):
        raise HTTPException(
            status_code=400, detail="Incorrect email or password"
        )
    
                       
    await crud_user.update_last_login(db, user_id=user.user_id)
    
    access_token = create_access_token(
        data={"sub": str(user.user_id), "role": user.role}
    )
    refresh_token = create_refresh_token(
        data={"sub": str(user.user_id)}
    )

                                  
    await redis_conn.setex(
        f"refresh_token:{user.user_id}",
        timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        refresh_token
    )

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": user
    }


@router.post("/refresh", response_model=Token)
async def refresh(
    refresh_token: str = Body(..., embed=True),
    db: Prisma = Depends(get_db),
    redis_conn: redis.Redis = Depends(get_redis),
):
    try:
        payload = jwt.decode(
            refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        user_id: str = payload.get("sub")
        token_type: str = payload.get("type")
        if user_id is None or token_type != "refresh":
            raise HTTPException(status_code=401, detail="Invalid refresh token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

                           
    stored_token = await redis_conn.get(f"refresh_token:{user_id}")
    if not stored_token or stored_token != refresh_token:
        raise HTTPException(status_code=401, detail="Refresh token expired or invalid")

    user = await crud_user.get_user(db, user_id=user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    new_access_token = create_access_token(
        data={"sub": str(user.user_id), "role": user.role}
    )
    new_refresh_token = create_refresh_token(
        data={"sub": str(user.user_id)}
    )

                                   
    await redis_conn.setex(
        f"refresh_token:{user.user_id}",
        timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        new_refresh_token
    )

    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
        "user": user
    }


@router.post("/verify-email")
async def verify_email(
    token: str = Body(..., embed=True),
    db: Prisma = Depends(get_db),
):
    user = await crud_user.verify_email_token(db, token=token)
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    return {"message": "Email verified successfully"}


@router.get("/users/{user_id}", response_model=User)
async def get_user(
    user_id: str,
    db: Prisma = Depends(get_db),
):
    user = await crud_user.get_user(db, user_id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/me", response_model=User)
async def get_me(
    db: Prisma = Depends(get_db),
    current_user_id: str = Depends(lambda: None),                                               
):
                                                                                               
    raise HTTPException(status_code=501, detail="Not implemented - use token in request")


@router.post("/google-login", response_model=Token)
async def google_login(
    data: GoogleLoginRequest,
    db: Prisma = Depends(get_db),
    redis_conn: redis.Redis = Depends(get_redis),
):
    try:
                             
        idinfo = id_token.verify_oauth2_token(
            data.id_token, google_requests.Request(), settings.GOOGLE_CLIENT_ID
        )

        if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
            raise ValueError('Wrong issuer.')

        google_user_id = idinfo['sub']
        email = idinfo['email']
        first_name = idinfo.get('given_name', '')
        last_name = idinfo.get('family_name', '')

                                             
        user = await crud_user.get_user_by_oauth(db, provider="google", provider_user_id=google_user_id)
        
        if not user:
                                                     
            user = await crud_user.get_user_by_email(db, email=email)
            if user:
                              
                await crud_user.link_oauth_to_user(db, user_id=user.user_id, provider="google", provider_user_id=google_user_id)
            else:
                                    
                user = await crud_user.create_user_oauth(
                    db, 
                    provider="google", 
                    provider_user_id=google_user_id, 
                    email=email, 
                    first_name=first_name, 
                    last_name=last_name
                )

                                                           
        await crud_user.update_last_login(db, user_id=user.user_id)
        
        access_token = create_access_token(
            data={"sub": str(user.user_id), "role": user.role}
        )
        refresh_token = create_refresh_token(
            data={"sub": str(user.user_id)}
        )

        await redis_conn.setex(
            f"refresh_token:{user.user_id}",
            timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
            refresh_token
        )

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "user": user
        }

    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid Google token")
    except Exception as e:
        print(f"Google login error: {e}")
        raise HTTPException(status_code=500, detail="Google login failed")
