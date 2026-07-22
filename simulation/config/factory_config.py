"""
factory_config.py — Configuration for the Industrial Factory Simulation

Defines all 20 zones, hazard classes, connections, and the 30-worker roster.
"""

from typing import List, Dict, Any

# Zone definition using dictionaries to be parsed by the ConfiguredPlant logic
ZONES_CONFIG: List[Dict[str, Any]] = [
    # Production
    {"id": "Z1", "name": "Coke Oven Battery East", "hazard": "EXTREME", "x": 1000, "y": 800, "w": 400, "h": 250, "confined": False},
    {"id": "Z2", "name": "Coke Oven Battery West", "hazard": "EXTREME", "x": 400, "y": 800, "w": 400, "h": 250, "confined": False},
    {"id": "Z7", "name": "Blast Furnace", "hazard": "EXTREME", "x": 2000, "y": 800, "w": 500, "h": 400, "confined": False},
    {"id": "Z8", "name": "Sinter Plant", "hazard": "HIGH", "x": 2800, "y": 800, "w": 450, "h": 300, "confined": False},
    
    # Existing Missing from user prompt but present in plant.py
    {"id": "Z3", "name": "By-Product Recovery Pit", "hazard": "EXTREME", "x": 1600, "y": 500, "w": 300, "h": 200, "confined": True},
    {"id": "Z4", "name": "Coal Handling", "hazard": "HIGH", "x": 200, "y": 1200, "w": 400, "h": 300, "confined": False},
    {"id": "Z9", "name": "Cooling Tower", "hazard": "MEDIUM", "x": 2200, "y": 400, "w": 300, "h": 300, "confined": False},
    {"id": "Z13", "name": "Slag Processing", "hazard": "HIGH", "x": 2800, "y": 1200, "w": 400, "h": 300, "confined": False},

    # Utilities
    {"id": "Z10", "name": "Oxygen Plant", "hazard": "HIGH", "x": 800, "y": 200, "w": 300, "h": 250, "confined": False},
    {"id": "Z11", "name": "Electrical Substation", "hazard": "HIGH", "x": 1200, "y": 200, "w": 300, "h": 250, "confined": False},
    {"id": "Z12", "name": "Water Treatment Plant", "hazard": "MEDIUM", "x": 1600, "y": 200, "w": 400, "h": 200, "confined": False},
    {"id": "Z14", "name": "Gas Compression Station", "hazard": "EXTREME", "x": 400, "y": 200, "w": 300, "h": 300, "confined": False},

    # Operations
    {"id": "Z5", "name": "Control Room", "hazard": "LOW", "x": 200, "y": 1800, "w": 300, "h": 200, "confined": False},
    {"id": "Z6", "name": "Maintenance Workshop", "hazard": "MEDIUM", "x": 800, "y": 1800, "w": 400, "h": 300, "confined": False},
    {"id": "Z15", "name": "Rail Loading Bay", "hazard": "MEDIUM", "x": 2400, "y": 1800, "w": 800, "h": 300, "confined": False},
    {"id": "Z16", "name": "Warehouse", "hazard": "MEDIUM", "x": 1400, "y": 1800, "w": 600, "h": 400, "confined": False},

    # Safety
    {"id": "Z17", "name": "Emergency Response Center", "hazard": "LOW", "x": 3400, "y": 200, "w": 400, "h": 300, "confined": False},
    {"id": "Z18", "name": "Security Control Center", "hazard": "LOW", "x": 3400, "y": 600, "w": 300, "h": 200, "confined": False},
    {"id": "Z19", "name": "Confined Space Area (Training/Insp)", "hazard": "HIGH", "x": 3400, "y": 1000, "w": 300, "h": 300, "confined": True},
    {"id": "Z20", "name": "Contractor Work Zone", "hazard": "MEDIUM", "x": 3400, "y": 1500, "w": 400, "h": 300, "confined": False},
]

# Connections to build corridors
CORRIDORS = [
    ("Z1", "Z2"), ("Z2", "Z4"), ("Z1", "Z3"), ("Z3", "Z7"), ("Z7", "Z8"),
    ("Z4", "Z5"), ("Z5", "Z6"), ("Z6", "Z16"), ("Z16", "Z15"), ("Z7", "Z15"),
    ("Z10", "Z1"), ("Z14", "Z2"), ("Z11", "Z7"), ("Z12", "Z9"),
    ("Z17", "Z18"), ("Z18", "Z11")
]

