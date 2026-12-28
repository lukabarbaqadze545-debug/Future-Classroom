FROM node:24-bookworm AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 ACADEMY_WARMUP=true \
    DATABASE_PATH=/var/lib/classroom/school.db UPLOAD_DIR=/var/lib/classroom/uploads \
    DEFAULT_LANGUAGE=ka COOKIE_SECURE=true
COPY --from=build /app /app
RUN mkdir -p /var/lib/classroom /app/.next/cache && chown -R node:node /var/lib/classroom /app/.next/cache
USER node
VOLUME /var/lib/classroom
EXPOSE 3000
CMD ["npm","start"]
