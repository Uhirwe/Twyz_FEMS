require('dotenv').config({ path: require('path').resolve(__dirname, '../../../../.env') });
const path = require('path');
const { createApp, createSwagger, errorHandler, startServer } = require('@fems/shared');
const routes = require('./routes');

const PORT = process.env.AUTH_SERVICE_PORT || 3001;
const app = createApp('auth-service');

createSwagger(app, {
  title: 'FEMS Authentication Service',
  version: '1.0.0',
  port: PORT,
  routesPath: path.join(__dirname),
  apis: [path.join(__dirname, 'routes.js'), path.join(__dirname, 'swagger-docs.js')],
});

app.use('/auth', routes);
app.use(errorHandler);

startServer(app, PORT, 'Auth Service', () => {
  console.log(`Auth Service running on port ${PORT}`);
  console.log(`Swagger UI: http://localhost:${PORT}/api-docs`);
});
