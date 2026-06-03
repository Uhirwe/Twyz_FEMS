require('dotenv').config({ path: require('path').resolve(__dirname, '../../../../.env') });
const path = require('path');
const { createApp, createSwagger, errorHandler, startServer } = require('@fems/shared');
const routes = require('./routes');

const PORT = process.env.REPORTING_SERVICE_PORT || 3007;
const app = createApp('reporting-service');

createSwagger(app, {
  title: 'FEMS Reporting Service',
  version: '1.0.0',
  port: PORT,
  apis: [path.join(__dirname, 'routes.js'), path.join(__dirname, 'swagger-docs.js')],
});

app.use('/reports', routes);
app.use(errorHandler);

startServer(app, PORT, 'Reporting Service');
