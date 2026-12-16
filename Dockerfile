FROM node:24-bookworm-slim AS frontend
WORKDIR /app

ENV NPM_CONFIG_REGISTRY=https://registry.npmmirror.com \
    NPM_CONFIG_REPLACE_REGISTRY_HOST=always \
    NPM_CONFIG_FETCH_RETRIES=5 \
    NPM_CONFIG_FETCH_RETRY_MINTIMEOUT=20000 \
    NPM_CONFIG_FETCH_RETRY_MAXTIMEOUT=120000 \
    NPM_CONFIG_FETCH_TIMEOUT=300000 \
    NPM_CONFIG_MAXSOCKETS=8

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY tsconfig.json vite.config.ts ./
COPY resources ./resources
COPY public ./public
RUN npm run build

FROM golang:1.27-bookworm AS backend
WORKDIR /src

ENV GOPROXY=https://goproxy.cn,direct \
    GOTOOLCHAIN=local

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -buildvcs=false -trimpath -ldflags="-s -w" -o /out/hub .

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates tzdata \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --home-dir /app --shell /usr/sbin/nologin hub \
    && mkdir -p /app/public /app/storage/app/private /app/storage/app/public \
        /app/storage/framework/cache /app/storage/framework/sessions \
        /app/storage/framework/views /app/storage/logs \
    && chown -R hub:hub /app/storage

WORKDIR /app

COPY --from=backend /out/hub /app/hub
COPY --from=frontend --chown=hub:hub /app/public/build /app/public/build
COPY --chown=hub:hub public/favicon.svg /app/public/favicon.svg
COPY --chown=hub:hub scripts/docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/hub /app/docker-entrypoint.sh

ENV APP_BASE_PATH=/app \
    TZ=Asia/Shanghai \
    SERVER_HOST=0.0.0.0 \
    SERVER_PORT=8000

USER hub
EXPOSE 8000
STOPSIGNAL SIGTERM

ENTRYPOINT ["/app/docker-entrypoint.sh"]
