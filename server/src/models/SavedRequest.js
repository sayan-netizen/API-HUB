import mongoose from "mongoose";

const keyValueSchema = new mongoose.Schema(
  {
    key: { type: String, trim: true, default: "" },
    value: { type: String, default: "" },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

/**
 * Auth metadata only — plaintext tokens, passwords, and API key values
 * are intentionally never stored in SavedRequest documents.
 */
const authMetaSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["none", "bearer", "basic", "apikey"],
      default: "none",
    },
    apiKeyName: { type: String, trim: true, default: "" },
    apiKeyIn: {
      type: String,
      enum: ["header", "query"],
      default: "header",
    },
  },
  { _id: false }
);

const savedRequestSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Request name is required."],
      trim: true,
      maxlength: [120, "Request name cannot exceed 120 characters."],
    },
    method: {
      type: String,
      required: true,
      uppercase: true,
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      default: "GET",
    },
    url: {
      type: String,
      required: [true, "Request URL is required."],
      trim: true,
      maxlength: [2048, "URL cannot exceed 2048 characters."],
    },
    params: {
      type: [keyValueSchema],
      default: [],
    },
    headers: {
      type: [keyValueSchema],
      default: [],
    },
    body: {
      type: String,
      default: "",
      maxlength: [100000, "Request body exceeds allowed size."],
    },
    tests: {
      type: String,
      default: "",
      maxlength: [50000, "Test script exceeds allowed size."],
    },
    auth: {
      type: authMetaSchema,
      default: () => ({ type: "none", apiKeyName: "", apiKeyIn: "header" }),
    },
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Collection",
      default: null,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Request owner (userId) is required."],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

savedRequestSchema.index({ userId: 1, collectionId: 1, updatedAt: -1 });

const SavedRequest = mongoose.model("SavedRequest", savedRequestSchema);
export default SavedRequest;
