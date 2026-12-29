import crypto from "node:crypto";
import mongoose from "mongoose";
import ApiDoc from "../models/ApiDoc.js";
import Collection from "../models/Collection.js";
import { AppError } from "../utils/AppError.js";
import { SENSITIVE_HEADER_KEYS, sanitizeUrl } from "../utils/sanitize.js";

function sanitizeEndpoints(endpoints) {
  if (!Array.isArray(endpoints)) return [];
  return endpoints
    .filter((ep) => ep && typeof ep === "object")
    .map((ep, idx) => ({
      id: String(ep.id || `ep-${idx + 1}`),
      group: String(ep.group || "General").trim().slice(0, 80),
      name: String(ep.name || "Untitled Endpoint").trim().slice(0, 120),
      method: ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(
        String(ep.method || "GET").toUpperCase()
      )
        ? String(ep.method || "GET").toUpperCase()
        : "GET",
      url: sanitizeUrl(ep.url),
      description: String(ep.description || ""),
      params: Array.isArray(ep.params)
        ? ep.params.map((p) => ({
            key: String(p.key || "").trim(),
            value: String(p.value ?? ""),
            description: String(p.description || ""),
            required: Boolean(p.required),
          }))
        : [],
      headers: Array.isArray(ep.headers)
        ? ep.headers
            .filter((h) => h && typeof h === "object")
            .map((h) => ({
              key: String(h.key || "").trim().slice(0, 128),
              value: String(h.value ?? "").slice(0, 2048),
              description: String(h.description || ""),
              required: Boolean(h.required),
            }))
            .filter((h) => !SENSITIVE_HEADER_KEYS.has(h.key.toLowerCase()))
        : [],
      authType: ["none", "bearer", "basic", "apikey"].includes(ep.authType)
        ? ep.authType
        : "none",
      requestBodyExample: String(ep.requestBodyExample || ""),
      responseExample: String(ep.responseExample || ""),
      statusCodes: Array.isArray(ep.statusCodes)
        ? ep.statusCodes.map((s) => ({
            code: Number(s.code) || 200,
            description: String(s.description || ""),
          }))
        : [],
    }));
}

export async function listDocs(req, res, next) {
  try {
    const docs = await ApiDoc.find({ userId: req.user.id })
      .sort({ updatedAt: -1 })
      .lean();
    res.status(200).json({ success: true, data: docs });
  } catch (err) {
    next(err);
  }
}

export async function getDoc(req, res, next) {
  try {
    const doc = await ApiDoc.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).lean();
    if (!doc) return next(new AppError("Documentation project not found.", 404));
    res.status(200).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
}

export async function createDoc(req, res, next) {
  try {
    const title = String(req.body?.title || "").trim();
    if (!title) return next(new AppError("Documentation title is required.", 400));

    let verifiedCollectionId = null;
    if (req.body?.collectionId) {
      if (!mongoose.Types.ObjectId.isValid(req.body.collectionId)) {
        return next(new AppError("Invalid collectionId identifier.", 400));
      }
      const ownedCol = await Collection.findOne({
        _id: req.body.collectionId,
        userId: req.user.id,
      })
        .select("_id")
        .lean();
      if (!ownedCol) {
        return next(new AppError("Referenced collection not found.", 404));
      }
      verifiedCollectionId = ownedCol._id;
    }

    const doc = await ApiDoc.create({
      title,
      version: String(req.body?.version || "1.0.0").trim(),
      description: String(req.body?.description || ""),
      baseUrl: String(req.body?.baseUrl || "").trim(),
      authInstructions: String(req.body?.authInstructions || ""),
      sourceType: ["collection", "request", "custom"].includes(req.body?.sourceType)
        ? req.body.sourceType
        : "custom",
      collectionId: verifiedCollectionId,
      endpoints: sanitizeEndpoints(req.body?.endpoints),
      isPublic: false,
      userId: req.user.id,
    });

    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
}

export async function updateDoc(req, res, next) {
  try {
    const updates = {};
    if (req.body?.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return next(new AppError("Title cannot be empty.", 400));
      updates.title = title;
    }
    if (req.body?.version !== undefined) updates.version = String(req.body.version).trim();
    if (req.body?.description !== undefined) updates.description = String(req.body.description);
    if (req.body?.baseUrl !== undefined) updates.baseUrl = String(req.body.baseUrl).trim();
    if (req.body?.authInstructions !== undefined) {
      updates.authInstructions = String(req.body.authInstructions);
    }
    if (req.body?.endpoints !== undefined) {
      updates.endpoints = sanitizeEndpoints(req.body.endpoints);
    }

    const updated = await ApiDoc.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (!updated) return next(new AppError("Documentation project not found.", 404));
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteDoc(req, res, next) {
  try {
    const deleted = await ApiDoc.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!deleted) return next(new AppError("Documentation project not found.", 404));
    res.status(200).json({ success: true, data: { id: deleted._id } });
  } catch (err) {
    next(err);
  }
}

export async function enablePublicShare(req, res, next) {
  try {
    const shareToken = crypto.randomBytes(24).toString("base64url");
    const updated = await ApiDoc.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { isPublic: true, shareToken } },
      { returnDocument: "after" }
    );
    if (!updated) return next(new AppError("Documentation project not found.", 404));
    res.status(200).json({
      success: true,
      data: { isPublic: updated.isPublic, shareToken: updated.shareToken },
    });
  } catch (err) {
    next(err);
  }
}

export async function revokePublicShare(req, res, next) {
  try {
    const updated = await ApiDoc.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { isPublic: false }, $unset: { shareToken: "" } },
      { returnDocument: "after" }
    );
    if (!updated) return next(new AppError("Documentation project not found.", 404));
    res.status(200).json({
      success: true,
      data: { isPublic: false, shareToken: null },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Public read-only view gated strictly by unguessable shareToken + isPublic flag.
 * Strips owner userId and internal collectionId.
 */
export async function getPublicDoc(req, res, next) {
  try {
    const token = String(req.params.token || "").trim();
    if (!token || token.length < 16) {
      return next(new AppError("Invalid share link.", 404));
    }

    const doc = await ApiDoc.findOne({ shareToken: token, isPublic: true })
      .select("title version description baseUrl authInstructions endpoints updatedAt")
      .lean();

    if (!doc) {
      return next(new AppError("Shared documentation not found or access has been revoked.", 404));
    }

    res.status(200).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
}
