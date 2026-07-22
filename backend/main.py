from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import asyncio
import logging

from backend.api.routes import router as api_router
from backend.websocket.streamer import router as ws_router, attach_event_bus
from backend.services.runner import run_simulation_loop, stop_simulation

logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Manages the lifecycle of the FastAPI application.
    """
    logger.info("Starting Application Lifespan...")
    
    # 1. Attach EventBus to WebSocket Manager
    attach_event_bus()
    
    # 2. Launch Background Simulation Task
    sim_task = asyncio.create_task(run_simulation_loop())
    logger.info("Simulation background task launched successfully.")
    
    yield # Application serves requests here
    
    # 3. Shutdown Sequence
    logger.info("Shutdown signal received. Stopping simulation...")
    stop_simulation()
    
    sim_task.cancel()
    try:
        await sim_task
    except asyncio.CancelledError:
        pass
        
    logger.info("Application shutdown complete.")


app = FastAPI(
    title="Industrial Safety Digital Twin API",
    description="Real-time event streaming and state management for the industrial plant simulation.",
    lifespan=lifespan
)

# Enable CORS for React frontend (Phase 4)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(api_router)
app.include_router(ws_router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
