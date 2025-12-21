#!/usr/bin/env python3
import time
import requests
import Adafruit_DHT

# Konfiguracija senzora
SENSOR = Adafruit_DHT.DHT22
PIN = 4  # GPIO pin na koji je spojen DHT22

# Backend endpoint (isti Pi)
BACKEND_URL = "https://mikroklima.onrender.com/api/measurements"
INTERVAL_SECONDS = 60  # slanje svakih 60 sekundi

def read_sensor():
    """
    Čita temperaturu (°C) i vlagu (%) sa DHT22 senzora.
    """
    humidity, temperature = Adafruit_DHT.read_retry(SENSOR, PIN)

    if humidity is None or temperature is None:
        raise RuntimeError("Neuspješno čitanje senzora (None vrijednost).")

    return round(temperature, 1), round(humidity, 1)

def send_measurement():
    try:
        temperature, humidity = read_sensor()
    except Exception as e:
        print(f"[ERROR] Problem sa senzorom: {e}")
        return

    payload = {
        "temperature": temperature,
        "humidity": humidity
    }

    try:
        resp = requests.post(BACKEND_URL, json=payload, timeout=5)
        if resp.status_code in (200, 201):
            print(f"[OK] Poslano: {temperature}°C, {humidity}% -> {resp.status_code}")
        else:
            print(f"[WARN] Backend vratio {resp.status_code}: {resp.text}")
    except Exception as e:
        print(f"[ERROR] Neuspješno slanje na backend: {e}")

def main():
    print("Pokrećem sender.py, slanje na:", BACKEND_URL)
    while True:
        send_measurement()
        time.sleep(INTERVAL_SECONDS)

if __name__ == "__main__":
    main()