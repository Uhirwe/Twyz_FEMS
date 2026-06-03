const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const applyCommonMiddleware = (app, serviceName) => {
  app.use(helmet());
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`CORS blocked for origin: ${origin}`));
        }
      },
      credentials: true,
    })
  );

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 200,
      message: { success: false, message: 'Too many requests, please try again later.' },
    })
  );

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: serviceName, timestamp: new Date().toISOString() });
  });
};

const createApp = (serviceName) => {
  const app = express();
  applyCommonMiddleware(app, serviceName);
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  return app;
};

/** Gateway must not parse request bodies before proxying to microservices. */
const createGatewayApp = (serviceName) => {
  const app = express();
  applyCommonMiddleware(app, serviceName);
  return app;
};

const errorHandler = (err, _req, res, _next) => {
  console.error(err);
  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
  }
  if (err.code === '23505') {
    return res.status(409).json({ success: false, message: 'Duplicate record found.' });
  }
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
};

module.exports = { createApp, createGatewayApp, errorHandler };
