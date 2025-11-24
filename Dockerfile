FROM node:18

# Install dependencies untuk GDAL dan ogr2ogr
RUN apt-get update && \
    apt-get install -y gdal-bin python3-gdal && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /home/node/

COPY ./api/node/server.js ./
COPY ./api/node/package.json ./
COPY ./api/node/app/ ./app/

RUN npm install
RUN npm install pm2 -g

EXPOSE 8080

CMD ["pm2-runtime", "server.js"]
