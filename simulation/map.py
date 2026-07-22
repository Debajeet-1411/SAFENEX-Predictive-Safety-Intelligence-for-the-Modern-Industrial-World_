"""
map.py — Rendering of the factory environment.
"""

import pygame
from typing import Dict, Any, List

class FactoryMap:
    def __init__(self, width: int, height: int, zones_config: List[Dict[str, Any]]):
        self.width = width
        self.height = height
        self.zones = zones_config
        self.bg_color = (15, 23, 42) # Slate 900 (Dark digital twin)
        self.grid_color = (30, 41, 59) # Slate 800
        
        # Pre-render static background to surface for performance
        self.surface = pygame.Surface((self.width, self.height))
        self._render_static()

    def _render_static(self):
        import os
        assets_dir = os.path.join(os.path.dirname(__file__), "..", "src", "assets")
        bg_path = os.path.join(assets_dir, "ChatGPT Image Jun 24, 2026, 10_01_05 AM.png")
        
        try:
            bg_image = pygame.image.load(bg_path).convert()
            # Scale to match the 4000x2500 world bounds
            bg_image = pygame.transform.smoothscale(bg_image, (self.width, self.height))
            self.surface.blit(bg_image, (0, 0))
        except Exception as e:
            print(f"Warning: Could not load background image: {e}")
            self.surface.fill(self.bg_color)
            
            # Fallback Grid
            for x in range(0, self.width, 100):
                pygame.draw.line(self.surface, self.grid_color, (x, 0), (x, self.height), 2)
            for y in range(0, self.height, 100):
                pygame.draw.line(self.surface, self.grid_color, (0, y), (self.width, y), 2)
                
            # Fallback Draw Zones
            for z in self.zones:
                rect = pygame.Rect(z["x"], z["y"], z["w"], z["h"])
                pygame.draw.rect(self.surface, (15, 30, 45), rect)
                pygame.draw.rect(self.surface, (51, 65, 85), rect, 4)
                font = pygame.font.SysFont("Consolas", 24, bold=True)
                text = font.render(f"[{z['id']}] {z['name']}", True, (148, 163, 184))
                self.surface.blit(text, (z["x"] + 10, z["y"] + 10))

    def draw(self, screen: pygame.Surface, camera_offset_x: float, camera_offset_y: float):
        # We blit the pre-rendered map offset by the camera
        screen.blit(self.surface, (-camera_offset_x, -camera_offset_y))
