import dotenv from "dotenv";
dotenv.config();

import express from "express";
import { identifyObjects } from "./identify.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10mb" }));
app.use(express.static("."));

// POST /api/identify - receives a base64 image, returns identified products with purchase links
app.post("/api/identify", async (req, res) => {
    console.log("Received identification request");
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ error: "No image provided" });
    }

    const results = await identifyObjects(image);
    res.json({ results });
  } catch (err) {
    console.error("Identification error:", err.message);
    res.status(500).json({ error: "Failed to identify objects" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
