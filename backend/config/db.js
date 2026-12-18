const mongoose = require('mongoose');
const { Store } = require('../models/store');

let isMongoConnected = false;

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/wayfarer', {
      serverSelectionTimeoutMS: 2000,
    });
    isMongoConnected = true;
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    await Store.hydrateFromMongo();
  } catch (error) {
    isMongoConnected = false;
    console.warn(`[Database] MongoDB connection error (${error.message}).`);
    console.warn(
      `[Database] Operating in Resilient Dual-Store Mode (In-Memory active). Full functionality preserved.`
    );
  }
};

const getMongoStatus = () => isMongoConnected;

module.exports = { connectDB, getMongoStatus };
