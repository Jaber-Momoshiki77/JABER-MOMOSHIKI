const express = require("express");
const cors = require("cors");
const fs = require("fs");
const app = express();
app.use(cors());
app.use(express.json());

const FILE = "requests.json";
const PASS = process.env.ADMIN_PASS || "change-me";
const LEADER = "jaber momoshiki";
const load = () => fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : [];
const save = (d) => fs.writeFileSync(FILE, JSON.stringify(d));
const clean = (s) => String(s || "").trim().slice(0, 40);
const auth = (req, res, next) =>
  req.headers["x-pass"] === PASS ? next() : res.status(401).end();

app.get("/", (req, res) => res.send("Server works"));

app.post("/login", (req, res) => {
  const name = clean(req.body.name), id = clean(req.body.gameId);
  if (!name || !id) return res.status(400).json({ error: "missing" });
  if (name.toLowerCase() === LEADER)
    return res.json({ status: id === PASS ? "leader" : "denied" });
  const d = load();
  const r = d.find((x) => x.id === id);
  if (!r) {
    d.push({ id, name, status: "pending" });
    save(d);
    return res.json({ status: "new" });
  }
  if (r.name.toLowerCase() !== name.toLowerCase())
    return res.json({ status: "mismatch" });
  res.json({ status: r.status, name: r.name });
});

app.get("/requests", auth, (req, res) => res.json(load()));

app.post("/decide", auth, (req, res) => {
  const d = load();
  const r = d.find((x) => x.id === req.body.id);
  if (r && ["approved", "rejected"].includes(req.body.status))
    r.status = req.body.status;
  save(d);
  res.json({ ok: true });
});

app.listen(process.env.PORT || 3000);
