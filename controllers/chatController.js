import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

const populateConversation = (query) =>
  query
    .populate("participants", "name avatar")
    .populate("post", "title images price")
    .populate("lastMessage", "text createdAt");

const isParticipant = (conversation, userId) =>
  conversation.participants.some((p) => p.toString() === userId.toString());

// @desc    Open (or reuse) a conversation with a seller/buyer
// @route   POST /api/chat
// @access  Private
export const startConversation = async (req, res, next) => {
  try {
    const { recipientId, postId } = req.body;
    if (!recipientId) {
      return res.status(400).json({ message: "Recipient is required" });
    }
    if (recipientId === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot chat with yourself" });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) return res.status(404).json({ message: "User not found" });

    const query = { participants: { $all: [req.user._id, recipientId] } };
    if (postId) query.post = postId;

    let conversation = await populateConversation(Conversation.findOne(query));
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, recipientId],
        post: postId || null,
      });
      conversation = await populateConversation(Conversation.findById(conversation._id));
    }

    res.json(conversation);
  } catch (error) {
    next(error);
  }
};

// @desc    List my conversations with unread counts
// @route   GET /api/chat
// @access  Private
export const getConversations = async (req, res, next) => {
  try {
    const conversations = await populateConversation(
      Conversation.find({ participants: req.user._id }).sort("-updatedAt").limit(100)
    );

    const result = await Promise.all(
      conversations.map(async (c) => {
        const unread = await Message.countDocuments({
          conversation: c._id,
          sender: { $ne: req.user._id },
          readBy: { $ne: req.user._id },
        });
        return {
          ...c.toObject(),
          other: c.participants.find((p) => p._id.toString() !== req.user._id.toString()),
          unread,
        };
      })
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Total unread messages (for the navbar badge)
// @route   GET /api/chat/unread
// @access  Private
export const getUnreadTotal = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ participants: req.user._id }).select("_id");
    const ids = conversations.map((c) => c._id);
    const count = await Message.countDocuments({
      conversation: { $in: ids },
      sender: { $ne: req.user._id },
      readBy: { $ne: req.user._id },
    });
    res.json({ count });
  } catch (error) {
    next(error);
  }
};

// @desc    Get messages in a conversation (marks them read)
// @route   GET /api/chat/:id/messages
// @access  Private
export const getMessages = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });
    if (!isParticipant(conversation, req.user._id)) {
      return res.status(403).json({ message: "Not part of this conversation" });
    }

    await Message.updateMany(
      { conversation: conversation._id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );

    const messages = await Message.find({ conversation: conversation._id })
      .sort("createdAt")
      .populate("sender", "name avatar");
    res.json(messages);
  } catch (error) {
    next(error);
  }
};

// @desc    Send a message
// @route   POST /api/chat/:id/messages
// @access  Private
export const sendMessage = async (req, res, next) => {
  try {
    const text = (req.body.text || "").trim();
    if (!text) return res.status(400).json({ message: "Message cannot be empty" });

    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });
    if (!isParticipant(conversation, req.user._id)) {
      return res.status(403).json({ message: "Not part of this conversation" });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      text,
      readBy: [req.user._id],
    });

    await Conversation.findByIdAndUpdate(conversation._id, {
      lastMessage: message._id,
      lastText: text,
    });

    const other = conversation.participants.find(
      (p) => p.toString() !== req.user._id.toString()
    );
    await Notification.create({
      recipient: other,
      sender: req.user._id,
      type: "message",
      post: conversation.post || undefined,
      text: `sent you a message: "${text.slice(0, 60)}"`,
    });

    const populated = await message.populate("sender", "name avatar");
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};
