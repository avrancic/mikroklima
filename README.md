# IoT nadzorna ploča (Raspberry Pi + Node.js + MongoDB + Vue 3)

Ovaj projekt sadrži:
- **backend/**: Node.js + Express REST API, MongoDB (Mongoose), autentifikacija samo lozinkom (bez korisničkih imena), tokeni uređaja, ingest endpoint i analitika
- **frontend/**: Vue 3 SPA + Bootstrap 5, javna nadzorna ploča + administracija
- **pi-client/**: Python primjer za Raspberry Pi + DHT11/DHT22
- **docker-compose.yml**: lokalni MongoDB za razvoj (opcionalno)

> **Produkcija (Render):** backend poslužuje i frontend (statički build), tako da imate *jedan* web servis.

---

## 0) Preduvjeti
- Node.js **20+**
- Docker (preporučeno) ili lokalni MongoDB 6+
- Python 3 na Raspberry Pi-u (za klijentsku skriptu)

---

## 1) Lokalno pokretanje baze (Docker)
U root direktoriju:
```bash
docker compose up -d mongo
```

Mongo je dostupan na:
`mongodb://localhost:27017/iot_dashboard`

---

## 2) Backend (lokalno)
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Backend radi na: `http://localhost:4000`

---

## 3) Frontend (lokalno)
Frontend u razvoju koristi **Vite proxy** prema backendu, pa nema CORS problema.

```bash
cd ../frontend
npm install
npm run dev
```

Frontend radi na: `http://localhost:5173`

> API pozivi idu na `/api/...` (u dev modu ih Vite prosljeđuje na `http://localhost:4000`).

---

## 4) Kreiranje uređaja i tokena
1. Otvorite `http://localhost:5173/login`
2. Prijavite se admin lozinkom
3. **Administracija → Uređaji → Dodaj uređaj**
4. Kopirajte token (prikazuje se samo jednom)

---

## 5) Raspberry Pi klijent (slanje mjerenja)
Na Raspberry Pi-u:

```bash
cd pi-client
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Pokretanje (zamijenite IP/URL poslužitelja i token):
```bash
export API_URL="http://<VAŠ_SERVER>:4000/api/ingest"
export DEVICE_TOKEN="<TOKEN>"
export SENSOR="DHT22"      # ili DHT11
export GPIO_PIN="4"        # BCM pin
export INTERVAL_SEC="60"
python send_dht.py
```

---

## 6) Build i posluživanje frontenda iz backenda
Backend automatski poslužuje frontend ako postoji `backend/public/index.html`.

Za ručni build lokalno:
```bash
cd frontend
npm run build
cd ..
rm -rf backend/public
cp -r frontend/dist backend/public
```

Zatim pokrenite backend (bez Vite-a):
```bash
cd backend
npm start
```

Otvorite: `http://localhost:4000`

---

# Deploy na Render (jedan servis)

## A) MongoDB (preporuka: MongoDB Atlas)
1. Kreirajte besplatni cluster u MongoDB Atlasu
2. Uzmite connection string (URI)
3. Dodajte ga u Render kao env var `MONGODB_URI`

## B) Render postavke
U Renderu napravite **Web Service** (Node):

**Build Command:**
```bash
cd frontend && npm ci && npm run build
cd ..
rm -rf backend/public && cp -r frontend/dist backend/public
cd backend && npm ci
```

**Start Command:**
```bash
node backend/src/server.js
```

**Env varijable (Render → Environment):**
- `MONGODB_URI` = (Atlas URI)
- `JWT_SECRET` = dugački nasumični string
- `INITIAL_ADMIN_PASSWORD` = početna admin lozinka (koristi se samo na prvom pokretanju)

> Nakon prve inicijalizacije lozinku mijenjate u aplikaciji kroz **Administracija → Postavke**.

---

## API rute (sažetak)
- Public:
  - `GET /api/public/devices`
  - `GET /api/public/latest?deviceId=...`
  - `GET /api/public/readings?deviceId=...&from=...&to=...&bucket=raw|hour|day`
  - `GET /api/public/summary?deviceId=...&from=...&to=...`

- Admin:
  - `POST /api/auth/login`
  - `PUT /api/auth/password`
  - `POST /api/admin/devices`
  - `POST /api/admin/devices/:id/rotate-token`
  - `DELETE /api/admin/devices/:id`

- Ingest (Raspberry Pi):
  - `POST /api/ingest` + header `X-Device-Token: <token>`
