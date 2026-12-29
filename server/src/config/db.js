import mongoose from "mongoose";

/**
 * Connects Mongoose to MongoDB Atlas using process.env.MONGODB_URI.
 * Fails gracefully with a clear log message if MONGODB_URI is not yet configured.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri || !uri.trim()) {
    console.warn(
      "[db] MONGODB_URI is not set in server/.env. Database features will remain unavailable until configured."
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (err) {
    console.error(`[db] MongoDB connection failed: ${err.message}`);
    return false;
  }
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
