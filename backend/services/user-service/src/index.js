require('dotenv').config({ path: require('path').resolve(__dirname, '../../../../.env') });
const path = require('path');
const { createApp, createSwagger, errorHandler, startServer } = require('@fems/shared');
const routes = require('./routes');

const PORT = process.env.USER_SERVICE_PORT || 3002;
const app = createApp('user-service');

createSwagger(app, {
  title: 'FEMS User Management Service',
  version: '1.0.0',
  port: PORT,
  routesPath: path.join(__dirname),
  apis: [path.join(__dirname, 'routes.js'), path.join(__dirname, 'swagger-docs.js')],
});

app.use('/users', routes);
app.use(errorHandler);

startServer(app, PORT, 'User Service');
