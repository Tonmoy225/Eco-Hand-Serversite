import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import miscRoutes from "./routes/miscRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

dotenv.config();

// Fail loudly in the logs if the two variables login depends on are missing.
for (const key of ["MONGO_URI", "JWT_SECRET"]) {
  if (!process.env[key]) console.warn(`⚠️  Missing environment variable: ${key}`);
}

// Allowed browser origins for direct (cross-origin) API calls.
// Vercel preview/production URLs are always allowed so every deployment works.
const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://localhost:3000",
].filter(Boolean);

const isAllowedOrigin = (origin) => {
  if (!origin) return true; // server-to-server / curl / health checks
  if (allowedOrigins.includes(origin)) return true;
  return /^https?:\/\/(.*\.)?vercel\.app$/.test(origin);
};

const corsOptions = {
  origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
  credentials: true,
};

const app = express();

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check (also useful for Render/Vercel uptime checks)
app.get("/", (req, res) => res.json({ message: "🌱 EcoHand API is running" }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api", miscRoutes); // /api/reports, /api/feedback, /api/comments/:id

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start listening immediately (keeps platform health checks happy) while the
// database connection is established/retried in the background.
connectDB();
app.listen(PORT, () => console.log(`🚀 EcoHand server running on port ${PORT}`));
