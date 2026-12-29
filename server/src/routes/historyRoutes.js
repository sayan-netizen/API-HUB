import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";
import {
  clearHistory,
  deleteHistoryEntry,
  listHistory,
  recordHistory,
} from "../controllers/historyController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listHistory);
router.post("/", recordHistory);
router.delete("/", clearHistory);
router.delete("/:id", validateObjectId("id"), deleteHistoryEntry);

export default router;
