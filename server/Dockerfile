FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY src ./src
RUN mkdir -p /data && chown -R node:node /app /data

USER node
EXPOSE 8080
VOLUME ["/data"]
CMD ["npm", "start"]
