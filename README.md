# Backend - IoT Climate Monitor

Node.js + Express + MongoDB backend for the Raspberry Pi climate monitor project.

## Setup

1. Install dependencies:

   ```bash
   cd backend
   npm install
   ```

2. Create `.env` file:

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and set:

   - `MONGODB_URI` (optional, defaults to local MongoDB)
   - `PORT` (optional)
   - `SENSOR_API_KEY` (must match the key in your Raspberry Pi sensor script)

3. Make sure MongoDB is running on the Raspberry Pi.

4. Start the backend:

   ```bash
   npm start
   ```

## Serving the frontend

After you build the frontend (`npm run build` in the `frontend/` folder), copy the `dist` folder into `backend/public`:

```bash
cd frontend
npm run build
rm -rf ../backend/public
cp -r dist ../backend/public
```

Then the backend will serve the SPA at `http://<PI_IP>:3000/` (or whatever port you configured).
