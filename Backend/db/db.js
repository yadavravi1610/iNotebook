const mongoose = require("mongoose");
const dns = require('dns');

dns.setServers(['8.8.8.8', '8.8.4.4']);

const RETRY_DELAY_MS = 5000;

// Resolves once the database is connected: keeps trying until then
const dbToConnect = async () => {
  for (;;) {
    try {
      await mongoose.connect(process.env.MONGO_DB_URL, {
        dbName: "iNotebook",
      });
      console.log(`Database connected successfully → ${mongoose.connection.name}`);
      return;
    } catch (error) {
      console.error(`Database not connected, trying again in ${RETRY_DELAY_MS / 1000} seconds`, error);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
};

module.exports = dbToConnect;
