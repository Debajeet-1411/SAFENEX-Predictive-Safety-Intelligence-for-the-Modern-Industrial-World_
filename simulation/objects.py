"""
objects.py — Dynamic machines (furnaces, compressors) with animation states.
"""

import pygame
from typing import Dict, Any

class Machine:
    def __init__(self, name: str, x: int, y: int, m_type: str):
        self.name = name
        self.x = x
        self.y = y
        self.type = m_type
        self.is_running = True
        self.animation_timer = 0.0
        self.color = (100, 116, 139) # slate 500

    def update(self, dt: float):
        if self.is_running:
            self.animation_timer += dt

    def draw(self, screen: pygame.Surface, offset_x: float, offset_y: float):
        rect = pygame.Rect(self.x - offset_x, self.y - offset_y, 80, 80)
        pygame.draw.rect(screen, self.color, rect, border_radius=8)
        
        # Simple blinking light for animation
        if self.is_running and int(self.animation_timer * 2) % 2 == 0:
            pygame.draw.circle(screen, (34, 197, 94), (self.x - offset_x + 40, self.y - offset_y + 40), 10)
        elif not self.is_running:
            pygame.draw.circle(screen, (239, 68, 68), (self.x - offset_x + 40, self.y - offset_y + 40), 10)
