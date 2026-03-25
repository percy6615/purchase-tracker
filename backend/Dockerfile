# backend/Dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY . .

EXPOSE 4000

# Migration + seed + start
CMD ["sh", "-c", "npx prisma migrate deploy && node src/prisma/seed.js && node src/index.js"]
