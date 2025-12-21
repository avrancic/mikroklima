const express = require("express");
const path = require("path");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const connectDb = require("./config/db");
const measurementsRoutes = require("./routes/measurements");

const app = express();

// Connect to MongoDB
connectDb();

// Middleware
app.use(express.json());
app.use(cors());

app.use("/api/measurements", measurementsRoutes);

// Serve built frontend (copy frontend/dist to backend/public)
const publicPath = path.join(__dirname, "public");

app.use(express.static(publicPath));

// SPA fallback
app.get("*", (req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
