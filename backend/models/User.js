const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    /* ===== ACCOUNT STATUS ===== */
    isVerified: {
      type: Boolean,
      default: false,
    },

    isApprovedByAdmin: {
      type: Boolean,
      default: false,
    },

    isRejected: {
      type: Boolean,
      default: false,
    },

    isRemovedFromMegaList: {
      type: Boolean,
      default: false,
    },

    /* ===== ROLES ===== */
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    isOGAdmin: {
      type: Boolean,
      default: false,
    },

    /* ===== PROFILE (FUTURE-READY) ===== */
    bio: {
      type: String,
      default: "",
      trim: true,
    },

    country: {
      type: String,
      default: "",
      trim: true,
    },

    avatar: {
      type: String,
      default: "",
      match: [/^https?:\/\//, "Invalid avatar URL"],
    },
  },
  {
    timestamps: true, // createdAt & updatedAt ONLY
  }
);

module.exports = mongoose.model("User", userSchema);
