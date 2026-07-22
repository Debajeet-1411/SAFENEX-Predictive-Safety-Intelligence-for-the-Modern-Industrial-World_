from typing import Callable, Dict, List, Any
import logging

class EventBus:
    """
    A simple synchronous in-memory event bus.
    Decouples simulation components (publishers) from intelligence/API layers (subscribers).
    """
    def __init__(self):
        # Dictionary mapping topic name to a list of callback functions
        self._subscribers: Dict[str, List[Callable[[Any], None]]] = {}
        # Optional: Store a history of events for replay/debugging
        self._history: List[tuple[str, Any]] = []

    def subscribe(self, topic: str, callback: Callable[[Any], None]):
        """Register a callback function to be called when an event is published to the topic."""
        if topic not in self._subscribers:
            self._subscribers[topic] = []
        self._subscribers[topic].append(callback)

    def publish(self, topic: str, event_data: Any):
        """Publish an event to a specific topic. All registered callbacks will be invoked."""
        self._history.append((topic, event_data))
        
        # Keep history bounded to avoid memory leaks
        if len(self._history) > 10000:
            self._history.pop(0)

        if topic in self._subscribers:
            for callback in self._subscribers[topic]:
                try:
                    callback(event_data)
                except Exception as e:
                    logging.error(f"Error in subscriber for topic {topic}: {e}")

    def clear(self):
        """Clear all subscribers and history (mostly for testing)."""
        self._subscribers.clear()
        self._history.clear()
