#!/usr/bin/env python3
import os
import time
import json
import requests

# Optional: use Adafruit_DHT if installed; otherwise fallback to a dummy generator
try:
    import Adafruit_DHT  # type: ignore
except Exception:
    Adafruit_DHT = None

API_URL = os.getenv("API_URL", "http://localhost:4000/api/ingest")
DEVICE_TOKEN = os.getenv("DEVICE_TOKEN", "")
SENSOR = os.getenv("SENSOR", "DHT22").upper()      # DHT11 or DHT22
GPIO_PIN = int(os.getenv("GPIO_PIN", "4"))         # BCM pin
INTERVAL_SEC = int(os.getenv("INTERVAL_SEC", "60"))

if not DEVICE_TOKEN:
    raise SystemExit("DEVICE_TOKEN env var is required")

def read_sensor():
    if Adafruit_DHT is None:
        # Fallback: random-ish demo values (so you can test without hardware)
        import random
        return (20.0 + random.random() * 5.0, 40.0 + random.random() * 20.0)

    sensor_map = {
        "DHT11": Adafruit_DHT.DHT11,
        "DHT22": Adafruit_DHT.DHT22,
    }
    sensor = sensor_map.get(SENSOR)
    if sensor is None:
        raise ValueError("SENSOR must be DHT11 or DHT22")

    humidity, temperature = Adafruit_DHT.read_retry(sensor, GPIO_PIN)
    if humidity is None or temperature is None:
        raise RuntimeError("Failed to read from DHT sensor")
    return (float(temperature), float(humidity))

def send_reading(temperature, humidity):
    payload = {"temperature": temperature, "humidity": humidity}
    headers = {"X-Device-Token": DEVICE_TOKEN, "Content-Type": "application/json"}
    r = requests.post(API_URL, data=json.dumps(payload), headers=headers, timeout=10)
    r.raise_for_status()
    return r.json()

def main():
    print(f"[pi-client] Sending to {API_URL} every {INTERVAL_SEC}s as {SENSOR} on GPIO {GPIO_PIN}")
    while True:
        try:
            t, h = read_sensor()
            resp = send_reading(t, h)
            print(f"OK t={t:.2f}C h={h:.2f}% -> {resp}")
        except Exception as e:
            print(f"ERROR: {e}")
        time.sleep(INTERVAL_SEC)

if __name__ == "__main__":
    main()
