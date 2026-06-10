from app.schemas.mail import EmailSchema
from app.core.config import settings
import smtplib
from email.mime.text import MIMEText


def send_email(email: EmailSchema):
                                              
                                                                                     
    print(f"Sending email to {email.to} with subject '{email.subject}'")

    msg = MIMEText(email.body)
    msg["Subject"] = email.subject
    msg["From"] = settings.MAIL_FROM
    msg["To"] = ", ".join(email.to)

    try:
        with smtplib.SMTP(settings.MAIL_SERVER, settings.MAIL_PORT) as server:
            server.starttls()
            server.login(settings.MAIL_USERNAME, settings.MAIL_PASSWORD)
            server.send_message(msg)
            print("Email sent successfully")
    except Exception as e:
        print(f"Failed to send email: {e}")

    return {"message": "Email sending process started"}
