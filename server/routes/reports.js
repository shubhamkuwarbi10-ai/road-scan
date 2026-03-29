const express = require("express");
const mongoose = require("mongoose");
const Report = require("../models/Report");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ ok: true });
});

router.get("/", async (req, res) => {
  try {
    const reports = await Report.find()
      .populate("createdBy", "firstName lastName")
      .sort({ votes: -1, createdAt: -1 });

    return res.json(reports);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch reports" });
  }
});

router.post("/debug", (req, res) => {
  console.log("DEBUG - Received request:");
  console.log("  Headers:", req.headers);
  console.log("  Body type:", typeof req.body);
  console.log("  Body keys:", Object.keys(req.body || {}));
  console.log("  Body content:", req.body);
  return res.json({ received: req.body, bodyType: typeof req.body });
});

router.post("/", authMiddleware, async (req, res) => {
  try {
    console.log("POST /reports - Body received:", req.body);
    console.log("POST /reports - Headers:", req.headers);

    // Safely handle undefined body
    if (!req.body) {
      return res.status(400).json({ message: "Request body is empty" });
    }

    const { category, description, location, imageUrl, latitude, longitude } = req.body;

    if (!category || !description || !location) {
      return res.status(400).json({ message: "Category, description, and location are required" });
    }

    const report = await Report.create({
      category,
      description,
      location,
      imageUrl: imageUrl || null,
      latitude: latitude || null,
      longitude: longitude || null,
      createdBy: req.user.id
    });

    const populated = await Report.findById(report._id).populate("createdBy", "firstName lastName");

    return res.status(201).json(populated);
  } catch (error) {
    console.error("Report creation error:", error.message, error);
    return res.status(500).json({ message: error.message || "Failed to create report" });
  }
});

router.patch("/:id/vote", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid report id" });
    }

    const reportId = new mongoose.Types.ObjectId(req.params.id);
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const updated = await Report.findOneAndUpdate(
      { _id: reportId, voters: { $ne: userId } },
      { $addToSet: { voters: userId }, $inc: { votes: 1 } },
      { new: true }
    ).populate("createdBy", "firstName lastName");

    if (!updated) {
      return res.status(409).json({ message: "You already voted for this report" });
    }

    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: "Failed to vote report" });
  }
});

router.patch("/:id/status", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "authority") {
      return res.status(403).json({ message: "Only authorities can update report status" });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid report id" });
    }

    const { status } = req.body;
    if (!["open", "in-progress", "resolved"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const updated = await Report.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("createdBy", "firstName lastName");

    if (!updated) {
      return res.status(404).json({ message: "Report not found" });
    }

    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: "Failed to update status" });
  }
});

module.exports = router;
