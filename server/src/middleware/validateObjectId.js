import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";

/**
 * Validates that a route parameter is a syntactically valid MongoDB ObjectId.
 */
export function validateObjectId(paramName = "id") {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName} identifier.`, 400));
    }
    return next();
  };
}
