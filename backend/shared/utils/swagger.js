const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const mountSwaggerUi = (app, specs, routePrefix = '/api-docs') => {
  app.use(routePrefix, swaggerUi.serve, swaggerUi.setup(specs, { explorer: true }));
  app.get(`${routePrefix}.json`, (_req, res) => res.json(specs));
};

/** Consolidated OpenAPI spec served from docs/openapi/fems-api.yaml at the API gateway. */
const createConsolidatedSwagger = (app, { yamlPath, routePrefix = '/api-docs' }) => {
  const resolved = path.resolve(yamlPath);
  const specs = swaggerJsdoc({
    definition: { openapi: '3.0.0' },
    apis: [resolved],
  });
  mountSwaggerUi(app, specs, routePrefix);
  return specs;
};

const createSwagger = (app, { title, version, port, routesPath, apis = [] }) => {
  const options = {
    definition: {
      openapi: '3.0.0',
      info: {
        title,
        version,
        description: `${title} API Documentation`,
      },
      servers: [{ url: `http://localhost:${port}`, description: 'Development server' }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
      security: [{ bearerAuth: [] }],
    },
    apis: apis.length ? apis : [`${routesPath}/**/*.js`, `${routesPath}/*.js`],
  };

  const specs = swaggerJsdoc(options);
  mountSwaggerUi(app, specs, '/api-docs');
};

module.exports = { createSwagger, createConsolidatedSwagger, mountSwaggerUi };
