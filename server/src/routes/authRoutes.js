import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { authRateLimiter } from "../middleware/rateLimitMiddleware.js";
import {
  getCurrentUser,
  getSession,
  login,
  logout,
  register,
} from "../controllers/authController.js";

const router = Router();

router.post("/register", authRateLimiter, register);
router.post("/login", authRateLimiter, login);
router.post("/logout", logout);
router.get("/session", getSession);
router.get("/me", requireAuth, getCurrentUser);

export default router;
