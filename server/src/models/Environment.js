import mongoose from "mongoose";

const envVariableSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, "Variable key is required."],
      trim: true,
      maxlength: [128, "Variable key cannot exceed 128 characters."],
    },
    value: {
      type: String,
      default: "",
      maxlength: [4096, "Variable value cannot exceed 4096 characters."],
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    isSecret: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const environmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Environment name is required."],
      trim: true,
      maxlength: [80, "Environment name cannot exceed 80 characters."],
    },
    variables: {
      type: [envVariableSchema],
      default: [],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Environment owner (userId) is required."],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

environmentSchema.index({ userId: 1, updatedAt: -1 });

const Environment = mongoose.model("Environment", environmentSchema);
export default Environment;
