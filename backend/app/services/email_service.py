from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail
from app.config import get_settings

settings = get_settings()

class EmailService:
    @staticmethod
    def send_email(to_email: str, subject: str, html_content: str):
        if not settings.SENDGRID_API_KEY:
            print(f"Skipping email to {to_email} (No SendGrid API Key)")
            return False
            
        message = Mail(
            from_email='noreply@ecommerce-saas.com',
            to_emails=to_email,
            subject=subject,
            html_content=html_content
        )
        try:
            sg = SendGridAPIClient(settings.SENDGRID_API_KEY)
            response = sg.send(message)
            return response.status_code in (200, 201, 202)
        except Exception as e:
            print(f"Error sending email: {e}")
            return False

    @staticmethod
    def send_order_confirmation(to_email: str, order_ref: str, total: float):
        subject = f"Order Confirmation - {order_ref}"
        html = f"<p>Thank you for your order!</p><p>Your order <strong>{order_ref}</strong> for <strong>NGN {total}</strong> has been received and is pending payment.</p>"
        return EmailService.send_email(to_email, subject, html)
        
    @staticmethod
    def send_payment_confirmed(to_email: str, order_ref: str):
        subject = f"Payment Confirmed - {order_ref}"
        html = f"<p>Great news!</p><p>We have confirmed your payment for order <strong>{order_ref}</strong>.</p>"
        return EmailService.send_email(to_email, subject, html)
        
    @staticmethod
    def send_order_fulfilled(to_email: str, order_ref: str):
        subject = f"Order Shipped - {order_ref}"
        html = f"<p>Good news!</p><p>Your order <strong>{order_ref}</strong> has been shipped.</p>"
        return EmailService.send_email(to_email, subject, html)
