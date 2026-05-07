const errorHandler = (err, _req, res, _next) => {
  // Basic centralized error formatter for API consumers.
  console.error(err);
  return res.status(500).json({ message: "Internal server error" });
};

module.exports = errorHandler;
