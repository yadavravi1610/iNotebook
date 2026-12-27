const mongoose = require("mongoose");

// One document per client and limiter. MongoDB removes it after expiresAt.
const rateLimitSchema = new mongoose.Schema({
  _id: String,
  hits: { type: Number, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

module.exports = mongoose.model("iNotebook_rate_limits", rateLimitSchema);
