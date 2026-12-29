import mongoose from "mongoose";

/**
 * Request execution log containing metadata only.
 * Never stores headers, auth tokens, API keys, passwords, request bodies, or response bodies.
 */
const requestHistorySchema = new mongoose.Schema(
  {
    method: {
      type: String,
      required: true,
      uppercase: true,
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    },
    url: {
      type: String,
      required: [true, "URL is required."],
      trim: true,
      maxlength: [2048, "URL cannot exceed 2048 characters."],
    },
    statusCode: {
      type: Number,
      required: [true, "statusCode is required."],
      min: 100,
      max: 599,
    },
    responseTime: {
      type: Number,
      required: [true, "responseTime is required."],
      min: 0,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "History owner (userId) is required."],
      index: true,
    },
  },
  {
    versionKey: false,
  }
);

requestHistorySchema.index({ userId: 1, timestamp: -1 });

const RequestHistory = mongoose.model("RequestHistory", requestHistorySchema);
export default RequestHistory;
