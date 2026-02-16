# Build Stage
FROM node:20-slim AS builder

WORKDIR /app

# Install OpenSSL (required for Prisma on some Debian versions)
RUN apt-get update -y && apt-get install -y openssl

COPY package*.json ./
RUN npm ci

COPY . .

# Generate Prisma Client (supports debian targets now)
RUN npx prisma generate

RUN npm run build

# Production Stage
FROM node:20-slim

WORKDIR /app

# Install OpenSSL and wget for Production Runtime (wget is needed for healthcheck)
RUN apt-get update -y && apt-get install -y openssl wget && apt-get clean

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

USER node

EXPOSE 3000

CMD ["node", "dist/src/main"]
