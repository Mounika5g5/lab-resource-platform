# Build Stage
FROM node:22-alpine AS builder
WORKDIR /workspace

# Install dependencies first for Docker layer caching
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code and build production bundle
COPY . .
RUN npm run build

# Runtime Stage (Nginx Alpine)
FROM nginx:alpine
WORKDIR /usr/share/nginx/html

# Clean default Nginx html files
RUN rm -rf ./*

# Copy built frontend assets
COPY --from=builder /workspace/dist .

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose HTTP port 80
EXPOSE 80

# Run Nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
