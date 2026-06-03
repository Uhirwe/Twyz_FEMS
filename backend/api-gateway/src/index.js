require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');
const { createGatewayApp, createConsolidatedSwagger, errorHandler, startServer } = require('@fems/shared');

const PORT = process.env.API_GATEWAY_PORT || 3000;

const services = {
  '/api/auth': {
    target: `http://localhost:${process.env.AUTH_SERVICE_PORT || 3001}`,
    servicePath: '/auth',
  },
  '/api/users': {
    target: `http://localhost:${process.env.USER_SERVICE_PORT || 3002}`,
    servicePath: '/users',
  },
  '/api/extinguishers': {
    target: `http://localhost:${process.env.EXTINGUISHER_SERVICE_PORT || 3003}`,
    servicePath: '/extinguishers',
  },
  '/api/inspections': {
    target: `http://localhost:${process.env.INSPECTION_SERVICE_PORT || 3004}`,
    servicePath: '/inspections',
  },
  '/api/maintenance': {
    target: `http://localhost:${process.env.MAINTENANCE_SERVICE_PORT || 3005}`,
    servicePath: '/maintenance',
  },
  '/api/notifications': {
    target: `http://localhost:${process.env.NOTIFICATION_SERVICE_PORT || 3006}`,
    servicePath: '/notifications',
  },
  '/api/reports': {
    target: `http://localhost:${process.env.REPORTING_SERVICE_PORT || 3007}`,
    servicePath: '/reports',
  },
};

const app = createGatewayApp('api-gateway');

createConsolidatedSwagger(app, {
  yamlPath: path.join(__dirname, '../../../docs/openapi/fems-api.yaml'),
  routePrefix: '/api-docs',
});

app.get('/api', (_req, res) => {
  res.json({
    name: 'Fire Extinguisher Management System API Gateway',
    version: '1.0.0',
    documentation: `http://localhost:${PORT}/api-docs`,
    openApiJson: `http://localhost:${PORT}/api-docs.json`,
    services: Object.entries(services).map(([route, config]) => ({
      path: route,
      target: config.target,
      perServiceDocs: `${config.target}/api-docs`,
    })),
  });
});

for (const [path, config] of Object.entries(services)) {
  app.use(
    path,
    createProxyMiddleware({
      target: config.target,
      changeOrigin: true,
      pathRewrite: (path) => `${config.servicePath}${path}`,
      on: {
        error: (err, _req, res) => {
          console.error(`Proxy error for ${path}:`, err.message);
          if (!res.headersSent) {
            res.status(503).json({ success: false, message: 'Service temporarily unavailable.' });
          }
        },
      },
    })
  );
}

app.use(errorHandler);

startServer(app, PORT, 'API Gateway', () => {
  console.log(`API Gateway running on http://localhost:${PORT}`);
  console.log(`Consolidated Swagger UI: http://localhost:${PORT}/api-docs`);
  console.log('Proxying to microservices:');
  for (const [path, config] of Object.entries(services)) {
    console.log(`  ${path} -> ${config.target}`);
  }
});
