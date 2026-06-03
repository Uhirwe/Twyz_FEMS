require('dotenv').config({ path: require('path').resolve(__dirname, '../../../../.env') });
const path = require('path');
const { createApp, createSwagger, errorHandler, startServer } = require('@fems/shared');
const routes = require('./routes');

const PORT = process.env.EXTINGUISHER_SERVICE_PORT || 3003;
const app = createApp('extinguisher-service');

createSwagger(app, {
  title: 'FEMS Fire Extinguisher Service',
  version: '1.0.0',
  port: PORT,
  apis: [path.join(__dirname, 'routes.js'), path.join(__dirname, 'swagger-docs.js')],
});

app.use('/extinguishers', routes);
app.use(errorHandler);

startServer(app, PORT, 'Extinguisher Service');
