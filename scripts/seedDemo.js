/**
 * Fill the database with sample users, listings, likes and comments for demos.
 *
 *   npm run seed          -> (re)create demo content
 *   npm run seed -- --clear -> remove demo content only
 *
 * Re-running is safe: existing demo records are removed first.
 */
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";
import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import Notification from "../models/Notification.js";
import { demoUsers, demoPosts } from "../utils/demoData.js";

dotenv.config();

const clearOnly = process.argv.includes("--clear");

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const sample = (arr, count) => {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

async function removeDemoData() {
  const emails = demoUsers.map((u) => u.email);
  const users = await User.find({ email: { $in: emails } }).select("_id");
  const userIds = users.map((u) => u._id);

  const posts = await Post.find({ isDemo: true }).select("_id");
  const postIds = posts.map((p) => p._id);

  await Comment.deleteMany({
    $or: [{ post: { $in: postIds } }, { author: { $in: userIds } }],
  });
  await Notification.deleteMany({
    $or: [{ recipient: { $in: userIds } }, { sender: { $in: userIds } }],
  });
  await Post.deleteMany({ _id: { $in: postIds } });
  // Only remove demo-created users, never a real account that happens to share an email.
  await User.deleteMany({ email: { $in: emails }, isDemo: true });

  return { users: userIds.length, posts: postIds.length };
}

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing. Copy server/.env.example to server/.env first.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅ Connected to MongoDB");

  const removed = await removeDemoData();
  console.log(`🧹 Cleared ${removed.posts} demo posts / ${removed.users} demo users`);

  if (clearOnly) {
    console.log("✅ Demo data removed");
    await mongoose.disconnect();
    return;
  }

  // Users ------------------------------------------------------------------
  const userMap = {};
  for (const data of demoUsers) {
    const user =
      (await User.findOne({ email: data.email })) ||
      new User({ email: data.email, isDemo: true });

    user.name = data.name;
    user.email = data.email;
    user.password = data.password; // pre-save hook hashes it
    user.avatar = data.avatar || "";
    user.coverPhoto = data.coverPhoto || "";
    user.bio = data.bio || "";
    user.location = data.location || "";
    user.role = data.role || "user";
    user.ecoScore = data.ecoScore || 0;
    user.isDemo = true;
    await user.save();
    userMap[data.key] = user._id;
  }
  console.log(`👤 Created ${demoUsers.length} demo users`);

  // Posts, likes & comments -------------------------------------------------
  let commentCount = 0;
  const allPostIds = [];

  for (const data of demoPosts) {
    const ownerId = userMap[data.owner];
    const createdAt = daysAgo(data.ageDays ?? 1);
    const otherUsers = Object.values(userMap).filter(
      (id) => id.toString() !== ownerId.toString()
    );

    const post = await Post.create({
      owner: ownerId,
      title: data.title,
      description: data.description,
      images: data.images || [],
      price: data.price,
      negotiable: data.negotiable ?? true,
      category: data.category,
      condition: data.condition,
      location: data.location,
      status: data.status || "available",
      likes: sample(otherUsers, Math.min(otherUsers.length, 1 + Math.floor(Math.random() * 3))),
      views: data.views || 0,
      shareCount: Math.floor(Math.random() * 12),
      isFeatured: data.isFeatured || false,
      isDemo: true,
    });

    // Backdate so the feed looks naturally spread out over recent days.
    // Use the raw collection because Mongoose makes `createdAt` immutable.
    await Post.collection.updateOne(
      { _id: post._id },
      { $set: { createdAt, updatedAt: createdAt } }
    );

    for (const [index, comment] of (data.comments || []).entries()) {
      const c = await Comment.create({
        post: post._id,
        author: userMap[comment.author],
        text: comment.text,
      });
      const commentDate = new Date(createdAt.getTime() + (index + 1) * 60 * 60 * 1000);
      await Comment.collection.updateOne(
        { _id: c._id },
        { $set: { createdAt: commentDate, updatedAt: commentDate } }
      );
      commentCount++;

      await Notification.create({
        recipient: ownerId,
        sender: userMap[comment.author],
        type: "comment",
        post: post._id,
        text: `commented on your listing "${data.title}"`,
        read: false,
      });
    }

    allPostIds.push(post._id);
  }

  console.log(`📦 Created ${demoPosts.length} demo posts and ${commentCount} comments`);
  console.log("\n🔑 Demo logins:");
  console.log("   User:  demo@ecohand.app  /  demo1234");
  console.log("   Admin: admin@ecohand.app /  admin1234");
  console.log("\n⚠️  These accounts are only for demos — change or remove them before going public.");
  await mongoose.disconnect();
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Seeding failed:", error.message);
    process.exit(1);
  });
