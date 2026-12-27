// Brings the emails and mobile numbers of old accounts to the format new accounts get.
//
//   node scripts/normaliseAccounts.js           only reads and reports, changes nothing
//   node scripts/normaliseAccounts.js --apply   changes the accounts that have no duplicate
//
// Duplicates are never changed, merged or deleted.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env"), quiet: true });
const dns = require("dns");
const mongoose = require("mongoose");
const { normaliseEmail, normaliseMobile } = require("../services/Normalise");

// Same DNS servers as db.js, but no retrying. No indexes or collections are created
dns.setServers(["8.8.8.8", "8.8.4.4"]);
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);
const UserModel = require("../models/UserModel");
const NoteModel = require("../models/NoteModel");

const apply = process.argv.includes("--apply");

// The output may be shared, so do not print whole emails and numbers
const maskEmail = (email) => String(email).replace(/^(.{2}).*(@.*)$/, "$1***$2");
const maskMobile = (mobile) => `***${String(mobile).slice(-4)}`;

const run = async () => {
  await mongoose.connect(process.env.MONGO_DB_URL, {
    dbName: "iNotebook",
    serverSelectionTimeoutMS: 15000,
  });
  const users = await UserModel.collection
    .find({}, { projection: { email: 1, mobile: 1 } })
    .toArray();

  const fields = [
    { name: "email", normalise: normaliseEmail, mask: maskEmail },
    { name: "mobile", normalise: normaliseMobile, mask: maskMobile },
  ];
  console.log(`Accounts: ${users.length}`);

  for (const { name, normalise, mask } of fields) {
    const groups = new Map();
    for (const user of users) {
      const value = normalise(user[name]);
      groups.set(value, [...(groups.get(value) || []), user]);
    }

    const duplicates = [...groups].filter(([, group]) => group.length > 1);
    const toChange = [...groups].filter(
      ([value, group]) => group.length === 1 && group[0][name] !== value,
    );
    console.log(`\n${name}: ${toChange.length} to change, ${duplicates.length} duplicate(s)`);

    for (const [value, group] of duplicates) {
      console.log(`  Duplicate ${mask(value)}`);
      for (const user of group) {
        const notes = await NoteModel.countDocuments({ user_id: user._id });
        const created = user._id.getTimestamp().toISOString().slice(0, 10);
        console.log(`    account ${user._id}, created ${created}, ${notes} note(s)`);
      }
    }

    if (!apply) continue;
    let changed = 0;
    for (const [value, [user]] of toChange) {
      // Only if nobody changed it since it was read
      const result = await UserModel.collection.updateOne(
        { _id: user._id, [name]: user[name] },
        { $set: { [name]: value } },
      );
      changed += result.modifiedCount;
    }
    console.log(`  Changed: ${changed}`);
  }

  if (!apply) console.log("\nOnly a report: nothing was changed.");
};

run()
  .catch((error) => {
    console.error("Failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
