import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";
import {
  createEnvironment,
  deleteEnvironment,
  duplicateEnvironment,
  getEnvironment,
  listEnvironments,
  updateEnvironment,
} from "../controllers/environmentController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listEnvironments);
router.post("/", createEnvironment);
router.get("/:id", validateObjectId("id"), getEnvironment);
router.put("/:id", validateObjectId("id"), updateEnvironment);
router.post("/:id/duplicate", validateObjectId("id"), duplicateEnvironment);
router.delete("/:id", validateObjectId("id"), deleteEnvironment);

export default router;
