# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# One origin serves both applications and proxies the API, so the session
# cookie is always first-party.
FROM nginx:1.27-alpine
COPY infrastructure/docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/client/dist/client /usr/share/nginx/html
COPY --from=build /app/apps/studio/dist/studio /usr/share/nginx/html/studio
EXPOSE 80
