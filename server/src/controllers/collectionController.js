import mongoose from "mongoose";
import Collection from "../models/Collection.js";
import SavedRequest from "../models/SavedRequest.js";
import { AppError } from "../utils/AppError.js";
import { escapeRegex } from "../utils/sanitize.js";

export async function listCollections(req, res, next) {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);
    const match = { userId: userObjectId };

    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(escapeRegex(String(req.query.search).trim()), "i");
      match.$or = [{ name: rx }, { description: rx }];
    }

    const sortStage =
      req.query.sort === "alpha" ? { name: 1, updatedAt: -1 } : { updatedAt: -1 };

    const collections = await Collection.aggregate([
      { $match: match },
      {
        $lookup: {
          from: "savedrequests",
          let: { colId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$collectionId", "$$colId"] },
                    { $eq: ["$userId", userObjectId] },
                  ],
                },
              },
            },
            { $project: { method: 1 } },
          ],
          as: "requestDocs",
        },
      },
      {
        $addFields: {
          requestCount: { $size: "$requestDocs" },
          methods: {
            $setUnion: ["$requestDocs.method", []],
          },
        },
      },
      { $project: { requestDocs: 0 } },
      { $sort: sortStage },
    ]);

    res.status(200).json({ success: true, data: collections });
  } catch (err) {
    next(err);
  }
}

export async function getCollection(req, res, next) {
  try {
    const collection = await Collection.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).lean();

    if (!collection) {
      return next(new AppError("Collection not found.", 404));
    }

    const requests = await SavedRequest.find({
      collectionId: collection._id,
      userId: req.user.id,
    })
      .sort({ updatedAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        ...collection,
        requestCount: requests.length,
        requests,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createCollection(req, res, next) {
  try {
    const name = String(req.body?.name || "").trim();
    const description = String(req.body?.description || "").trim();

    if (!name) {
      return next(new AppError("Collection name is required.", 400));
    }

    const collection = await Collection.create({
      name,
      description,
      userId: req.user.id,
    });

    res.status(201).json({
      success: true,
      data: {
        ...collection.toObject(),
        requestCount: 0,
        methods: [],
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCollection(req, res, next) {
  try {
    const updates = {};
    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) {
        return next(new AppError("Collection name cannot be empty.", 400));
      }
      updates.name = name;
    }
    if (req.body?.description !== undefined) {
      updates.description = String(req.body.description).trim();
    }

    const collection = await Collection.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updates,
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!collection) {
      return next(new AppError("Collection not found.", 404));
    }

    const requestCount = await SavedRequest.countDocuments({
      collectionId: collection._id,
      userId: req.user.id,
    });

    res.status(200).json({
      success: true,
      data: { ...collection, requestCount },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteCollection(req, res, next) {
  try {
    const deleted = await Collection.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!deleted) {
      return next(new AppError("Collection not found.", 404));
    }

    const deleteRequests = req.query.deleteRequests === "true";

    if (deleteRequests) {
      await SavedRequest.deleteMany({
        userId: req.user.id,
        collectionId: deleted._id,
      });
    } else {
      await SavedRequest.updateMany(
        { userId: req.user.id, collectionId: deleted._id },
        { $set: { collectionId: null } }
      );
    }

    res.status(200).json({ success: true, data: { id: deleted._id } });
  } catch (err) {
    next(err);
  }
}
