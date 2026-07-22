"""
main.py — The Digital Twin Pygame Entry Point.
"""

import pygame
import sys
import math

from events import EventManager
from risk_engine import RiskEngine
from simulation import DigitalTwinPlant, SimulationController
from intelligence.alert_manager import AlertManager
from intelligence.prediction import PredictionEngine
from agents.risk_agent import RiskAgent

WIDTH, HEIGHT = 1100, 750

class App:
    def __init__(self):
        pygame.init()
        self.screen = pygame.display.set_mode((WIDTH, HEIGHT))
        pygame.display.set_caption("SafeGuard - Industrial Digital Twin")
        self.clock = pygame.time.Clock()
        
        # 1. Initialize core logic
        self.plant = DigitalTwinPlant() # Our config-loaded plant
        self.events = EventManager()
        self.risk_engine = RiskEngine(self.plant, self.events)
        
        # 2. Initialize simulation & graphics
        self.sim = SimulationController(self.risk_engine, headless=False)
        
        # 3. Initialize Intelligence & Agents
        self.alert_manager = AlertManager()
        self.prediction_engine = PredictionEngine()
        self.risk_agent = RiskAgent(self.alert_manager)
        
        # Load sprites
        import os
        assets_dir = os.path.join(os.path.dirname(__file__), "..", "src", "assets")
        char_path = os.path.join(assets_dir, "neo_zero_char_01.png")
        try:
            sheet = pygame.image.load(char_path).convert_alpha()
            self.worker_sprite = pygame.Surface((32, 32), pygame.SRCALPHA)
            self.worker_sprite.blit(sheet, (0, 0), (32, 0, 32, 32)) # try grab second frame
            self.worker_sprite = pygame.transform.scale(self.worker_sprite, (64, 64))
        except Exception:
            self.worker_sprite = None

        # UI Fonts
        self.font = pygame.font.SysFont("Consolas", 14)
        self.big_font = pygame.font.SysFont("Consolas", 20, bold=True)
        
        self.running = True
        
    def handle_input(self, dt):
        keys = pygame.key.get_pressed()
        speed = 500 * dt
        if keys[pygame.K_w]: self.sim.camera.move_by(0, -speed)
        if keys[pygame.K_s]: self.sim.camera.move_by(0, speed)
        if keys[pygame.K_a]: self.sim.camera.move_by(-speed, 0)
        if keys[pygame.K_d]: self.sim.camera.move_by(speed, 0)
        
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                self.running = False
                
    def draw_hud(self):
        # Semi-transparent HUD overlay
        hud = pygame.Surface((350, HEIGHT), pygame.SRCALPHA)
        hud.fill((15, 23, 42, 230))
        self.screen.blit(hud, (WIDTH - 350, 0))
        
        y = 20
        title = self.big_font.render("DIGITAL TWIN INTELLIGENCE", True, (148, 163, 184))
        self.screen.blit(title, (WIDTH - 330, y))
        y += 40
        
        # Global Status
        status = self.risk_agent.get_status()
        if status["is_emergency"]:
            warn = self.big_font.render(f"EMERGENCY: ZONE {status['emergency_zone']}", True, (239, 68, 68))
            self.screen.blit(warn, (WIDTH - 330, y))
        else:
            ok = self.big_font.render("PLANT STATUS: NOMINAL", True, (34, 197, 94))
            self.screen.blit(ok, (WIDTH - 330, y))
        y += 40
        
        # Critical Alerts
        alerts = self.alert_manager.get_critical_alerts() + self.alert_manager.get_high_alerts()
        for i, alert in enumerate(alerts[:5]): # Show top 5
            color = (239, 68, 68) if alert["severity"] == "CRITICAL" else (245, 158, 11)
            t = self.font.render(f"[{alert['severity']}] Zone {alert['zone_id']}", True, color)
            self.screen.blit(t, (WIDTH - 330, y))
            
            # Wrap text manually or just trim for demo
            desc = self.font.render(alert['title'][:40] + "...", True, (203, 213, 225))
            self.screen.blit(desc, (WIDTH - 330, y + 20))
            y += 50
            
    def draw_workers(self, cam_x, cam_y):
        for w_id, w in self.sim.worker_manager.workers.items():
            screen_x = w.x - cam_x
            screen_y = w.y - cam_y
            
            # Draw Worker
            if hasattr(self, 'worker_sprite') and self.worker_sprite:
                # Add a red tint if evacuating
                if w.state.name == "EMERGENCY_EVACUATION":
                    tinted = self.worker_sprite.copy()
                    tinted.fill((255, 100, 100, 100), special_flags=pygame.BLEND_RGBA_MULT)
                    self.screen.blit(tinted, (screen_x - 32, screen_y - 32))
                else:
                    self.screen.blit(self.worker_sprite, (screen_x - 32, screen_y - 32))
            else:
                color = (239, 68, 68) if w.state.name == "EMERGENCY_EVACUATION" else (148, 163, 184)
                pygame.draw.circle(self.screen, color, (int(screen_x), int(screen_y)), 10)
                pygame.draw.circle(self.screen, w.helmet_color, (int(screen_x), int(screen_y)-3), 5)
            
            # Label
            name = self.font.render(w.name.split()[0], True, (241, 245, 249))
            self.screen.blit(name, (screen_x - 15, screen_y - 45))
            
            # Task indicator
            if w.current_task:
                task_lbl = pygame.font.SysFont("Consolas", 10).render(w.current_task.name[:10], True, (253, 230, 138))
                self.screen.blit(task_lbl, (screen_x - 15, screen_y + 25))

    def run(self):
        while self.running:
            dt = self.clock.tick(30) / 1000.0
            self.handle_input(dt)
            
            # 1. Tick Risk Engine
            profiles = self.risk_engine.tick()
            
            # 2. Feed Intelligence
            self.alert_manager.process_risk_profiles(profiles)
            self.risk_agent.evaluate()
            global_status = self.risk_agent.get_status()
            
            # 3. Tick Simulation (Workers, Logistics)
            self.sim.update(dt, global_status)
            
            # 4. Render
            cam_x = self.sim.camera.x
            cam_y = self.sim.camera.y
            
            self.sim.map.draw(self.screen, cam_x, cam_y)
            self.draw_workers(cam_x, cam_y)
            self.draw_hud()
            
            pygame.display.flip()

        pygame.quit()
        sys.exit()

if __name__ == "__main__":
    app = App()
    app.run()