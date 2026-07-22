"""
logistics.py — Conveyor networks and material flow.
Coal Yard -> Coke Ovens -> Blast Furnace -> Warehouse -> Rail Bay
"""

import pygame
from typing import List

class ConveyorItem:
    def __init__(self, x: float, y: float, item_type: str):
        self.x = x
        self.y = y
        self.type = item_type
        self.progress = 0.0 # 0 to 1 along current segment

class ConveyorBelt:
    def __init__(self, points: List[tuple]):
        self.points = points
        self.items: List[ConveyorItem] = []
        
    def add_item(self, item_type: str):
        self.items.append(ConveyorItem(self.points[0][0], self.points[0][1], item_type))

    def update(self, dt: float):
        speed = 50.0 * dt
        for item in self.items:
            # Simplified point-to-point movement for demo
            pass

    def draw(self, screen: pygame.Surface, offset_x: float, offset_y: float):
        # Draw belt
        if len(self.points) > 1:
            adjusted = [(p[0] - offset_x, p[1] - offset_y) for p in self.points]
            pygame.draw.lines(screen, (71, 85, 105), False, adjusted, 16)
            pygame.draw.lines(screen, (15, 23, 42), False, adjusted, 10)
