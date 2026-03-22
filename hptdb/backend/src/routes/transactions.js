const router = require("express").Router();
const ctrl = require("../controllers/transactionController");

router.get("/", ctrl.getTransactions);
router.post("/bulk/insert", ctrl.bulkInsert);
router.post("/", ctrl.createTransaction);
router.get("/:id", ctrl.getTransactionById);
router.post("/:id/rollback", ctrl.rollbackTransaction);

module.exports = router;
