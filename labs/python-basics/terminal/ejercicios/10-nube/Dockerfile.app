FROM node:latest
WORKDIR /app
COPY . .
ENV DB_PASSWORD=Comercial2026!
ENV NODE_ENV=production
RUN npm install
EXPOSE 3000 22
CMD ["node", "servidor.js"]
