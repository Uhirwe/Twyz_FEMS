/**
 * Starts an Express app with graceful shutdown for `node --watch` restarts
 * and brief retries when the port is still releasing (EADDRINUSE).
 */
const startServer = (app, port, serviceName, onListening) => {
  let server;
  let shuttingDown = false;

  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;

    if (!server) {
      process.exit(0);
      return;
    }

    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));

  const listen = (attempt = 1) => {
    server = app.listen(port);

    server.once('listening', () => {
      if (typeof onListening === 'function') {
        onListening(port, server);
      } else {
        console.log(`${serviceName} running on port ${port}`);
      }
    });

    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE' && attempt < 15) {
        console.warn(
          `${serviceName}: port ${port} busy (attempt ${attempt}/15), retrying in 500ms...`
        );
        server.close();
        setTimeout(() => listen(attempt + 1), 500);
        return;
      }

      console.error(`${serviceName}: failed to bind port ${port}`, err.message);
      process.exit(1);
    });
  };

  listen();
  return server;
};

module.exports = { startServer };
