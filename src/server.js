'use strict';

const { createApp } = require('./app');

const port = Number(process.env.PORT) || 3000;
const server = createApp({
  tag: process.env.APP_VERSION || 'dev',
  commit: process.env.APP_COMMIT || 'inconnu',
});

server.listen(port, () => console.log(`Serveur démarré sur le port ${port}`));

// Arrêt propre lors d'un "docker stop".
process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
  server.closeAllConnections();
});
