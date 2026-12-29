import mongoose from "mongoose";

const collectionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Collection name is required."],
      trim: true,
      maxlength: [80, "Collection name cannot exceed 80 characters."],
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [400, "Description cannot exceed 400 characters."],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Collection owner (userId) is required."],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

collectionSchema.index({ userId: 1, updatedAt: -1 });

const Collection = mongoose.model("Collection", collectionSchema);
export default Collection;
