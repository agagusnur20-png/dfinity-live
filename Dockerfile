FROM node:22-alpine

WORKDIR /app

# Install root server dependencies
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# Install and build React frontend
COPY client/package.json client/package-lock.json* ./client/
RUN npm --prefix client ci
COPY client ./client
RUN npm --prefix client run build

# Copy backend server
COPY server ./server

ENV NODE_ENV=production
ENV PORT=3001
ENV DISABLE_AUTO_TUNNEL=1

EXPOSE 3001

CMD ["node", "server/index.js"]
