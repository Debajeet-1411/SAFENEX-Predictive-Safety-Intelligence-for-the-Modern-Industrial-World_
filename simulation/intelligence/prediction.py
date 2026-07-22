"""
prediction.py — Predictive Intelligence Engine

Forecasts accumulation of hazards based on sensor data streams.
"""

from typing import Dict, Any, List

class PredictionEngine:
    def __init__(self):
        self.historical_data: Dict[str, List[float]] = {}
        self.max_history = 50

    def feed_sensor_data(self, sensor_id: str, value: float):
        if sensor_id not in self.historical_data:
            self.historical_data[sensor_id] = []
        self.historical_data[sensor_id].append(value)
        if len(self.historical_data[sensor_id]) > self.max_history:
            self.historical_data[sensor_id].pop(0)

    def predict_hazard(self, sensor_id: str, current_threshold: float, critical_threshold: float) -> Dict[str, Any]:
        """Simple linear regression to forecast time to critical threshold."""
        history = self.historical_data.get(sensor_id, [])
        if len(history) < 10:
            return {"probability": 0.0, "time_to_breach": None, "trend": "stable"}

        # Calculate slope (trend)
        x_mean = sum(range(len(history))) / len(history)
        y_mean = sum(history) / len(history)
        
        numerator = sum((x - x_mean) * (y - y_mean) for x, y in enumerate(history))
        denominator = sum((x - x_mean)**2 for x in range(len(history)))
        
        slope = numerator / denominator if denominator != 0 else 0

        trend = "stable"
        if slope > 0.5: trend = "rising_fast"
        elif slope > 0.1: trend = "rising"
        elif slope < -0.1: trend = "falling"

        # Predict time to breach
        time_to_breach = None
        probability = 0.0
        if slope > 0:
            current_val = history[-1]
            distance = critical_threshold - current_val
            if distance > 0:
                time_to_breach = distance / slope
                # Probability scales with how fast it's approaching
                probability = min(1.0, max(0.0, 1.0 - (time_to_breach / 100.0)))
            else:
                probability = 1.0
                time_to_breach = 0.0

        return {
            "trend": trend,
            "slope": slope,
            "probability": probability,
            "time_to_breach": time_to_breach
        }
