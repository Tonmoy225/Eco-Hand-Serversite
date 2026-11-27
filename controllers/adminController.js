import User from "../models/User.js";
import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import Report from "../models/Report.js";
import Feedback from "../models/Feedback.js";

// @desc    Dashboard numbers
// @route   GET /api/admin/stats
export const getStats = async (req, res, next) => {
  try {
    const [users, posts, comments, pendingReports, reports, feedback, available, sold] =
      await Promise.all([
        User.countDocuments(),
        Post.countDocuments(),
        Comment.countDocuments(),
        Report.countDocuments({ status: "pending" }),
        Report.countDocuments(),
        Feedback.countDocuments(),
        Post.countDocuments({ status: "available" }),
        Post.countDocuments({ status: "sold" }),
      ]);

    const recentUsers = await User.find()
      .sort("-createdAt")
      .limit(5)
      .select("name email avatar role createdAt");

    res.json({
      users,
      posts,
      comments,
      reports,
      pendingReports,
      feedback,
      available,
      sold,
      recentUsers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    All users
// @route   GET /api/admin/users
export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .sort("-createdAt")
      .limit(200)
      .select("name email avatar role ecoScore location isDemo createdAt");
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// @desc    Change a user's role
// @route   PATCH /api/admin/users/:id/role
export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({ message: "Role must be 'user' or 'admin'" });
    }
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot change your own role" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select(
      "name email role"
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) {
    next(error);
  }
};

// @desc    All listings (any status)
// @route   GET /api/admin/posts
export const getPosts = async (req, res, next) => {
  try {
    const posts = await Post.find()
      .sort("-createdAt")
      .limit(200)
      .populate("owner", "name avatar email");
    res.json(posts);
  } catch (error) {
    next(error);
  }
};

// @desc    Remove any listing
// @route   DELETE /api/admin/posts/:id
export const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    await Comment.deleteMany({ post: post._id });
    await Report.updateMany({ targetPost: post._id }, { $set: { status: "resolved" } });
    res.json({ message: "Listing removed" });
  } catch (error) {
    next(error);
  }
};

// @desc    All reports
// @route   GET /api/admin/reports
export const getReports = async (req, res, next) => {
  try {
    const reports = await Report.find()
      .sort("-createdAt")
      .populate("reporter", "name email avatar")
      .populate("targetPost", "title")
      .populate("targetUser", "name email");
    res.json(reports);
  } catch (error) {
    next(error);
  }
};

// @desc    Update report status
// @route   PATCH /api/admin/reports/:id
export const updateReport = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["pending", "reviewed", "resolved"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const report = await Report.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!report) return res.status(404).json({ message: "Report not found" });
    res.json(report);
  } catch (error) {
    next(error);
  }
};

// @desc    All feedback
// @route   GET /api/admin/feedback
export const getFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.find()
      .sort("-createdAt")
      .populate("user", "name email avatar");
    res.json(feedback);
  } catch (error) {
    next(error);
  }
};
