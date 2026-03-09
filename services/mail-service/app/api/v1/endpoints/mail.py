from fastapi import APIRouter
from app.schemas.mail import EmailSchema
from app.services.email_service import send_email

router = APIRouter()


@router.post("/send-email")
async def send_email_route(email: EmailSchema):
    return send_email(email)
