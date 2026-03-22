const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const QueryLog = require("../models/QueryLog");

exports.getStats = async (req, res) => {
  try {
    const [statusBreakdown, typeBreakdown, avgExecTime, recentLogs, totalTx] = await Promise.all([
      Transaction.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Transaction.aggregate([{ $group: { _id: "$type", count: { $sum: 1 }, totalAmount: { $sum: "$amount" } } }]),
      Transaction.aggregate([{ $group: { _id: null, avg: { $avg: "$executionTimeMs" }, max: { $max: "$executionTimeMs" }, min: { $min: "$executionTimeMs" } } }]),
      QueryLog.find().sort({ createdAt: -1 }).limit(10).lean(),
      Transaction.countDocuments(),
    ]);
    res.json({
      success: true,
      data: {
        totalTransactions: totalTx,
        statusBreakdown,
        typeBreakdown,
        executionTime: avgExecTime[0] || { avg: 0, max: 0, min: 0 },
        recentQueryLogs: recentLogs,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getIndexStats = async (req, res) => {
  try {
    const db = mongoose.connection.db;
    const txIndexes = await db.collection("transactions").indexes();
    const accIndexes = await db.collection("accounts").indexes();
    res.json({ success: true, data: { transactions: txIndexes, accounts: accIndexes } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getQueryPerformance = async (req, res) => {
  try {
    const logs = await QueryLog.find().sort({ executionTimeMs: -1 }).limit(50).lean();
    const avg = logs.reduce((s, l) => s + l.executionTimeMs, 0) / (logs.length || 1);
    res.json({ success: true, data: { logs, averageMs: avg.toFixed(2) } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
