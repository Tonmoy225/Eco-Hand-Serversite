/**
 * One-time helper: copy EcoHand collections from the default `test` database
 * into the database named in MONGO_URI (see server/.env.example).
 *
 *   npm run migrate
 *
 * Safe to re-run: documents with an existing _id are skipped.
 */
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const COLLECTIONS = ["users", "posts", "comments", "notifications", "reports", "feedbacks"];

const migrate = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from server/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);
  const targetName = mongoose.connection.name;
  console.log(`✅ Connected. Target database: ${targetName}`);

  if (targetName === "test") {
    throw new Error("MONGO_URI has no database name. Add /ecohand before the ? in the URI.");
  }

  const source = mongoose.connection.client.db("test");
  const target = mongoose.connection.db;

  for (const name of COLLECTIONS) {
    const docs = await source.collection(name).find({}).toArray();
    let copied = 0;
    for (const doc of docs) {
      if (!(await target.collection(name).findOne({ _id: doc._id }))) {
        await target.collection(name).insertOne(doc);
        copied++;
      }
    }
    console.log(`${name}: ${copied} copied / ${docs.length} found`);
  }

  console.log("\n✅ Migration complete. Check Atlas → Browse Collections → " + targetName);
  await mongoose.disconnect();
};

migrate()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Migration failed:", error.message);
    process.exit(1);
  });
