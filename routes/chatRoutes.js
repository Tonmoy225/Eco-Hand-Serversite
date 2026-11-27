import express from "express";
import { protect } from "../middleware/auth.js";
import {
  startConversation,
  getConversations,
  getUnreadTotal,
  getMessages,
  sendMessage,
} from "../controllers/chatController.js";

const router = express.Router();

router.use(protect);

router.post("/", startConversation);
router.get("/", getConversations);
router.get("/unread", getUnreadTotal);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", sendMessage);

export default router;
