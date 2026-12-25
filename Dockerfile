ARG NODE_IMAGE=node:24-alpine
FROM ${NODE_IMAGE}

WORKDIR /app
COPY package.json ./
COPY src ./src

# Identité de la version, inscrite dans l'image par la CI.
ARG APP_VERSION=dev
ARG APP_COMMIT=inconnu
ENV NODE_ENV=production PORT=3000 APP_VERSION=$APP_VERSION APP_COMMIT=$APP_COMMIT
LABEL org.opencontainers.image.revision=$APP_COMMIT \
      org.opencontainers.image.version=$APP_VERSION

USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "src/server.js"]
