# IoT Dashboard (Raspberry Pi + Node.js + MongoDB + Vue 3)

Ovaj projekt prikuplja podatke sa Raspberry Pi uređaja (npr. temperatura i vlaga preko DHT11/DHT22), sprema ih u MongoDB i prikazuje na web sučelju (Vue 3 + Bootstrap 5).  
Backend (Node/Express) **također poslužuje frontend** (Vue build), što je idealno za hosting kao **jedan servis** (npr. Render).

## Funkcionalnosti

### Javni dio (bez prijave)
- Javni dashboard s podacima uređaja
- Odabir uređaja
- Filteri perioda: **24h / 7 dana / 30 dana**
- “Bucket” prikaz: **sirovo / satni prosjek / dnevni prosjek**
- Kartice: zadnja vrijednost + prosjeci u periodu
- Više grafova (temperatura, vlaga) + tablica zadnjih mjerenja

### Admin dio (prijava samo lozinkom, bez korisničkih imena)
- Prijava jednom lozinkom (bcrypt hash)
- Promjena lozinke u aplikaciji (sesije se poništavaju)
- Upravljanje uređajima:
  - Dodavanje uređaja
  - Generiranje i prikaz **tokena uređaja** (prikazuje se samo jednom)
  - Rotacija tokena
  - Brisanje uređaja

### Raspberry Pi klijent
- Python skripta koja očitava DHT senzor i šalje podatke na API (`X-Device-Token`)
- Jednostavno podešavanje kroz varijable okruženja

---

## Struktura repozitorija

```
/
  backend/
    src/
    public/          # ovdje se kopira Vue build (frontend/dist) za produkciju
  frontend/
  pi-client/
  docker-compose.yml
```

---

## Preduvjeti
- Node.js 20+
- MongoDB 6+ (lokalno ili Atlas)
- Docker (opcionalno, preporučeno za lokalni Mongo)
- Raspberry Pi s Python 3 (za slanje mjerenja)

---

## Lokalno pokretanje (development)

### 1) MongoDB (Docker)
U rootu projekta:
```bash
docker compose up -d mongo
```

### 2) Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Backend: `http://localhost:4000`

### 3) Frontend
```bash
cd ../frontend
cp .env.example .env
npm install
npm run dev
```
Frontend: `http://localhost:5173`

> U dev modu Vite proxy preusmjerava `/api` na backend, pa nema CORS problema.

---

## Produkcija (backend poslužuje frontend)

### 1) Build frontend i kopiraj u backend
```bash
cd frontend
npm run build
cd ..
rm -rf backend/public
cp -r frontend/dist backend/public
```

### 2) Pokreni backend
```bash
cd backend
npm start
```
Aplikacija: `http://localhost:4000`

---

## Render deploy (jedan servis)

### Build Command (primjer)
```bash
cd frontend && npm ci && npm run build
cd ..
rm -rf backend/public && cp -r frontend/dist backend/public
cd backend && npm ci
```

### Start Command
```bash
node backend/src/server.js
```

### Environment varijable (Render → Environment)
- `MONGODB_URI` – npr. MongoDB Atlas connection string
- `JWT_SECRET` – dugačak slučajan string
- `INITIAL_ADMIN_PASSWORD` – početna admin lozinka (kasnije se mijenja u aplikaciji)

---

## Konfiguracija backend `.env` (lokalno)

Primjer (`backend/.env`):
```env
PORT=4000
MONGODB_URI=mongodb://localhost:27017/iot_dashboard
JWT_SECRET=promijeni-ovo-u-dugi-random-string
INITIAL_ADMIN_PASSWORD=postavi-prvu-lozinku
```

---

## API rute (sažetak)

### Javno
- `GET /api/public/devices`
- `GET /api/public/latest?deviceId=...`
- `GET /api/public/readings?deviceId=...&from=...&to=...&bucket=raw|hour|day`
- `GET /api/public/summary?deviceId=...&from=...&to=...`

### Admin
- `POST /api/auth/login`
- `PUT /api/auth/password`
- `POST /api/admin/devices`
- `POST /api/admin/devices/:id/rotate-token`
- `DELETE /api/admin/devices/:id`

### Ingest (Raspberry Pi)
- `POST /api/ingest`  
  Header: `X-Device-Token: <token>`

---

## Raspberry Pi: slanje podataka

### 1) Instalacija klijenta
```bash
cd pi-client
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
deactivate
```

### 2) Pokretanje (ručno)
```bash
export API_URL="https://TVOJA-APP.onrender.com/api/ingest"
export DEVICE_TOKEN="OVDJE_TVOJ_TOKEN"
export SENSOR="DHT22"        # ili DHT11
export GPIO_PIN="4"          # BCM pin
export INTERVAL_SEC="60"
source .venv/bin/activate
python send_dht.py
```

---

## Raspberry Pi: systemd servis (automatsko pokretanje)

Cilj: skripta se automatski pokrene nakon boota i restart-a ako padne.

### 1) Napravi env datoteku za servis
```bash
sudo nano /etc/default/iot-senzor
```

Primjer:
```bash
API_URL="https://TVOJA-APP.onrender.com/api/ingest"
DEVICE_TOKEN="OVDJE_TVOJ_TOKEN"
SENSOR="DHT22"
GPIO_PIN="4"
INTERVAL_SEC="60"
```

Zaključaj prava:
```bash
sudo chmod 600 /etc/default/iot-senzor
sudo chown root:root /etc/default/iot-senzor
```

### 2) Kreiraj systemd unit
```bash
sudo nano /etc/systemd/system/iot-senzor.service
```

Sadržaj:
```ini
[Unit]
Description=IoT senzor (DHT) -> API uploader
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/pi-client
EnvironmentFile=/etc/default/iot-senzor

ExecStart=/home/pi/pi-client/.venv/bin/python /home/pi/pi-client/send_dht.py

Restart=always
RestartSec=5

StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

### 3) Uključi i pokreni servis
```bash
sudo systemctl daemon-reload
sudo systemctl enable iot-senzor
sudo systemctl start iot-senzor
```

Provjera statusa:
```bash
systemctl status iot-senzor --no-pager
```

Praćenje logova:
```bash
journalctl -u iot-senzor -f
```

### 4) Upravljanje servisom
Restart:
```bash
sudo systemctl restart iot-senzor
```
Stop:
```bash
sudo systemctl stop iot-senzor
```
Disable (ne pali se na boot):
```bash
sudo systemctl disable iot-senzor
```

---

## Sigurnosne napomene
- Token uređaja se prikazuje samo jednom. Ako ga izgubiš, napravi **rotaciju tokena** u admin sučelju.
- Ne stavljaj `.env` i tokene u Git (koristi `.gitignore`).
- Za produkciju koristi HTTPS (Render to već rješava).

---

## .gitignore
Preporučeni `.gitignore` je uključen u razgovoru (ili ga dodaj u root projekta). Najvažnije: ignoriraj `.env`, `node_modules`, i `backend/public` ako Render radi build.

---

## Ideje za nadogradnju
- Izvoz CSV/PDF izvještaja
- Custom date-range (od–do)
- Alarmni pragovi i notifikacije (email/Telegram)
- Live osvježavanje (SSE/WebSocket)
- Retention/archiving (raw 90 dana, prosjeci dulje)
