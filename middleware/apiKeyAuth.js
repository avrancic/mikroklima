// Simple API key middleware for sensor authentication
module.exports = function (req, res, next) {
  const headerKey = req.headers["x-api-key"];
  const bodyKey = req.body && req.body.apiKey;
  const apiKey = headerKey || bodyKey;

  if (!apiKey || apiKey !== process.env.SENSOR_API_KEY) {
    return res.status(401).json({ message: "Invalid API key" });
  }

  next();
};
