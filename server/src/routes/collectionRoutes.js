import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";
import {
  createCollection,
  deleteCollection,
  getCollection,
  listCollections,
  updateCollection,
} from "../controllers/collectionController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listCollections);
router.post("/", createCollection);
router.get("/:id", validateObjectId("id"), getCollection);
router.put("/:id", validateObjectId("id"), updateCollection);
router.delete("/:id", validateObjectId("id"), deleteCollection);

export default router;
