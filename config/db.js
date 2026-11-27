import mongoose from "mongoose";

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectDB = async () => {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      // Force the database name so a URI without "/ecohand" cannot silently
      // fall back to MongoDB's default `test` database on any deployment.
      const conn = await mongoose.connect(process.env.MONGO_URI, {
        dbName: process.env.MONGO_DB_NAME || "ecohand",
        serverSelectionTimeoutMS: 10000,
      });
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      return;
    } catch (error) {
      console.error(
        `❌ MongoDB connection attempt ${attempt}/${MAX_ATTEMPTS} failed: ${error.message}`
      );
      if (attempt < MAX_ATTEMPTS) await wait(RETRY_DELAY_MS);
    }
  }

  console.error(
    "❌ Could not connect to MongoDB. Check MONGO_URI and Atlas Network Access (0.0.0.0/0)."
  );
  // Do not kill the process here: keep the health endpoint alive so the host
  // platform does not mark the deployment as crashed. Requests will recover
  // automatically once the database becomes reachable again.
};

export default connectDB;
