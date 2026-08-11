const express = require("express");
const OpenAI = require("openai");
const path = require("path");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Render provides PORT automatically.
// Locally the application will use port 3000.
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Browser microphone permissions
app.use((req, res, next) => {
  res.setHeader("Permissions-Policy", "microphone=*");
  next();
});

// Create OpenAI client only if API key exists
let openai = null;

if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

// Main frontend
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    application: "NexusVoice AI",
  });
});

// AI chat endpoint
app.post("/chat", async (req, res) => {
  const message =
    typeof req.body?.message === "string"
      ? req.body.message.trim()
      : "";

  if (!message) {
    return res.status(400).json({
      error: "Message is required.",
    });
  }

  if (!openai) {
    return res.status(500).json({
      error: "OPENAI_API_KEY is not configured.",
    });
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are NexusVoice AI, a helpful voice assistant. Give short, clear answers. Respond in the same language as the user when possible.",
        },
        {
          role: "user",
          content: message,
        },
      ],
    });

    const reply =
      response.choices?.[0]?.message?.content?.trim() ||
      "I could not generate a response.";

    return res.json({
      reply,
    });
  } catch (error) {
    console.error(
      "OpenAI API Error:",
      error?.message || error
    );

    return res.status(500).json({
      error: "Unable to get an AI response right now.",
    });
  }
});

// 404 handler for unknown API/routes
app.use((req, res) => {
  res.status(404).json({
    error: "Route not found.",
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `NexusVoice AI server running on port ${PORT}`
  );
});
