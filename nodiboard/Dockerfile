FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run migrate || true
EXPOSE 3000
CMD ["node", "index.js"]
