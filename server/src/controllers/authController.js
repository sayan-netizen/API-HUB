import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { isDatabaseConnected } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import {
  clearSessionCookie,
  SESSION_COOKIE_NAME,
  setSessionCookie,
} from "../utils/authCookie.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

export async function register(req, res, next) {
  try {
    const fullName = String(req.body?.fullName || "").trim();
    const username = String(req.body?.username || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const confirmPassword = String(req.body?.confirmPassword || "");

    if (!fullName || fullName.length < 2) {
      return next(new AppError("Full name must be at least 2 characters.", 400));
    }
    if (!username || username.length < 3 || !USERNAME_REGEX.test(username)) {
      return next(
        new AppError(
          "Username must be at least 3 characters (letters, numbers, dots, underscores, hyphens only).",
          400
        )
      );
    }
    if (!EMAIL_REGEX.test(email)) {
      return next(new AppError("Please provide a valid email address.", 400));
    }
    if (password.length < 8) {
      return next(new AppError("Password must be at least 8 characters.", 400));
    }
    if (confirmPassword && password !== confirmPassword) {
      return next(new AppError("Passwords do not match.", 400));
    }

    if (!isDatabaseConnected()) {
      return next(
        new AppError(
          "Database is not connected. Configure MONGODB_URI in server/.env to enable accounts.",
          503
        )
      );
    }

    const existingEmail = await User.findOne({ email }).select("_id").lean();
    if (existingEmail) {
      return next(new AppError("An account with this email already exists.", 409));
    }

    const existingUsername = await User.findOne({ username }).select("_id").lean();
    if (existingUsername) {
      return next(new AppError("This username is already taken.", 409));
    }

    const user = await User.create({
      fullName,
      username,
      email,
      password,
    });

    setSessionCookie(res, user._id, false);

    res.status(201).json({
      success: true,
      data: { user: user.toSafeObject() },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!EMAIL_REGEX.test(email) || !password) {
      return next(new AppError("Please enter a valid email and password.", 400));
    }

    if (!isDatabaseConnected()) {
      return next(
        new AppError(
          "Database is not connected. Configure MONGODB_URI in server/.env to enable sign-in.",
          503
        )
      );
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return next(new AppError("Invalid email or password.", 401));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError("Invalid email or password.", 401));
    }

    setSessionCookie(res, user._id, rememberMe);

    res.status(200).json({
      success: true,
      data: { user: user.toSafeObject() },
    });
  } catch (err) {
    next(err);
  }
}

export function logout(_req, res) {
  clearSessionCookie(res);
  res.status(200).json({
    success: true,
    data: { message: "Logged out successfully." },
  });
}

export async function getSession(req, res) {
  let token = req.cookies?.[SESSION_COOKIE_NAME] || null;
  if (!token) {
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    }
  }

  const secret = process.env.JWT_SECRET;
  if (!token || !secret || !isDatabaseConnected()) {
    return res.status(200).json({
      success: true,
      data: { authenticated: false, user: null },
    });
  }

  try {
    const decoded = jwt.verify(token, secret);
    const userId = decoded.sub || decoded.id;
    if (!userId) {
      return res.status(200).json({
        success: true,
        data: { authenticated: false, user: null },
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      clearSessionCookie(res);
      return res.status(200).json({
        success: true,
        data: { authenticated: false, user: null },
      });
    }

    return res.status(200).json({
      success: true,
      data: { authenticated: true, user: user.toSafeObject() },
    });
  } catch {
    return res.status(200).json({
      success: true,
      data: { authenticated: false, user: null },
    });
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      clearSessionCookie(res);
      return next(new AppError("User account not found.", 401));
    }

    res.status(200).json({
      success: true,
      data: { user: user.toSafeObject() },
    });
  } catch (err) {
    next(err);
  }
}
