const express = require("express");
const cors = require("cors");
const fs = require("fs");
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.json({ limit: "3mb" }));
const FILE = "requests.json";
const CHAT = "chat.json";
const PASS = process.env.ADMIN_PASS || "change-me";
const LEADER = "jaber momoshiki";
const read = (f) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : [];
const load = () => read(FILE);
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
    d.push({ id, name, status: "approved" });
    save(d);
    return res.json({ status: "approved", name });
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

app.get("/chat", (req, res) => res.json(read(CHAT).slice(-50)));

app.post("/chat", (req, res) => {
  const text = String(req.body.text || "").trim().slice(0, 300);
  const name = clean(req.body.name), id = clean(req.body.id);
  if (!text || !name) return res.status(400).end();
  const leader = req.headers["x-pass"] === PASS;
  const ok = leader || load().some((r) =>
    r.id === id && r.status === "approved" &&
    r.name.toLowerCase() === name.toLowerCase());
  if (!ok) return res.status(403).end();
  const c = read(CHAT);
  c.push({ name, text, t: Date.now() });
  fs.writeFileSync(CHAT, JSON.stringify(c.slice(-100)));
  res.json({ ok: true });
});

app.listen(process.env.PORT || 3000);
const MEM = "members.json";
app.get("/members", (req, res) => {
  const leader = req.headers["x-pass"] === PASS;
  res.json(read(MEM).map((m) => leader ? m : { ...m, gid: undefined }));
});
app.post("/members", auth, (req, res) => {
  main: String(b.main || "").trim().slice(0, 80),
    lead: !!b.lead,
  support: num(b.support, 300), power: num(b.power, 1e9),
    hyper: num(b.hyper, 999), srank: ["S", "S+", "SS"].includes(b.srank) ? b.srank : "", sscore: num(b.sscore, 1e9),
  const b = req.body, gid = clean(b.gid), name = clean(b.name);
  if (!gid || !name) return res.status(400).end();
  const num = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));
  const rec = {
    k: b.k || String(Date.now()), gid, name, game: clean(b.game),
    level: num(b.level, 100) || 1,
    rank: ["S", "S+", "SS", "SS+"].includes(b.rank) ? b.rank : "S",
    support: num(b.support, 300), power: num(b.power, 1e9),
    main: String(b.main || "").trim().slice(0, 80),
  };
  const m = read(MEM);
  const i = m.findIndex((x) => x.k === rec.k);
  if (i >= 0) m[i] = rec;
  else {
    if (m.length >= 20) return res.status(400).json({ error: "full" });
    if (m.some((x) => x.gid === gid)) return res.status(409).json({ error: "dup" });
    m.push(rec);
  }
  fs.writeFileSync(MEM, JSON.stringify(m));
  res.json({ ok: true });
});
app.post("/members/delete", auth, (req, res) => {
  fs.writeFileSync(MEM, JSON.stringify(read(MEM).filter((x) => x.k !== req.body.k)));
  res.json({ ok: true });
});
app.use(express.json({ limit: "3mb" }));
const nRead = async () => typeof col !== "undefined" ? read("news") : read("news.json");
const nWrite = async (d) => typeof col !== "undefined" ? write("news", d) : fs.writeFileSync("news.json", JSON.stringify(d));

app.get("/news", async (req, res) => {
  try { res.json((await nRead()).slice().reverse()); } catch (e) { res.status(500).end(); }
});

app.post("/news", auth, async (req, res) => {
  try {
    const b = req.body;
    const title = String(b.title || "").trim().slice(0, 100);
    const text = String(b.text || "").trim().slice(0, 1000);
    const img = String(b.img || "");
    if (!title) return res.status(400).end();
    if (img && (!img.startsWith("data:image/") || img.length > 700000)) return res.status(400).end();
    const n = await nRead();
    n.push({ id: String(Date.now()), kind: b.kind === "event" ? "event" : "news", title, text, img, t: Date.now() });
    await nWrite(n.slice(-30));
    res.json({ ok: true });
  } catch (e) { res.status(500).end(); }
});

app.post("/news/delete", auth, async (req, res) => {
  try { await nWrite((await nRead()).filter((x) => x.id !== req.body.id)); res.json({ ok: true }); }
  catch (e) { res.status(500).end(); }
});
const nRead = async () => typeof col !== "undefined" ? read("news") : read("news.json");
const nWrite = async (d) => typeof col !== "undefined" ? write("news", d) : fs.writeFileSync("news.json", JSON.stringify(d));

app.get("/news", async (req, res) => {
  try { res.json((await nRead()).slice().reverse()); } catch (e) { res.status(500).end(); }
});

app.post("/news", auth, async (req, res) => {
  try {
    const b = req.body;
    const title = String(b.title || "").trim().slice(0, 100);
    const text = String(b.text || "").trim().slice(0, 1000);
    const img = String(b.img || "");
    if (!title) return res.status(400).end();
    if (img && (!img.startsWith("data:image/") || img.length > 700000)) return res.status(400).end();
    const n = await nRead();
    n.push({ id: String(Date.now()), kind: b.kind === "event" ? "event" : "news", title, text, img, t: Date.now() });
    await nWrite(n.slice(-30));
    res.json({ ok: true });
  } catch (e) { res.status(500).end(); }
});

app.post("/news/delete", auth, async (req, res) => {
  try { await nWrite((await nRead()).filter((x) => x.id !== req.body.id)); res.json({ ok: true }); }
  catch (e) { res.status(500).end(); }
});
