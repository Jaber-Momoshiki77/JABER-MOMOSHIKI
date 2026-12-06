const express = require("express");
const cors = require("cors");
const fs = require("fs");
const app = express();
app.use(cors());
app.use(express.json());

const FILE = "requests.json";
const PASS = process.env.ADMIN_PASS || "change-me";
const load = () => fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : [];
const save = (d) => fs.writeFileSync(FILE, JSON.stringify(d));

app.get("/", (req, res) => res.send("Server works"));

app.post("/join", (req, res) => {
  const { name, gameId } = req.body;
  if (!name || !gameId) return res.status(400).json({ error: "missing" });
  const d = load();
  d.push({ id: Date.now(), name, gameId, status: "pending" });
  save(d);
  res.json({ ok: true });
});

app.get("/requests", (req, res) => {
  if (req.headers["x-pass"] !== PASS) return res.status(401).end();
  res.json(load());
});

app.post("/decide", (req, res) => {
  if (req.headers["x-pass"] !== PASS) return res.status(401).end();
  const d = load();
  const r = d.find(x => x.id === req.body.id);
  if (r) r.status = req.body.status;
  save(d);
  res.json({ ok: true });
});

app.listen(process.env.PORT || 3000);
