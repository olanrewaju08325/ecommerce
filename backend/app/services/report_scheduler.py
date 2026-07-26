from apscheduler.schedulers.asyncio import AsyncIOScheduler
from app.database import AsyncSessionLocal
from sqlalchemy import select, func
from app.models.merchant import Merchant
from app.models.order import Order
from app.models.cart import Cart
from app.models.user import User
from app.models.inventory import InventoryItem
from app.models.marketing import EmailAutomationLog
from app.services.email_service import EmailService
import datetime

scheduler = AsyncIOScheduler()

async def generate_weekly_reports():
    print("[Cron] Generating weekly sales reports for merchants...")
    async with AsyncSessionLocal() as db:
        merchants_res = await db.execute(select(Merchant))
        merchants = merchants_res.scalars().all()

        one_week_ago = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=7)

        for merchant in merchants:
            if not merchant.business_email:
                continue
                
            result = await db.execute(
                select(
                    func.count(Order.id).label("total_orders"),
                    func.sum(Order.total_amount).label("total_revenue")
                ).where(
                    Order.merchant_id == merchant.id,
                    Order.status == "paid",
                    Order.created_at >= one_week_ago
                )
            )
            agg = result.first()
            orders = agg.total_orders or 0
            revenue = float(agg.total_revenue or 0)
            
            subject = "Your Weekly TradePilot Report"
            html = f"""
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
                <h2>Weekly Sales Report</h2>
                <p>Hello {merchant.name},</p>
                <p>Here is your summary for the past 7 days:</p>
                <ul>
                    <li><strong>Orders Completed:</strong> {orders}</li>
                    <li><strong>Total Revenue:</strong> NGN {revenue:,.2f}</li>
                </ul>
                <p>Log in to your dashboard for more insights!</p>
            </div>
            """
            
            EmailService.send_email(merchant.business_email, subject, html)
    print("[Cron] Weekly sales reports generation complete.")

async def run_abandoned_cart_recovery():
    print("[Cron] Running abandoned cart recovery...")
    async with AsyncSessionLocal() as db:
        twenty_four_hours_ago = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=24)
        forty_eight_hours_ago = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=48)
        
        # Carts abandoned between 2 and 48 hours ago
        two_hours_ago = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=2)
        forty_eight_hours_ago = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=48)
        
        carts_res = await db.execute(
            select(Cart, User).join(User, Cart.user_id == User.id)
            .where(
                Cart.updated_at <= two_hours_ago,
                Cart.updated_at > forty_eight_hours_ago,
                Cart.abandoned_email_sent == False
            )
        )
        for cart, user in carts_res.all():
            if not user.email:
                continue
                
            subject = "You left something behind!"
            html = f"<p>Hi {user.full_name},</p><p>You left some items in your cart. Come back and complete your purchase!</p>"
            EmailService.send_email(user.email, subject, html)
            
            cart.abandoned_email_sent = True
            
            db.add(EmailAutomationLog(
                merchant_id=cart.merchant_id,
                customer_email=user.email,
                automation_type="abandoned_cart"
            ))
        await db.commit()

async def run_vip_customer_rewards():
    print("[Cron] Running VIP customer rewards...")
    async with AsyncSessionLocal() as db:
        # Users with exactly 5 orders
        result = await db.execute(
            select(Order.user_id, Order.merchant_id, func.count(Order.id).label("order_count"))
            .where(Order.status == 'completed')
            .group_by(Order.user_id, Order.merchant_id)
            .having(func.count(Order.id) == 5)
        )
        
        for row in result.all():
            if not row.user_id:
                continue
                
            user_res = await db.execute(select(User).where(User.id == row.user_id))
            user = user_res.scalars().first()
            if not user or not user.email:
                continue
                
            log_res = await db.execute(
                select(EmailAutomationLog).where(
                    EmailAutomationLog.customer_email == user.email,
                    EmailAutomationLog.automation_type == "vip_reward",
                    EmailAutomationLog.merchant_id == row.merchant_id
                )
            )
            if log_res.scalars().first():
                continue
                
            subject = "You're a VIP! Here's a special reward"
            html = f"<p>Hi {user.full_name},</p><p>Thank you for your 5th purchase! Use code <strong>VIP10</strong> for 10% off your next order.</p>"
            EmailService.send_email(user.email, subject, html)
            
            db.add(EmailAutomationLog(
                merchant_id=row.merchant_id,
                customer_email=user.email,
                automation_type="vip_reward"
            ))
        await db.commit()

async def run_low_stock_alerts():
    print("[Cron] Running low stock alerts...")
    async with AsyncSessionLocal() as db:
        items_res = await db.execute(
            select(InventoryItem, Merchant).join(Merchant, InventoryItem.merchant_id == Merchant.id)
            .where(InventoryItem.quantity < 10)
        )
        
        for item, merchant in items_res.all():
            if not merchant.business_email:
                continue
                
            log_res = await db.execute(
                select(EmailAutomationLog).where(
                    EmailAutomationLog.customer_email == merchant.business_email,
                    EmailAutomationLog.automation_type == f"low_stock_{item.id}"
                )
            )
            if log_res.scalars().first():
                continue
                
            subject = f"Low Stock Alert: {item.id}"
            html = f"<p>Hi {merchant.name},</p><p>An item has dropped below the low stock threshold (Quantity: {item.quantity}). Please restock soon.</p>"
            EmailService.send_email(merchant.business_email, subject, html)
            
            db.add(EmailAutomationLog(
                merchant_id=merchant.id,
                customer_email=merchant.business_email,
                automation_type=f"low_stock_{item.id}"
            ))
        await db.commit()

def start_scheduler():
    if not scheduler.running:
        scheduler.add_job(generate_weekly_reports, 'cron', day_of_week='mon', hour=8, minute=0)
        scheduler.add_job(run_abandoned_cart_recovery, 'interval', hours=1)
        scheduler.add_job(run_vip_customer_rewards, 'cron', hour=9, minute=0)
        scheduler.add_job(run_low_stock_alerts, 'cron', hour=10, minute=0)
        scheduler.start()
        print("[Scheduler] Started APScheduler with marketing jobs.")

def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        print("[Scheduler] Shutdown complete.")
