/** Jest global teardown: stops the embedded PostgreSQL server, if one was started. */
module.exports = async function globalTeardown() {
  const server = globalThis.__EMBEDDED_PG__;
  if (server) {
    await server.stop();
  }
};
