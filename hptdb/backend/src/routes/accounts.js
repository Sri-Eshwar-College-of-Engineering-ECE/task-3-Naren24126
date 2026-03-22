const router = require("express").Router();
const ctrl = require("../controllers/accountController");

router.post("/seed/init", ctrl.seedAccounts);
router.get("/", ctrl.getAccounts);
router.post("/", ctrl.createAccount);
router.get("/:id", ctrl.getAccount);

module.exports = router;
