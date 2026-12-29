import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { isDatabaseConnected } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import collectionRoutes from "./routes/collectionRoutes.js";
import savedRequestRoutes from "./routes/savedRequestRoutes.js";
import historyRoutes from "./routes/historyRoutes.js";
import environmentRoutes from "./routes/environmentRoutes.js";
import docRoutes from "./routes/docRoutes.js";
import { csrfOriginCheck } from "./middleware/csrfMiddleware.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";

const app = express();

// Trust first reverse proxy in production (e.g. Render) so rate limiting uses client IP
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Hide framework fingerprint and set baseline security headers
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

// Security & core middleware
const allowedOrigin = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "256kb" }));
app.use(express.urlencoded({ extended: true, limit: "256kb" }));
app.use(csrfOriginCheck);

// Service health endpoint (non-sensitive status only)
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    database: isDatabaseConnected() ? "connected" : "disconnected",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Protected REST API routes (require valid HttpOnly session cookie or Bearer JWT)
app.use("/api/collections", collectionRoutes);
app.use("/api/requests", savedRequestRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/environments", environmentRoutes);
app.use("/api/docs", docRoutes);

// Centralized 404 & error handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
