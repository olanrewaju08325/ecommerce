import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_register_user(client: AsyncClient):
    response = await client.post(
        "/auth/register",
        json={
            "email": "test@example.com",
            "full_name": "Test User",
            "password": "testpassword"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "test@example.com"
    assert "id" in data

@pytest.mark.asyncio
async def test_login_user(client: AsyncClient):
    # Register first
    await client.post(
        "/auth/register",
        json={
            "email": "login@example.com",
            "full_name": "Login User",
            "password": "password123"
        }
    )
    
    # Login
    response = await client.post(
        "/auth/login",
        json={
            "email": "login@example.com",
            "password": "password123"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"

@pytest.mark.asyncio
async def test_refresh_token(client: AsyncClient):
    # Register and Login
    await client.post(
        "/auth/register",
        json={"email": "refresh@example.com", "full_name": "R", "password": "p"}
    )
    login_res = await client.post(
        "/auth/login",
        json={"email": "refresh@example.com", "password": "p"}
    )
    refresh_token = login_res.json()["refresh_token"]
    
    # Refresh
    response = await client.post(
        "/auth/refresh",
        json={"refresh_token": refresh_token}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data

@pytest.mark.asyncio
async def test_logout(client: AsyncClient):
    # Register and Login
    await client.post(
        "/auth/register",
        json={"email": "logout@example.com", "full_name": "L", "password": "p"}
    )
    login_res = await client.post(
        "/auth/login",
        json={"email": "logout@example.com", "password": "p"}
    )
    tokens = login_res.json()
    
    # Logout
    response = await client.post(
        "/auth/logout",
        json={"refresh_token": tokens["refresh_token"]},
        headers={"Authorization": f"Bearer {tokens['access_token']}"}
    )
    assert response.status_code == 204
