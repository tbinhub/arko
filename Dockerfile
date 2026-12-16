FROM node:26-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Install dependencies first so they stay cached
COPY package.json package-lock.json ./
RUN npm ci

# The app checks this address while building
ARG APP_URL=http://localhost:3000
ENV APP_URL=$APP_URL
COPY . .
RUN npm run build

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production \
    APP_URL=http://localhost:3000 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Copy only the standalone server and its assets
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
    CMD wget -qO /dev/null http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]
