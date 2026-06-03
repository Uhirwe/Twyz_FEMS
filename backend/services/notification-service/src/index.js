require('dotenv').config({ path: require('path').resolve(__dirname, '../../../../.env') });
const path = require('path');
const { createApp, createSwagger, errorHandler, startServer } = require('@fems/shared');
const routes = require('./routes');

const PORT = process.env.NOTIFICATION_SERVICE_PORT || 3006;
const app = createApp('notification-service');

createSwagger(app, {
  title: 'FEMS Notification Service',
  version: '1.0.0',
  port: PORT,
  apis: [path.join(__dirname, 'routes.js'), path.join(__dirname, 'swagger-docs.js')],
});

app.use('/notifications', routes);
app.use(errorHandler);

startServer(app, PORT, 'Notification Service');
