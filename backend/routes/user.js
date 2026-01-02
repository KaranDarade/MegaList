const express = require("express");
const router = express.Router();
const User = require("../models/User");

// ✔ Get approved users (Mega List)
// ✔ Supports date filter: from / to
router.get("/approved", async (req, res) => {
  try {
    const { from, to } = req.query;

    const query = {
      isVerified: true,
      isApprovedByAdmin: true,
    };

    // ✅ FIXED: Proper date filtering
    if (from || to) {
      query.createdAt = {};

      if (from) {
        const fromDate = new Date(from);
        fromDate.setHours(0, 0, 0, 0); // start of day
        query.createdAt.$gte = fromDate;
      }

      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999); // end of day
        query.createdAt.$lte = toDate;
      }
    }

    const users = await User.find(query, "-password").sort({
      createdAt: -1,
    });

    res.status(200).json(users);
  } catch (error) {
    console.error("Approved users fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
