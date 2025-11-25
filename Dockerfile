FROM node:20-slim

WORKDIR /opt/tgbot/

COPY package*.json ./

RUN npm install --production

COPY . .

CMD ["node", "./src/bot.js"]