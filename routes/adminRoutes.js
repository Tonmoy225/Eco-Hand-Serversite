import express from "express";
import { protect, admin } from "../middleware/auth.js";
import {
  getStats,
  getUsers,
  updateUserRole,
  getPosts,
  deletePost,
  getReports,
  updateReport,
  getFeedback,
} from "../controllers/adminController.js";

const router = express.Router();

router.use(protect, admin);

router.get("/stats", getStats);
router.get("/users", getUsers);
router.patch("/users/:id/role", updateUserRole);
router.get("/posts", getPosts);
router.delete("/posts/:id", deletePost);
router.get("/reports", getReports);
router.patch("/reports/:id", updateReport);
router.get("/feedback", getFeedback);

export default router;
