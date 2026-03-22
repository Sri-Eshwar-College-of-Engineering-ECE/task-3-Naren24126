const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema(
  {
    accountId: { type: String, unique: true, index: true },
    owner: { type: String, required: true },
    balance: { type: Number, default: 0 },
    currency: { type: String, default: "USD" },
    isLocked: { type: Boolean, default: false },
    version: { type: Number, default: 0 }, // Optimistic locking
  },
  { timestamps: true }
);

accountSchema.index({ owner: 1 });

module.exports = mongoose.model("Account", accountSchema);
