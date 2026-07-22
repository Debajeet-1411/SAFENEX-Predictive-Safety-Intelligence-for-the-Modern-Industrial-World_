"""
camera.py — 2D Camera to pan around the large industrial map.
"""

class Camera:
    def __init__(self, screen_width: int, screen_height: int, map_width: int, map_height: int):
        self.x = 0.0
        self.y = 0.0
        self.screen_width = screen_width
        self.screen_height = screen_height
        self.map_width = map_width
        self.map_height = map_height
        
        self.target_x = 0.0
        self.target_y = 0.0
        self.zoom = 1.0

    def update(self, dt: float):
        # Smooth camera tracking
        dx = self.target_x - self.x
        dy = self.target_y - self.y
        self.x += dx * 5.0 * dt
        self.y += dy * 5.0 * dt
        
        # Clamp to map bounds
        self.x = max(0, min(self.x, self.map_width - self.screen_width))
        self.y = max(0, min(self.y, self.map_height - self.screen_height))

    def move_by(self, dx: float, dy: float):
        self.target_x += dx
        self.target_y += dy
        
    def look_at(self, x: float, y: float):
        self.target_x = x - (self.screen_width / 2)
        self.target_y = y - (self.screen_height / 2)
