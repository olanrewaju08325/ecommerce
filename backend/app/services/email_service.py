import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import get_settings

settings = get_settings()


class EmailService:
    @staticmethod
    def send_email(to_email: str, subject: str, html_content: str) -> bool:
        if not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
            print(f"[Email] Skipping email to {to_email} — SMTP credentials not configured.")
            return False

        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME
            msg["To"] = to_email

            part = MIMEText(html_content, "html")
            msg.attach(part)

            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
                server.ehlo()
                server.starttls()
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                server.sendmail(msg["From"], to_email, msg.as_string())

            print(f"[Email] Sent successfully to {to_email}")
            return True
        except Exception as e:
            print(f"[Email] Failed to send to {to_email}: {e}")
            return False

    @staticmethod
    def send_order_confirmation(to_email: str, order_ref: str, total: float) -> bool:
        subject = f"Order Confirmation - {order_ref}"
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
            <h2 style="color:#111">Order Received!</h2>
            <p>Thank you for your order. Here are your details:</p>
            <table style="width:100%;border-collapse:collapse">
                <tr><td style="padding:8px;border-bottom:1px solid #eee"><strong>Order Ref</strong></td><td style="padding:8px;border-bottom:1px solid #eee">{order_ref}</td></tr>
                <tr><td style="padding:8px"><strong>Amount Due</strong></td><td style="padding:8px">NGN {total:,.2f}</td></tr>
            </table>
            <div style="margin-top:24px;padding:16px;background-color:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
                <h3 style="margin-top:0;color:#0f172a;">Manual Bank Transfer Details</h3>
                <p style="margin-bottom:4px"><strong>Bank:</strong> Moniepoint Microfinance Bank</p>
                <p style="margin-bottom:4px"><strong>Account Name:</strong> Olamide Olanrewaju Abdulmuiz</p>
                <p style="margin-bottom:4px"><strong>Account Number:</strong> 9032517376</p>
            </div>
            <p style="color:#666;margin-top:24px">Your order is pending payment. Please complete the bank transfer using the details above to confirm your order.</p>
        </div>
        """
        return EmailService.send_email(to_email, subject, html)

    @staticmethod
    def send_payment_confirmed(to_email: str, order_ref: str) -> bool:
        subject = f"Payment Confirmed - {order_ref}"
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
            <h2 style="color:#111">Payment Confirmed!</h2>
            <p>Great news! We have received and confirmed your payment for order <strong>{order_ref}</strong>.</p>
            <p>We will begin processing your order right away.</p>
        </div>
        """
        return EmailService.send_email(to_email, subject, html)

    @staticmethod
    def send_order_fulfilled(to_email: str, order_ref: str) -> bool:
        subject = f"Order Shipped - {order_ref}"
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
            <h2 style="color:#111">Your Order is On Its Way!</h2>
            <p>Your order <strong>{order_ref}</strong> has been shipped and is on its way to you.</p>
            <p style="color:#666">Thank you for shopping with us!</p>
        </div>
        """
        return EmailService.send_email(to_email, subject, html)
    @staticmethod
    def send_password_reset(to_email: str, reset_token: str) -> bool:
        subject = "Password Reset Request - TradePilot"
        reset_link = f"http://localhost:3000/admin/reset-password?token={reset_token}"
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
            <h2 style="color:#111">Password Reset</h2>
            <p>We received a request to reset your password. Click the link below to set a new password:</p>
            <div style="margin:24px 0;">
                <a href="{reset_link}" style="background-color:#4f46e5;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;font-weight:bold;">Reset Password</a>
            </div>
            <p style="color:#666;font-size:14px">If you didn't request this, you can safely ignore this email.</p>
        </div>
        """
        return EmailService.send_email(to_email, subject, html)

    @staticmethod
    def send_otp(to_email: str, otp: str) -> bool:
        subject = "Your Login OTP - TradePilot"
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
            <h2 style="color:#111">Login Verification</h2>
            <p>Your one-time password (OTP) for logging into TradePilot is:</p>
            <div style="margin:24px 0;">
                <span style="background-color:#f3f4f6;color:#111827;padding:12px 24px;border-radius:6px;font-weight:bold;font-size:24px;letter-spacing:4px;">{otp}</span>
            </div>
            <p style="color:#666;font-size:14px">This code is valid for 10 minutes. Do not share it with anyone.</p>
        </div>
        """
        return EmailService.send_email(to_email, subject, html)
    @staticmethod
    def send_magic_link(to_email: str, magic_link: str) -> bool:
        subject = "Your Magic Login Link - TradePilot"
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
            <h2 style="color:#111">Secure Login</h2>
            <p>Click the button below to instantly log in to your TradePilot dashboard. This link expires in 15 minutes.</p>
            <div style="margin:24px 0;">
                <a href="{magic_link}" style="background-color:#4f46e5;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;font-weight:bold;">Log In Now</a>
            </div>
            <p style="color:#666;font-size:14px">If you didn't request this, you can safely ignore this email.</p>
        </div>
        """
        return EmailService.send_email(to_email, subject, html)

    @staticmethod
    def send_new_login_alert(to_email: str, ip: str, location: str, device: str) -> bool:
        subject = "Security Alert: New Login to TradePilot"
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
            <h2 style="color:#111">New Login Detected</h2>
            <p>We noticed a login to your TradePilot account from a new location.</p>
            <div style="margin-top:24px;padding:16px;background-color:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
                <p style="margin-bottom:4px"><strong>Device:</strong> {device}</p>
                <p style="margin-bottom:4px"><strong>IP Address:</strong> {ip}</p>
                <p style="margin-bottom:4px"><strong>Location:</strong> {location}</p>
            </div>
            <p style="color:#666;margin-top:24px">If this was you, you can safely ignore this email. If you don't recognize this activity, please log in and change your password immediately, and revoke unauthorized sessions in the Security tab.</p>
        </div>
        """
        return EmailService.send_email(to_email, subject, html)

    @staticmethod
    def send_broadcast(to_emails: list[str], subject: str, message: str) -> None:
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
            <h2 style="color:#111">{subject}</h2>
            <div style="margin-top:24px;padding:16px;background-color:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;white-space:pre-wrap;">
                {message}
            </div>
            <p style="color:#666;margin-top:24px;font-size:12px;">You are receiving this because you are an active merchant on TradePilot.</p>
        </div>
        """
        for email in to_emails:
            EmailService.send_email(email, subject, html)
