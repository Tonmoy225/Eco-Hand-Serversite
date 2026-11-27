/**
 * Promote an existing account to admin.
 *
 *   npm run set-admin -- you@example.com
 *
 * Run from the server/ folder. Uses MONGO_URI from server/.env.
 */
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";

dotenv.config();

const email = process.argv[2];

const setAdmin = async () => {
  if (!email) {
    throw new Error("Usage: npm run set-admin -- you@example.com");
  }
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from server/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const user = await User.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    { $set: { role: "admin" } },
    { new: true }
  );

  if (!user) {
    console.error(`❌ No user found with email: ${email}`);
    console.error("   Register that account in the app first, then run this again.");
  } else {
    console.log(`✅ ${user.name} (${user.email}) is now role: ${user.role}`);
    console.log("   Log out and log back in on the site for the change to take effect.");
  }

  await mongoose.disconnect();
};

setAdmin()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Failed:", error.message);
    process.exit(1);
  });
