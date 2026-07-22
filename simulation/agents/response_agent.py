"""
response_agent.py — Orchestrates emergency responders.
"""

class ResponseAgent:
    def __init__(self, worker_manager):
        self.worker_manager = worker_manager

    def dispatch_responders(self, emergency_zone: str):
        """Sends emergency responders to the incident."""
        from worker import WorkerRole, WorkerState
        
        for w_id, w in self.worker_manager.workers.items():
            if w.role == WorkerRole.EMERGENCY_RESPONDER:
                if w.current_task and w.current_task.target_zone == emergency_zone:
                    continue # Already going there
                # The worker AI handles this via factory_status passed in update()
                # But the agent can forcefully override if needed.