# 30 Workers total
WORKERS_CONFIG: List[Dict[str, Any]] = [
    # Z1 Coke Oven East (4)
    {"id": "W1", "name": "Rajan Kumar", "role": "Production Operator", "zone_id": "Z1", "skills": ["operation"], "traits": ["focused"]},
    {"id": "W2", "name": "Priya Menon", "role": "Smelter Technician", "zone_id": "Z1", "skills": ["smelting", "repair"], "traits": ["diligent"]},
    {"id": "W3", "name": "Arjun Singh", "role": "Material Handler", "zone_id": "Z1", "skills": ["logistics"], "traits": ["fast"]},
    {"id": "W4", "name": "Deepak Rao", "role": "Safety Inspector", "zone_id": "Z1", "skills": ["inspection"], "traits": ["cautious"]},

    # Z2 Coke Oven West (4)
    {"id": "W5", "name": "Lakshmi Iyer", "role": "Production Operator", "zone_id": "Z2", "skills": ["operation"], "traits": ["focused"]},
    {"id": "W6", "name": "Rahul Verma", "role": "Smelter Technician", "zone_id": "Z2", "skills": ["smelting", "repair"], "traits": ["diligent"]},
    {"id": "W7", "name": "Amit Sharma", "role": "Material Handler", "zone_id": "Z2", "skills": ["logistics"], "traits": ["strong"]},
    {"id": "W8", "name": "Kavita Reddy", "role": "Maintenance Technician", "zone_id": "Z2", "skills": ["repair"], "traits": ["methodical"]},

    # Z7 Blast Furnace (4)
    {"id": "W9", "name": "Vikram Patel", "role": "Production Operator", "zone_id": "Z7", "skills": ["operation"], "traits": ["experienced"]},
    {"id": "W10", "name": "Anil Gupta", "role": "Smelter Technician", "zone_id": "Z7", "skills": ["smelting"], "traits": ["focused"]},
    {"id": "W11", "name": "Ravi Kumar", "role": "Material Handler", "zone_id": "Z7", "skills": ["logistics"], "traits": ["fast"]},
    {"id": "W12", "name": "Meera Joshi", "role": "Maintenance Technician", "zone_id": "Z7", "skills": ["repair"], "traits": ["diligent"]},

    # Z8 Sinter Plant (3)
    {"id": "W13", "name": "Sanjay Dutt", "role": "Production Operator", "zone_id": "Z8", "skills": ["operation"], "traits": ["focused"]},
    {"id": "W14", "name": "Geeta Rao", "role": "Material Handler", "zone_id": "Z8", "skills": ["logistics"], "traits": ["cautious"]},
    {"id": "W15", "name": "Vishal Singh", "role": "Maintenance Technician", "zone_id": "Z8", "skills": ["repair"], "traits": ["methodical"]},

    # Z10 Oxygen Plant (2)
    {"id": "W16", "name": "Neha Kapoor", "role": "Production Operator", "zone_id": "Z10", "skills": ["operation"], "traits": ["diligent"]},
    {"id": "W17", "name": "Tarun Mishra", "role": "Maintenance Technician", "zone_id": "Z10", "skills": ["repair"], "traits": ["focused"]},

    # Z11 Substation (2)
    {"id": "W18", "name": "Pooja Desai", "role": "Electrical Engineer", "zone_id": "Z11", "skills": ["electrical", "repair"], "traits": ["cautious"]},
    {"id": "W19", "name": "Rakesh Nair", "role": "Maintenance Technician", "zone_id": "Z11", "skills": ["repair"], "traits": ["methodical"]},

    # Z12 Water Treatment (2)
    {"id": "W20", "name": "Sneha Patil", "role": "Production Operator", "zone_id": "Z12", "skills": ["operation"], "traits": ["focused"]},
    {"id": "W21", "name": "Gaurav Sen", "role": "Maintenance Technician", "zone_id": "Z12", "skills": ["repair"], "traits": ["diligent"]},

    # Z14 Gas Compression (2)
    {"id": "W22", "name": "Ananya Das", "role": "Production Operator", "zone_id": "Z14", "skills": ["operation"], "traits": ["cautious"]},
    {"id": "W23", "name": "Kiran Bose", "role": "Maintenance Technician", "zone_id": "Z14", "skills": ["repair"], "traits": ["methodical"]},

    # Z5 Control Room (2)
    {"id": "W24", "name": "Sunita Das", "role": "Control Room Operator", "zone_id": "Z5", "skills": ["monitoring", "operation"], "traits": ["alert"]},
    {"id": "W25", "name": "Nitin Shah", "role": "Control Room Operator", "zone_id": "Z5", "skills": ["monitoring", "operation"], "traits": ["alert"]},

    # Z6 Workshop (2)
    {"id": "W26", "name": "Mohammed Faiz", "role": "Maintenance Technician", "zone_id": "Z6", "skills": ["repair", "fabrication"], "traits": ["experienced"]},
    {"id": "W27", "name": "Simran Kaur", "role": "Electrical Engineer", "zone_id": "Z6", "skills": ["electrical", "repair"], "traits": ["focused"]},

    # Z15 Rail Bay (1)
    {"id": "W28", "name": "Ajay Tiwari", "role": "Rail Operator", "zone_id": "Z15", "skills": ["logistics", "operation"], "traits": ["diligent"]},

    # Z16 Warehouse (1)
    {"id": "W29", "name": "Bhavna Jain", "role": "Warehouse Staff", "zone_id": "Z16", "skills": ["logistics", "inventory"], "traits": ["methodical"]},

    # Z17 Emergency Center (1)
    {"id": "W30", "name": "Chetan Bhagat", "role": "Emergency Responder", "zone_id": "Z17", "skills": ["rescue", "medical"], "traits": ["brave", "fast"]},

    # Z18 Security Center (1)
    {"id": "W31", "name": "Dinesh Reddy", "role": "Security Officer", "zone_id": "Z18", "skills": ["security", "monitoring"], "traits": ["alert"]},

    # Z19 Confined Space Area (1)
    {"id": "W32", "name": "Arjun Das", "role": "Safety Inspector", "zone_id": "Z19", "skills": ["inspection", "safety"], "traits": ["cautious"]},

    # Z20 Contractor Zone (1)
    {"id": "W33", "name": "Harish Patel", "role": "Maintenance Technician", "zone_id": "Z20", "skills": ["repair", "general"], "traits": ["methodical"]},
]
