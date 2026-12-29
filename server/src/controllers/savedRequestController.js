import mongoose from "mongoose";
import Collection from "../models/Collection.js";
import SavedRequest from "../models/SavedRequest.js";
import { AppError } from "../utils/AppError.js";
import {
  escapeRegex,
  sanitizeAuthConfig,
  sanitizeHeaders,
  sanitizeParams,
  sanitizeUrl,
} from "../utils/sanitize.js";

const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

async function verifyCollectionOwnership(collectionId, userId) {
  if (!collectionId) return null;
  if (!mongoose.Types.ObjectId.isValid(collectionId)) {
    throw new AppError("Invalid collectionId identifier.", 400);
  }
  const exists = await Collection.findOne({ _id: collectionId, userId })
    .select("_id")
    .lean();
  if (!exists) {
    throw new AppError("Target collection not found.", 404);
  }
  return collectionId;
}

export async function listSavedRequests(req, res, next) {
  try {
    const filter = { userId: req.user.id };

    if (req.query.collectionId !== undefined) {
      if (req.query.collectionId === "null" || req.query.collectionId === "") {
        filter.collectionId = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(req.query.collectionId)) {
          return next(new AppError("Invalid collectionId query parameter.", 400));
        }
        filter.collectionId = req.query.collectionId;
      }
    }

    if (req.query.method && req.query.method !== "ALL") {
      const m = String(req.query.method).toUpperCase();
      if (!ALLOWED_METHODS.has(m)) {
        return next(new AppError(`Unsupported HTTP method filter: ${m}`, 400));
      }
      filter.method = m;
    }

    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(escapeRegex(String(req.query.search).trim()), "i");
      filter.$or = [{ name: rx }, { url: rx }];
    }

    const sortSpec =
      req.query.sort === "alpha" ? { name: 1, updatedAt: -1 } : { updatedAt: -1 };

    const requests = await SavedRequest.find(filter).sort(sortSpec).lean();

    res.status(200).json({ success: true, data: requests });
  } catch (err) {
    next(err);
  }
}

export async function getSavedRequest(req, res, next) {
  try {
    const requestDoc = await SavedRequest.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).lean();

    if (!requestDoc) {
      return next(new AppError("Saved request not found.", 404));
    }

    res.status(200).json({ success: true, data: requestDoc });
  } catch (err) {
    next(err);
  }
}

export async function createSavedRequest(req, res, next) {
  try {
    const name = String(req.body?.name || "").trim();
    const method = String(req.body?.method || "GET").toUpperCase();
    const url = sanitizeUrl(req.body?.url);

    if (!name) return next(new AppError("Request name is required.", 400));
    if (!url) return next(new AppError("Request URL is required.", 400));
    if (!ALLOWED_METHODS.has(method)) {
      return next(new AppError(`Unsupported HTTP method: ${method}`, 400));
    }

    const collectionId = await verifyCollectionOwnership(
      req.body?.collectionId || null,
      req.user.id
    );

    const saved = await SavedRequest.create({
      name,
      method,
      url,
      params: sanitizeParams(req.body?.params),
      headers: sanitizeHeaders(req.body?.headers),
      body: typeof req.body?.body === "string" ? req.body.body : "",
      tests: typeof req.body?.tests === "string" ? req.body.tests : "",
      auth: sanitizeAuthConfig(req.body?.auth),
      collectionId,
      userId: req.user.id,
    });

    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
}

export async function updateSavedRequest(req, res, next) {
  try {
    const updates = {};

    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) return next(new AppError("Request name cannot be empty.", 400));
      updates.name = name;
    }

    if (req.body?.method !== undefined) {
      const method = String(req.body.method).toUpperCase();
      if (!ALLOWED_METHODS.has(method)) {
        return next(new AppError(`Unsupported HTTP method: ${method}`, 400));
      }
      updates.method = method;
    }

    if (req.body?.url !== undefined) {
      const url = sanitizeUrl(req.body.url);
      if (!url) return next(new AppError("Request URL cannot be empty.", 400));
      updates.url = url;
    }

    if (req.body?.params !== undefined) {
      updates.params = sanitizeParams(req.body.params);
    }

    if (req.body?.headers !== undefined) {
      updates.headers = sanitizeHeaders(req.body.headers);
    }

    if (req.body?.body !== undefined) {
      updates.body = typeof req.body.body === "string" ? req.body.body : "";
    }

    if (req.body?.tests !== undefined) {
      updates.tests = typeof req.body.tests === "string" ? req.body.tests : "";
    }

    if (req.body?.auth !== undefined) {
      updates.auth = sanitizeAuthConfig(req.body.auth);
    }

    if (req.body?.collectionId !== undefined) {
      updates.collectionId = await verifyCollectionOwnership(
        req.body.collectionId || null,
        req.user.id
      );
    }

    const updated = await SavedRequest.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (!updated) {
      return next(new AppError("Saved request not found.", 404));
    }

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function duplicateSavedRequest(req, res, next) {
  try {
    const source = await SavedRequest.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).lean();

    if (!source) {
      return next(new AppError("Saved request not found.", 404));
    }

    const baseName = `${source.name} (Copy)`.slice(0, 120);

    const copy = await SavedRequest.create({
      name: baseName,
      method: source.method,
      url: sanitizeUrl(source.url),
      params: sanitizeParams(source.params),
      headers: sanitizeHeaders(source.headers),
      body: source.body || "",
      tests: source.tests || "",
      auth: sanitizeAuthConfig(source.auth),
      collectionId: source.collectionId || null,
      userId: req.user.id,
    });

    res.status(201).json({ success: true, data: copy });
  } catch (err) {
    next(err);
  }
}

export async function moveSavedRequest(req, res, next) {
  try {
    const targetCollectionId = await verifyCollectionOwnership(
      req.body?.collectionId || null,
      req.user.id
    );

    const updated = await SavedRequest.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { collectionId: targetCollectionId } },
      { returnDocument: "after", runValidators: true }
    );

    if (!updated) {
      return next(new AppError("Saved request not found.", 404));
    }

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteSavedRequest(req, res, next) {
  try {
    const deleted = await SavedRequest.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!deleted) {
      return next(new AppError("Saved request not found.", 404));
    }

    res.status(200).json({ success: true, data: { id: deleted._id } });
  } catch (err) {
    next(err);
  }
}
