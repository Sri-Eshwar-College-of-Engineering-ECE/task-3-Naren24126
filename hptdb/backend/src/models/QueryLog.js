const mongoose = require("mongoose");

const queryLogSchema = new mongoose.Schema(
  {
    operation: String,
    collectionName: String,
    executionTimeMs: Number,
    indexUsed: Boolean,
    docsExamined: Number,
    docsReturned: Number,
    query: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

queryLogSchema.index({ executionTimeMs: -1 });
queryLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model("QueryLog", queryLogSchema);
