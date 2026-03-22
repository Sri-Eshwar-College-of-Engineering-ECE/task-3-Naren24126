const { v4: uuidv4 } = require("uuid");
const Account = require("../models/Account");

exports.createAccount = async (req, res) => {
  try {
    const { owner, balance = 0, currency = "USD" } = req.body;
    const account = await Account.create({ accountId: uuidv4(), owner, balance, currency });
    res.status(201).json({ success: true, data: account });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

exports.getAccounts = async (req, res) => {
  try {
    const accounts = await Account.find().lean();
    res.json({ success: true, data: accounts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getAccount = async (req, res) => {
  try {
    const account = await Account.findOne({ accountId: req.params.id }).lean();
    if (!account) return res.status(404).json({ success: false, error: "Not found" });
    res.json({ success: true, data: account });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.seedAccounts = async (req, res) => {
  try {
    const existing = await Account.countDocuments();
    if (existing >= 10) return res.json({ success: true, message: "Accounts already seeded" });
    const docs = Array.from({ length: 10 }, (_, i) => ({
      accountId: `ACC${String(i).padStart(4, "0")}`,
      owner: `User ${i + 1}`,
      balance: 100000,
      currency: "USD",
    }));
    await Account.insertMany(docs);
    res.json({ success: true, message: "10 accounts seeded" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
