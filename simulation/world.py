"""
world.py — Logical representation of the environment, paths, and positions.
"""

from typing import Dict, Any, List
import random

class World:
    def __init__(self, config_zones: List[Dict[str, Any]]):
        self.zones = config_zones
        self.zone_lookup = {z["id"]: z for z in config_zones}

    def get_random_point_in_zone(self, zone_id: str) -> tuple:
        z = self.zone_lookup.get(zone_id)
        if not z: return (0, 0)
        padding = 40
        x = z["x"] + random.uniform(padding, z["w"] - padding)
        y = z["y"] + random.uniform(padding, z["h"] - padding)
        return x, y
        
    def get_zone_center(self, zone_id: str) -> tuple:
        z = self.zone_lookup.get(zone_id)
        if not z: return (0, 0)
        return z["x"] + z["w"]/2, z["y"] + z["h"]/2
