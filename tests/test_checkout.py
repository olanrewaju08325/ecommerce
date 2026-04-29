import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from unittest.mock import patch

@pytest.mark.asyncio
async def test_checkout_flow(client: AsyncClient, db: AsyncSession, seed_roles, merchant):
    # 1. Setup: User, Product, Inventory, Warehouse
    from app.models.user import User
    from app.models.product import Product, Category
    from app.models.inventory import Warehouse, InventoryItem
    from app.services.auth_service import get_password_hash, create_access_token

    import uuid
    u = uuid.uuid4().hex[:8]
    user = User(email=f"ch-{u}@test.com", full_name="CH", hashed_password=get_password_hash("p"), merchant_id=merchant.id)
    db.add(user)
    await db.commit()
    token = create_access_token({"sub": str(user.id)})

    cat = Category(name=f"Cat Checkout {u}", slug=f"cat-checkout-{u}", merchant_id=merchant.id)
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    
    p = Product(name=f"Prod Checkout {u}", slug=f"prod-checkout-{u}", base_price=100.0, category_id=cat.id, merchant_id=merchant.id)
    db.add(p)
    await db.commit()
    await db.refresh(p)

    w = Warehouse(name=f"Warehouse {u}", location="Lagos", merchant_id=merchant.id)
    db.add(w)
    await db.commit()
    await db.refresh(w)

    inv = InventoryItem(product_id=p.id, warehouse_id=w.id, quantity=10, merchant_id=merchant.id)
    db.add(inv)
    await db.commit()

    # 2. Add to cart
    headers = {"Authorization": f"Bearer {token}"}
    await client.post("/cart/items", json={"product_id": str(p.id), "quantity": 2}, headers=headers)

    # 3. Checkout
    # Mock Paystack initialization
    with patch("app.services.payment_service.PaymentService.initialize_transaction") as mock_pay:
        mock_pay.return_value = {
            "payment_instructions": "Please transfer to 9032517376",
            "reference": "ref123"
        }
        
        res = await client.post(
            "/orders/checkout", 
            json={"shipping_address": "123 Street, Lagos"},
            headers=headers
        )
        
    assert res.status_code == 201
    data = res.json()
    assert "payment_instructions" in data
    assert "9032517376" in data["payment_instructions"]

    # 4. Verify inventory is reserved
    await db.refresh(inv)
    assert inv.reserved_quantity == 2
