const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/authMiddleware");

const User = require("../models/User");
const redisClient = require("../redisClient");
const transporter = require("../mailer");
console.log("✅ auth.js loaded");

/* =========================
   REGISTER
========================= */
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    const hashedPassword = await bcrypt.hash(password, 10);

    // 🔁 Re-registration
    if (existingUser) {
      if (!existingUser.isRejected && !existingUser.isRemovedFromMegaList) {
        return res.status(400).json({ message: "User already exists" });
      }

      existingUser.name = name;
      existingUser.password = hashedPassword;
      existingUser.isVerified = false;
      existingUser.isApprovedByAdmin = false;
      existingUser.isRejected = false;
      existingUser.isRemovedFromMegaList = false;

      await existingUser.save();

      return res.status(200).json({
        message:
          "Re-registration successful! Please verify OTP and wait for admin approval.",
      });
    }

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
    });

    await newUser.save();

    res.status(201).json({
      message:
        "User registered successfully! Please verify OTP and wait for admin approval.",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   LOGIN
========================= */
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid password" });

    if (!user.isVerified)
      return res
        .status(403)
        .json({ message: "Please verify your OTP first" });

    if (user.isRejected)
      return res.status(403).json({
        message:
          "Your account was rejected. Please register again to request approval.",
      });

    if (user.isRemovedFromMegaList)
      return res.status(403).json({
        message:
          "You have been removed from Mega List by admin. Please register again.",
      });

    if (!user.isApprovedByAdmin)
      return res
        .status(403)
        .json({ message: "Waiting for admin approval" });

    // ✅ TOKEN PAYLOAD (NO lastLogin)
    const payload = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isOGAdmin: user.isOGAdmin,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(200).json({
      message: "Login successful",
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   SEND OTP
========================= */
router.post("/send-otp", async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const otp = Math.floor(100000 + Math.random() * 900000);
    await redisClient.setEx(`otp:${email}`, 300, otp.toString());

   


    res.status(200).json({ message: "OTP sent successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   VERIFY OTP
========================= */
router.post("/verify-otp", async (req, res) => {
  const { email, otp } = req.body;

  try {
    const storedOtp = await redisClient.get(`otp:${email}`);
    if (!storedOtp)
      return res.status(400).json({ message: "OTP expired or not found" });

    if (storedOtp !== otp)
      return res.status(400).json({ message: "Invalid OTP" });

    await User.findOneAndUpdate({ email }, { isVerified: true });
    await redisClient.del(`otp:${email}`);

    res.status(200).json({ message: "OTP verified successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});
/* =========================
   VERIFY RESET OTP
========================= */
router.post("/verify-reset-otp", async (req, res) => {
  const { email, otp } = req.body;

  try {
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const storedOtp = await redisClient.get(`reset:${email}`);

    if (!storedOtp) {
      return res.status(400).json({ message: "OTP expired or not found" });
    }

    if (storedOtp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    res.status(200).json({ message: "OTP verified successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});
/* =========================
   RESET PASSWORD
========================= */
router.post("/reset-password", async (req, res) => {
  const { email, newPassword } = req.body;

  try {
    if (!email || !newPassword) {
      return res
        .status(400)
        .json({ message: "Email and new password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // 🔒 Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;

    await user.save();

    // 🧹 Clear reset OTP after successful reset
    await redisClient.del(`reset:${email}`);

    res.status(200).json({ message: "Password reset successful" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   PROFILE (READ)
========================= */
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.status(200).json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   PROFILE (UPDATE)
========================= */
router.put("/profile", authMiddleware, async (req, res) => {
  try {
    const { name, bio, country, avatar } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (name !== undefined) user.name = name;
    if (bio !== undefined) user.bio = bio;
    if (country !== undefined) user.country = country;
    if (avatar !== undefined) user.avatar = avatar;

    await user.save();

    res.status(200).json({ message: "Profile updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});
router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ message: "User not found" });

    const otp = Math.floor(100000 + Math.random() * 900000);

    await redisClient.setEx(`reset:${email}`, 300, otp.toString());

    await transporter.sendMail({
      from: '"Mega List" <daradekaran123@gmail.com>',
      to: email,
      subject: "Password Reset OTP",
      text: `Your password reset OTP is: ${otp}`,
    });

    res.status(200).json({ message: "Reset OTP sent to email" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
