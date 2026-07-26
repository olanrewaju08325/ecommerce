"""
WebSocket manager for real-time notifications.
Merchants connect with their JWT token and receive push events for new orders, etc.
"""
import json
import asyncio
from typing import Dict, Set
from fastapi import WebSocket, WebSocketDisconnect, APIRouter, Depends, Query
from jose import jwt, JWTError
from app.config import get_settings

router = APIRouter(tags=["websockets"])
settings = get_settings()

class ConnectionManager:
    def __init__(self):
        # merchant_id -> set of connected websockets
        self._connections: Dict[str, Set[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, merchant_id: str):
        await websocket.accept()
        if merchant_id not in self._connections:
            self._connections[merchant_id] = set()
        self._connections[merchant_id].add(websocket)

    def disconnect(self, websocket: WebSocket, merchant_id: str):
        if merchant_id in self._connections:
            self._connections[merchant_id].discard(websocket)
            if not self._connections[merchant_id]:
                del self._connections[merchant_id]

    async def broadcast_to_merchant(self, merchant_id: str, payload: dict):
        """Push a JSON payload to all connected sockets for this merchant."""
        conns = self._connections.get(str(merchant_id), set())
        dead = set()
        for ws in conns:
            try:
                await ws.send_text(json.dumps(payload))
            except Exception:
                dead.add(ws)
        for ws in dead:
            conns.discard(ws)


manager = ConnectionManager()


def _decode_merchant_id(token: str) -> str | None:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        return payload.get("merchant_id")
    except JWTError:
        return None


@router.websocket("/ws/merchant")
async def merchant_ws(websocket: WebSocket, token: str = Query(None)):
    actual_token = token or websocket.cookies.get("access_token") or websocket.cookies.get("admin_token")
    if not actual_token:
        await websocket.close(code=4001, reason="Unauthorized")
        return

    merchant_id = _decode_merchant_id(actual_token)
    if not merchant_id:
        await websocket.close(code=4001, reason="Unauthorized")
        return

    await manager.connect(websocket, merchant_id)
    try:
        while True:
            # Keep connection alive; real events come from server → client
            data = await websocket.receive_text()
            # Optionally handle ping/pong or acks here
    except WebSocketDisconnect:
        manager.disconnect(websocket, merchant_id)
