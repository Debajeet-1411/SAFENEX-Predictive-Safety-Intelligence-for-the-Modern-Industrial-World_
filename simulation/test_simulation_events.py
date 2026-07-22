import time
from event_bus import EventBus
from plant import SteelPlant
from events import EventManager
from risk_engine import RiskEngine
from simulation import SimulationController
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

def main():
    print("Initializing Event Bus...")
    eb = EventBus()
    
    # Subscribe to all topics to print them
    def print_event(topic):
        def cb(event):
            # Print the class name and the data inside it
            print(f"[{topic.upper()}] {type(event).__name__}: {event}")
        return cb
        
    topics = [
        "worker_movement", "worker_fatigue", "ppe_violations",
        "sensor_readings", "equipment_health", "maintenance_updates",
        "permit_updates", "risk_alerts", "zone_risk_profiles", "incidents"
    ]
    for t in topics:
        eb.subscribe(t, print_event(t))

    print("Initializing Simulation Components...")
    # Follow the architecture from main.py but inject EventBus
    plant = SteelPlant()
    events = EventManager(event_bus=eb)
    risk_engine = RiskEngine(plant, events, event_bus=eb)
    sim = SimulationController(risk_engine, event_bus=eb)
    
    print("Running Simulation for 60 ticks (accelerated)...")
    
    # Run 60 ticks to ensure events trigger.
    # RiskEngine tick fires sensor and event updates.
    # SimulationController tick fires worker movement and updates.
    for i in range(1, 61):
        # We need a dummy global status since we bypassed RiskAgent
        dummy_status = {"is_emergency": False, "emergency_zone": None}
        
        # 1. Tick Risk Engine
        profiles = risk_engine.tick(scenario="vizag_replay") # Use vizag_replay to force sensor spikes
        
        # 2. Tick Simulation (Workers)
        # Assuming dt=1.0 for each tick
        sim.update(1.0, dummy_status)
        
        time.sleep(0.05) # Slow down slightly just for human readability if running manually

    print("Simulation completed.")

if __name__ == "__main__":
    main()
