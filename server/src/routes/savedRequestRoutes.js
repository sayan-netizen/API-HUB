import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";
import {
  createSavedRequest,
  deleteSavedRequest,
  duplicateSavedRequest,
  getSavedRequest,
  listSavedRequests,
  moveSavedRequest,
  updateSavedRequest,
} from "../controllers/savedRequestController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listSavedRequests);
router.post("/", createSavedRequest);
router.get("/:id", validateObjectId("id"), getSavedRequest);
router.put("/:id", validateObjectId("id"), updateSavedRequest);
router.post("/:id/duplicate", validateObjectId("id"), duplicateSavedRequest);
router.patch("/:id/move", validateObjectId("id"), moveSavedRequest);
router.delete("/:id", validateObjectId("id"), deleteSavedRequest);

export default router;
