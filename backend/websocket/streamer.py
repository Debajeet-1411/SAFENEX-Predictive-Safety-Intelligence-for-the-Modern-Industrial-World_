from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import List
import asyncio
import logging
from dataclasses import asdict

from backend.services.runner import event_bus

logger = logging.getLogger(__name__)
router = APIRouter()

class ConnectionManager:
    """Manages active WebSocket connections and broadcasting."""
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket client connected. Total clients: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            logger.info(f"WebSocket client disconnected. Total clients: {len(self.active_connections)}")

    async def broadcast(self, message: dict):
        # Create a copy of the list to avoid runtime errors if clients drop during iteration
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.warning(f"Failed to send to client, dropping: {e}")
                self.disconnect(connection)

manager = ConnectionManager()

def attach_event_bus():
    """
    Subscribes to the synchronous EventBus and bridges events into the async WebSocket manager.
    """
    topics = [
        "worker_movement", "worker_fatigue", "ppe_violations",
        "sensor_readings", "equipment_health", "maintenance_updates",
        "permit_updates", "risk_alerts", "zone_risk_profiles", "incidents",
        "timeline_update", "ai_analysis_update"
    ]

    def make_callback(topic_name: str):
        def callback(event):
            try:
                if isinstance(event, dict):
                    data = event
                else:
                    data = asdict(event)
                # Convert datetime objects to ISO strings for JSON serialization
                for key, value in list(data.items()):
                    if hasattr(value, "isoformat"):
                        data[key] = value.isoformat()

                payload = {
                    "topic": topic_name,
                    "event_type": type(event).__name__ if not isinstance(event, dict) else topic_name,
                    "data": data
                }
                
                # Schedule the async broadcast on the main event loop
                loop = asyncio.get_running_loop()
                loop.create_task(manager.broadcast(payload))
            except Exception as e:
                logger.error(f"Error bridging event to websocket: {e}")
        return callback

    for t in topics:
        event_bus.subscribe(t, make_callback(t))
    logger.info("WebSocket bridge attached to EventBus.")


@router.websocket("/ws/stream")
async def websocket_endpoint(websocket: WebSocket):
    """
    Endpoint for clients to subscribe to the real-time event stream.
    """
    await manager.connect(websocket)
    try:
        while True:
            # We keep the connection open, waiting for client disconnections
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
