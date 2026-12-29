import RequestHistory from "../models/RequestHistory.js";
import { AppError } from "../utils/AppError.js";
import { sanitizeUrl } from "../utils/sanitize.js";

const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

export async function listHistory(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 200);
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const skip = (page - 1) * limit;
    const filter = { userId: req.user.id };

    if (req.query.method) {
      const m = String(req.query.method).toUpperCase();
      if (ALLOWED_METHODS.has(m)) {
        filter.method = m;
      }
    }

    const [entries, total] = await Promise.all([
      RequestHistory.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      RequestHistory.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: entries,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Records request execution metadata only.
 * Intentionally ignores headers, auth credentials, request body, and response body.
 */
export async function recordHistory(req, res, next) {
  try {
    const method = String(req.body?.method || "").toUpperCase();
    const url = sanitizeUrl(req.body?.url);
    const statusCode = Number(req.body?.statusCode);
    const responseTime = Number(req.body?.responseTime);

    if (!ALLOWED_METHODS.has(method)) {
      return next(new AppError(`Unsupported HTTP method: ${method}`, 400));
    }
    if (!url) {
      return next(new AppError("URL is required.", 400));
    }
    if (!Number.isFinite(statusCode) || statusCode < 100 || statusCode > 599) {
      return next(new AppError("Valid HTTP statusCode (100-599) is required.", 400));
    }
    if (!Number.isFinite(responseTime) || responseTime < 0) {
      return next(new AppError("Valid non-negative responseTime is required.", 400));
    }

    const entry = await RequestHistory.create({
      method,
      url,
      statusCode,
      responseTime: Math.round(responseTime),
      timestamp: req.body?.timestamp ? new Date(req.body.timestamp) : new Date(),
      userId: req.user.id,
    });

    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    next(err);
  }
}

export async function clearHistory(req, res, next) {
  try {
    const result = await RequestHistory.deleteMany({ userId: req.user.id });
    res.status(200).json({
      success: true,
      data: { deletedCount: result.deletedCount },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteHistoryEntry(req, res, next) {
  try {
    const deleted = await RequestHistory.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!deleted) {
      return next(new AppError("History entry not found.", 404));
    }

    res.status(200).json({ success: true, data: { id: deleted._id } });
  } catch (err) {
    next(err);
  }
}
