const verifyServiceKey = (req, res, next) => {
  const key = req.headers['x-service-key'];
  if (key && key === process.env.INTERNAL_SERVICE_KEY) {
    return next();
  }
  return res.status(403).json({ error: 'Access denied' });
};

module.exports = { verifyServiceKey };
