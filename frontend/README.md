# Frontend - IoT Climate Monitor

Vue 3 single-page application for viewing temperature and humidity data
received from the Raspberry Pi sensor and stored in MongoDB.

## Setup (development)

1. Install dependencies:

   ```bash
   cd frontend
   npm install
   ```

2. Run the dev server:

   ```bash
   npm run dev
   ```

   By default this starts on port 5173 and proxies `/api` to `http://localhost:3000`,
   so make sure the backend is running.

## Build for Raspberry Pi deployment

1. Build the app:

   ```bash
   npm run build
   ```

   This creates a `dist/` folder.

2. Copy the `dist` folder into the backend as `public`:

   ```bash
   rm -rf ../backend/public
   cp -r dist ../backend/public
   ```

3. Start the backend on the Raspberry Pi:

   ```bash
   cd ../backend
   npm start
   ```

   Now the dashboard is available at `http://<PI_IP>:3000/`.
