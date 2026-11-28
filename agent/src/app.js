const express = require("express");
const { classify } = require("./ai");
const { triage } = require("./triage");

const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "agent" });
});

app.post("/classify", async (req, res) => {
  const { subject, body } = req.body;

  if (typeof subject !== "string" || typeof body !== "string") {
    return res.status(400).json({ error: "subject and body must be text" });
  }

  res.json(await classify({ subject, body }));
});

app.get("/triage", async (req, res) => {
  try {
    res.json(await triage());
  } catch (err) {
    console.error(
      JSON.stringify({ level: "error", message: "triage failed", error: err.message })
    );
    res.status(502).json({ error: "Could not fetch emails" });
  }
});

module.exports = app;