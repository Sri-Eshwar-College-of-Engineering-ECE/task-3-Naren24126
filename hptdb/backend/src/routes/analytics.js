const router = require("express").Router();
const ctrl = require("../controllers/analyticsController");

router.get("/stats", ctrl.getStats);
router.get("/indexes", ctrl.getIndexStats);
router.get("/query-performance", ctrl.getQueryPerformance);

module.exports = router;
