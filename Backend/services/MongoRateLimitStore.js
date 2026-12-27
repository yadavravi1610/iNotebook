const { createHash } = require("crypto");
const RateLimitModel = require("../models/RateLimitModel");

// Keeps the counts of express-rate-limit in MongoDB, so that every server
// behind a load balancer (or every PM2 cluster process) shares the same limit
class MongoRateLimitStore {
  constructor(prefix) {
    this.prefix = prefix;
    this.localKeys = false;
  }

  init(options) {
    this.windowMs = options.windowMs;
  }

  // Hashed: keys hold emails and IP addresses, and their length is not limited
  id(key) {
    return `${this.prefix}:${createHash("sha256").update(key).digest("hex")}`;
  }

  async increment(key) {
    try {
      return await this.addHit(key);
    } catch (error) {
      // Two servers created the same document at once: it exists now, so count again
      if (error.code === 11000) return this.addHit(key);
      throw error;
    }
  }

  async addHit(key) {
    const now = new Date();
    const inWindow = { $gt: ["$expiresAt", now] };

    // A single atomic update: count within the window, or start a new window
    const doc = await RateLimitModel.findOneAndUpdate(
      { _id: this.id(key) },
      [
        {
          $set: {
            hits: { $cond: [inWindow, { $add: ["$hits", 1] }, 1] },
            expiresAt: {
              $cond: [inWindow, "$expiresAt", new Date(now.getTime() + this.windowMs)],
            },
          },
        },
      ],
      { upsert: true, returnDocument: "after", updatePipeline: true },
    ).lean();

    return { totalHits: doc.hits, resetTime: doc.expiresAt };
  }

  async decrement(key) {
    await RateLimitModel.updateOne(
      { _id: this.id(key), hits: { $gt: 0 }, expiresAt: { $gt: new Date() } },
      { $inc: { hits: -1 } },
    );
  }

  async resetKey(key) {
    await RateLimitModel.deleteOne({ _id: this.id(key) });
  }
}

module.exports = MongoRateLimitStore;
