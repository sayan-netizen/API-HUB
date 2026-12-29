import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";
import {
  createDoc,
  deleteDoc,
  enablePublicShare,
  getDoc,
  getPublicDoc,
  listDocs,
  revokePublicShare,
  updateDoc,
} from "../controllers/docController.js";

const router = Router();

// Public read-only route (token-gated, no private fields exposed)
router.get("/public/:token", getPublicDoc);

// Authenticated owner-scoped routes
router.use(requireAuth);

router.get("/", listDocs);
router.post("/", createDoc);
router.get("/:id", validateObjectId("id"), getDoc);
router.put("/:id", validateObjectId("id"), updateDoc);
router.delete("/:id", validateObjectId("id"), deleteDoc);
router.post("/:id/share", validateObjectId("id"), enablePublicShare);
router.delete("/:id/share", validateObjectId("id"), revokePublicShare);

export default router;
