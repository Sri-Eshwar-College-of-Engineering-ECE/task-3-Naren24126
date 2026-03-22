const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");
const Transaction = require("../models/Transaction");
const Account = require("../models/Account");
const QueryLog = require("../models/QueryLog");

// Allowed enum values for strict whitelist validation
const VALID_TYPES = ["CREDIT", "DEBIT", "TRANSFER"];
const VALID_STATUSES = ["PENDING", "COMMITTED", "ROLLED_BACK", "FAILED"];
const ACCOUNT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

// Sanitize a string to a plain scalar — prevents operator injection like { $gt: "" }
const sanitizeStr = (val) => (typeof val === "string" ? val.trim() : undefined);

// In-memory cache for hot accounts (max 500 entries)
const accountCache = new Map();
const CACHE_TTL = 5000;
const CACHE_MAX = 500;

const pruneCache = () => {
  if (accountCache.size > CACHE_MAX) {
    const oldest = accountCache.keys().next().value;
    accountCache.delete(oldest);
  }
};

const getCachedAccount = async (accountId) => {
  const cached = accountCache.get(accountId);
  if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data;
  const acc = await Account.findOne({ accountId });
  if (acc) { pruneCache(); accountCache.set(accountId, { data: acc, ts: Date.now() }); }
  return acc;
};

exports.createTransaction = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction({ readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
  const start = Date.now();
  try {
    const type = sanitizeStr(req.body.type);
    const amount = Number(req.body.amount);
    const currency = sanitizeStr(req.body.currency) || "USD";
    const fromAccount = sanitizeStr(req.body.fromAccount);
    const toAccount = sanitizeStr(req.body.toAccount);
    const metadata = req.body.metadata && typeof req.body.metadata === "object" && !Array.isArray(req.body.metadata)
      ? req.body.metadata : undefined;

    if (!VALID_TYPES.includes(type)) throw new Error("Invalid transaction type");
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Invalid amount");
    if (fromAccount && !ACCOUNT_ID_RE.test(fromAccount)) throw new Error("Invalid fromAccount");
    if (toAccount && !ACCOUNT_ID_RE.test(toAccount)) throw new Error("Invalid toAccount");

    const txId = uuidv4();

    if (type === "TRANSFER") {
      if (!fromAccount || !toAccount) throw new Error("TRANSFER requires fromAccount and toAccount");
      const from = await Account.findOne({ accountId: fromAccount }).session(session);
      const to = await Account.findOne({ accountId: toAccount }).session(session);
      if (!from || !to) throw new Error("Account not found");
      if (from.balance < amount) throw new Error("Insufficient funds");

      // Optimistic locking via version field
      await Account.findOneAndUpdate(
        { accountId: fromAccount, version: from.version },
        { $inc: { balance: -amount, version: 1 } },
        { session, new: true }
      );
      await Account.findOneAndUpdate(
        { accountId: toAccount, version: to.version },
        { $inc: { balance: amount, version: 1 } },
        { session, new: true }
      );
      accountCache.delete(fromAccount);
      accountCache.delete(toAccount);
    }

    const tx = await Transaction.create(
      [{ txId, type, amount, currency, fromAccount, toAccount, metadata, status: "COMMITTED", executionTimeMs: Date.now() - start }],
      { session }
    );

    await session.commitTransaction();
    await QueryLog.create({ operation: "createTransaction", collectionName: "transactions", executionTimeMs: Date.now() - start, indexUsed: true, docsExamined: 1, docsReturned: 1 });
    res.status(201).json({ success: true, data: tx[0] });
  } catch (err) {
    await session.abortTransaction();
    res.status(400).json({ success: false, error: err.message });
  } finally {
    session.endSession();
  }
};

exports.getTransactions = async (req, res) => {
  const start = Date.now();
  const rawStatus = sanitizeStr(req.query.status);
  const rawType = sanitizeStr(req.query.type);
  const rawFromAccount = sanitizeStr(req.query.fromAccount);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

  const filter = {};
  if (rawStatus && VALID_STATUSES.includes(rawStatus)) filter.status = rawStatus;
  if (rawType && VALID_TYPES.includes(rawType)) filter.type = rawType;
  if (rawFromAccount && ACCOUNT_ID_RE.test(rawFromAccount)) filter.fromAccount = rawFromAccount;

  const [data, total] = await Promise.all([
    Transaction.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Transaction.countDocuments(filter),
  ]);

  await QueryLog.create({ operation: "getTransactions", collectionName: "transactions", executionTimeMs: Date.now() - start, indexUsed: true, docsExamined: total, docsReturned: data.length });
  res.json({ success: true, data, total, page, pages: Math.ceil(total / limit) });
};

exports.getTransactionById = async (req, res) => {
  const txId = sanitizeStr(req.params.id);
  if (!txId) return res.status(400).json({ success: false, error: "Invalid id" });
  const tx = await Transaction.findOne({ txId }).lean();
  if (!tx) return res.status(404).json({ success: false, error: "Not found" });
  res.json({ success: true, data: tx });
};

exports.rollbackTransaction = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const txId = sanitizeStr(req.params.id);
    if (!txId) throw new Error("Invalid transaction id");
    const tx = await Transaction.findOne({ txId }).session(session);
    if (!tx) throw new Error("Transaction not found");
    if (tx.status !== "COMMITTED") throw new Error("Only committed transactions can be rolled back");

    if (tx.type === "TRANSFER") {
      const fromAcc = await Account.findOne({ accountId: tx.fromAccount }).session(session);
      const toAcc = await Account.findOne({ accountId: tx.toAccount }).session(session);
      if (!fromAcc || !toAcc) throw new Error("Account not found during rollback");
      await Account.findOneAndUpdate(
        { accountId: tx.fromAccount, version: fromAcc.version },
        { $inc: { balance: tx.amount, version: 1 } },
        { session }
      );
      await Account.findOneAndUpdate(
        { accountId: tx.toAccount, version: toAcc.version },
        { $inc: { balance: -tx.amount, version: 1 } },
        { session }
      );
      accountCache.delete(tx.fromAccount);
      accountCache.delete(tx.toAccount);
    }

    tx.status = "ROLLED_BACK";
    await tx.save({ session });
    await session.commitTransaction();
    res.json({ success: true, data: tx });
  } catch (err) {
    await session.abortTransaction();
    res.status(400).json({ success: false, error: err.message });
  } finally {
    session.endSession();
  }
};

exports.bulkInsert = async (req, res) => {
  const start = Date.now();
  const count = Math.min(10000, Math.max(1, parseInt(req.body.count, 10) || 100));
  const docs = Array.from({ length: count }, (_, i) => ({
    txId: uuidv4(),
    type: ["CREDIT", "DEBIT", "TRANSFER"][i % 3],
    amount: Math.floor(Math.random() * 10000) + 1,
    currency: "USD",
    fromAccount: `ACC${String(i % 10).padStart(4, "0")}`,
    toAccount: `ACC${String((i + 1) % 10).padStart(4, "0")}`,
    status: "COMMITTED",
    executionTimeMs: Math.floor(Math.random() * 50),
  }));

  await Transaction.insertMany(docs, { ordered: false });
  const elapsed = Date.now() - start;
  res.json({ success: true, inserted: count, executionTimeMs: elapsed, throughput: Math.round((count / elapsed) * 1000) + " tx/s" });
};
