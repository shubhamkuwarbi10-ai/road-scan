const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ["Pothole", "Garbage", "Broken Streetlight", "Damaged Road"],
    required: true
  },
  description: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  latitude: { type: Number },
  longitude: { type: Number },
  imageUrl: { type: String },
  votes: { type: Number, default: 0 },
  voters: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["open", "in-progress", "resolved"], default: "open" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Report", reportSchema);
