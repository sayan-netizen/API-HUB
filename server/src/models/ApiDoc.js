import mongoose from "mongoose";

const docParamSchema = new mongoose.Schema(
  {
    key: { type: String, trim: true, default: "" },
    value: { type: String, default: "" },
    description: { type: String, default: "" },
    required: { type: Boolean, default: false },
  },
  { _id: false }
);

const docStatusSchema = new mongoose.Schema(
  {
    code: { type: Number, default: 200 },
    description: { type: String, default: "" },
  },
  { _id: false }
);

const docEndpointSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    group: { type: String, trim: true, default: "General" },
    name: { type: String, trim: true, default: "Untitled Endpoint" },
    method: {
      type: String,
      uppercase: true,
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      default: "GET",
    },
    url: { type: String, trim: true, default: "" },
    description: { type: String, default: "" },
    params: { type: [docParamSchema], default: [] },
    headers: { type: [docParamSchema], default: [] },
    authType: {
      type: String,
      enum: ["none", "bearer", "basic", "apikey"],
      default: "none",
    },
    requestBodyExample: { type: String, default: "" },
    responseExample: { type: String, default: "" },
    statusCodes: {
      type: [docStatusSchema],
      default: [{ code: 200, description: "Successful response" }],
    },
  },
  { _id: false }
);

const apiDocSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Documentation title is required."],
      trim: true,
      maxlength: [120, "Title cannot exceed 120 characters."],
    },
    version: {
      type: String,
      trim: true,
      default: "1.0.0",
      maxlength: [32, "Version cannot exceed 32 characters."],
    },
    description: {
      type: String,
      default: "",
      maxlength: [10000, "Description is too long."],
    },
    baseUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: [512, "Base URL is too long."],
    },
    authInstructions: {
      type: String,
      default: "",
      maxlength: [4000, "Auth instructions are too long."],
    },
    sourceType: {
      type: String,
      enum: ["collection", "request", "custom"],
      default: "custom",
    },
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Collection",
      default: null,
    },
    endpoints: {
      type: [docEndpointSchema],
      default: [],
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    shareToken: {
      type: String,
      index: {
        unique: true,
        partialFilterExpression: { shareToken: { $type: "string" } },
      },
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

apiDocSchema.index({ userId: 1, updatedAt: -1 });

const ApiDoc = mongoose.model("ApiDoc", apiDocSchema);
export default ApiDoc;
