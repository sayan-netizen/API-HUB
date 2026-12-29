import Environment from "../models/Environment.js";
import { AppError } from "../utils/AppError.js";

/**
 * Sanitizes environment variables before persisting to MongoDB.
 * Security rule: secret variable values are NOT stored in plaintext — they are
 * stripped to "" and kept session-only on the client until encrypted vault storage is added.
 */
function sanitizeVariables(variables) {
  if (!Array.isArray(variables)) return [];
  return variables
    .filter((v) => v && typeof v === "object")
    .map((v) => {
      const key = String(v.key || "").trim().slice(0, 128);
      const isSecret = Boolean(v.isSecret);
      return {
        key,
        value: isSecret ? "" : String(v.value ?? "").slice(0, 4096),
        enabled: v.enabled !== undefined ? Boolean(v.enabled) : true,
        isSecret,
      };
    })
    .filter((v) => v.key.length > 0);
}

export async function listEnvironments(req, res, next) {
  try {
    const environments = await Environment.find({ userId: req.user.id })
      .sort({ updatedAt: -1 })
      .lean();

    res.status(200).json({ success: true, data: environments });
  } catch (err) {
    next(err);
  }
}

export async function getEnvironment(req, res, next) {
  try {
    const environment = await Environment.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).lean();

    if (!environment) {
      return next(new AppError("Environment not found.", 404));
    }

    res.status(200).json({ success: true, data: environment });
  } catch (err) {
    next(err);
  }
}

export async function createEnvironment(req, res, next) {
  try {
    const name = String(req.body?.name || "").trim();
    if (!name) {
      return next(new AppError("Environment name is required.", 400));
    }

    const environment = await Environment.create({
      name,
      variables: sanitizeVariables(req.body?.variables),
      userId: req.user.id,
    });

    res.status(201).json({ success: true, data: environment });
  } catch (err) {
    next(err);
  }
}

export async function updateEnvironment(req, res, next) {
  try {
    const updates = {};

    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) {
        return next(new AppError("Environment name cannot be empty.", 400));
      }
      updates.name = name;
    }

    if (req.body?.variables !== undefined) {
      updates.variables = sanitizeVariables(req.body.variables);
    }

    const updated = await Environment.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (!updated) {
      return next(new AppError("Environment not found.", 404));
    }

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function duplicateEnvironment(req, res, next) {
  try {
    const source = await Environment.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).lean();

    if (!source) {
      return next(new AppError("Environment not found.", 404));
    }

    const copy = await Environment.create({
      name: `${source.name} (Copy)`.slice(0, 80),
      variables: sanitizeVariables(source.variables),
      userId: req.user.id,
    });

    res.status(201).json({ success: true, data: copy });
  } catch (err) {
    next(err);
  }
}

export async function deleteEnvironment(req, res, next) {
  try {
    const deleted = await Environment.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!deleted) {
      return next(new AppError("Environment not found.", 404));
    }

    res.status(200).json({ success: true, data: { id: deleted._id } });
  } catch (err) {
    next(err);
  }
}
