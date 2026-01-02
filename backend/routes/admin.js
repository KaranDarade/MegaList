const express = require("express");
const router = express.Router();
const User = require("../models/User");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const ogAdminMiddleware = require("../middleware/ogAdminMiddleware");
const transporter = require("../mailer");

/* =========================
   GET ALL USERS (ADMIN+)
========================= */
router.get("/users", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const users = await User.find({}, "-password");
    res.status(200).json(users);
  } catch {
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   APPROVE USER (ADMIN+)
========================= */
router.patch("/approve-user", authMiddleware, adminMiddleware, async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isApprovedByAdmin = true;
    user.isRejected = false;
    user.isRemovedFromMegaList = false;

    await user.save();

    await transporter.sendMail({
      from: '"Mega List" <daradekaran123@gmail.com>',
      to: user.email,
      subject: "Mega List Approval Successful",
      text: `Hi ${user.name},

Your account has been approved.
You may now log in.

— Mega List Team`,
    });

    res.status(200).json({ message: "User approved successfully!" });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   REJECT USER (ADMIN+)
========================= */
router.patch("/reject-user", authMiddleware, adminMiddleware, async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isRejected = true;
    user.isApprovedByAdmin = false;
    user.isRemovedFromMegaList = false;

    await user.save();
    res.status(200).json({ message: "User rejected successfully!" });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   REMOVE USER (ADMIN+)
========================= */
router.patch("/remove-user", authMiddleware, adminMiddleware, async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user || !user.isApprovedByAdmin)
      return res.status(400).json({ message: "Invalid user" });

    user.isApprovedByAdmin = false;
    user.isRemovedFromMegaList = true;
    user.isRejected = false;

    await user.save();
    res.status(200).json({ message: "User removed from Mega List" });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   PROMOTE USER → ADMIN (OG ONLY)
========================= */
router.patch(
  "/promote",
  authMiddleware,
  ogAdminMiddleware,
  async (req, res) => {
    const { email } = req.body;

    try {
      const user = await User.findOne({ email });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // ❌ Must be approved and active
      if (
        !user.isVerified ||
        !user.isApprovedByAdmin ||
        user.isRejected ||
        user.isRemovedFromMegaList
      ) {
        return res.status(400).json({
          message: "User is not eligible for admin promotion",
        });
      }

      // ❌ Already admin
      if (user.role === "admin") {
        return res.status(400).json({
          message: "User is already an admin",
        });
      }

      // ✅ Promote
      user.role = "admin";
      user.isRejected = false;
      user.isRemovedFromMegaList = false;

      await user.save();

      res.status(200).json({
        message: "User promoted to admin successfully",
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Server error" });
    }
  }
);


/* =========================
   DEMOTE ADMIN → USER (OG ONLY)
========================= */
router.patch("/demote", authMiddleware, ogAdminMiddleware, async (req, res) => {
  const { email } = req.body;

  try {
    const admin = await User.findOne({ email });

    if (!admin || admin.role !== "admin")
      return res.status(400).json({ message: "Invalid admin" });

    if (admin.isOGAdmin)
      return res.status(403).json({ message: "Cannot demote OG Admin" });

    admin.role = "user";
    await admin.save();

    res.status(200).json({ message: "Admin demoted" });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   TRANSFER OG ADMIN (OG ONLY)
========================= */
router.patch("/transfer-og", authMiddleware, ogAdminMiddleware, async (req, res) => {
  const { newOgEmail } = req.body;

  try {
    const currentOg = await User.findById(req.user.id);
    const newOg = await User.findOne({ email: newOgEmail });

    if (!newOg || newOg.role !== "admin")
      return res.status(400).json({ message: "Target must be admin" });

    currentOg.isOGAdmin = false;
    newOg.isOGAdmin = true;

    await currentOg.save();
    await newOg.save();

    res.status(200).json({ message: "OG Admin transferred" });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   LISTS
========================= */
router.get("/pending-users", authMiddleware, adminMiddleware, async (req, res) => {
  const users = await User.find(
    { isVerified: true, isApprovedByAdmin: false, isRejected: false, isRemovedFromMegaList: false },
    "-password"
  );
  res.json(users);
});

router.get("/rejected-users", authMiddleware, adminMiddleware, async (req, res) => {
  const users = await User.find({ isRejected: true }, "-password");
  res.json(users);
});

router.get("/removed-users", authMiddleware, adminMiddleware, async (req, res) => {
  const users = await User.find({ isRemovedFromMegaList: true }, "-password");
  res.json(users);
});

module.exports = router;
