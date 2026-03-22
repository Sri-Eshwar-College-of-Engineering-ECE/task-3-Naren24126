const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    txId: { type: String, unique: true, index: true },
    type: { type: String, enum: ["CREDIT", "DEBIT", "TRANSFER"], index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "USD" },
    status: {
      type: String,
      enum: ["PENDING", "COMMITTED", "ROLLED_BACK", "FAILED"],
      default: "PENDING",
      index: true,
    },
    fromAccount: { type: String, index: true },
    toAccount: { type: String, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed },
    executionTimeMs: { type: Number },
    retryCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Compound indexes for optimized queries
transactionSchema.index({ status: 1, createdAt: -1 });
transactionSchema.index({ fromAccount: 1, createdAt: -1 });
transactionSchema.index({ type: 1, status: 1 });

module.exports = mongoose.model("Transaction", transactionSchema);
