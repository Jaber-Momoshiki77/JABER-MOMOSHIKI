const express = require("express");
const cors = require("cors");
const fs = require("fs");
const app = express();
app.use(cors());
app.use(express.json({ limit: "3mb" }));

const FILE = "requests.json";
const CHAT = "chat.json";
const MEM = "members.json";
const NEWS = "news.json";
const PASS = process.env.ADMIN_PASS || "change-me";
const LEADER = "jaber momoshiki";
const read = (f) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : [];
const write = (f, d) => fs.writeFileSync(f, JSON.stringify(d));
const clean = (s) => String(s || "").trim().slice(0, 40);
const num = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));
const auth = (req, res, next) =>
  req.headers["x-pass"] === PASS ? next() : res.status(401).end();

app.get("/", (req, res) => res.send("Server works"));

app.post("/login", (req, res) => {
  const name = clean(req.body.name), id = clean(req.body.gameId);
  if (!name || !id) return res.status(400).json({ error: "missing" });
  if (name.toLowerCase() === LEADER)
    return res.json({ status: id === PASS ? "leader" : "denied" });
  const d = read(FILE);
  const r = d.find((x) => x.id === id);
  if (!r) {
    d.push({ id, name, status: "approved" });
    write(FILE, d);
    return res.json({ status: "approved", name });
  }
  if (r.name.toLowerCase() !== name.toLowerCase())
    return res.json({ status: "mismatch" });
  res.json({ status: r.status, name: r.name });
});

app.get("/requests", auth, (req, res) => res.json(read(FILE)));

app.post("/decide", auth, (req, res) => {
  const d = read(FILE);
  const r = d.find((x) => x.id === req.body.id);
  if (r && ["approved", "rejected"].includes(req.body.status))
    r.status = req.body.status;
  write(FILE, d);
  res.json({ ok: true });
});

app.get("/chat", (req, res) => res.json(read(CHAT).slice(-50)));

app.post("/chat", (req, res) => {
  const text = String(req.body.text || "").trim().slice(0, 300);
  const name = clean(req.body.name), id = clean(req.body.id);
  if (!text || !name) return res.status(400).end();
  const leader = req.headers["x-pass"] === PASS;
  const ok = leader || read(FILE).some((r) =>
    r.id === id && r.status === "approved" &&
    r.name.toLowerCase() === name.toLowerCase());
  if (!ok) return res.status(403).end();
  const c = read(CHAT);
  c.push({ name, text, t: Date.now() });
  write(CHAT, c.slice(-100));
  res.json({ ok: true });
});

app.get("/members", (req, res) => {
  const leader = req.headers["x-pass"] === PASS;
  res.json(read(MEM).map((m) => leader ? m : { ...m, gid: undefined }));
});

app.post("/members", auth, (req, res) => {
  const b = req.body, gid = clean(b.gid), name = clean(b.name);
  if (!gid || !name) return res.status(400).end();
  const rec = {
    k: b.k || String(Date.now()),
    gid,
    name,
    game: clean(b.game),
    level: num(b.level, 100) || 1,
    rank: ["S", "S+", "SS", "SS+"].includes(b.rank) ? b.rank : "S",
    hyper: num(b.hyper, 999),
    srank: ["S", "S+", "SS"].includes(b.srank) ? b.srank : "",
    sscore: num(b.sscore, 1e9),
    support: num(b.support, 300),
    power: num(b.power, 1e9),
    main: String(b.main || "").trim().slice(0, 80),
    lead: !!b.lead,
  };
  const m = read(MEM);
  const i = m.findIndex((x) => x.k === rec.k);
  if (i >= 0) m[i] = rec;
  else {
    if (m.length >= 20) return res.status(400).json({ error: "full" });
    if (m.some((x) => x.gid === gid)) return res.status(409).json({ error: "dup" });
    m.push(rec);
  }
  write(MEM, m);
  res.json({ ok: true });
});

app.post("/members/delete", auth, (req, res) => {
  write(MEM, read(MEM).filter((x) => x.k !== req.body.k));
  res.json({ ok: true });
});

app.get("/news", (req, res) => res.json(read(NEWS).slice().reverse()));

app.post("/news", auth, (req, res) => {
  const b = req.body;
  const title = String(b.title || "").trim().slice(0, 100);
  const text = String(b.text || "").trim().slice(0, 1000);
  const img = String(b.img || "");
  if (!title) return res.status(400).end();
  if (img && (!img.startsWith("data:image/") || img.length > 700000))
    return res.status(400).end();
  const n = read(NEWS);
  n.push({
    id: String(Date.now()),
    kind: b.kind === "event" ? "event" : "news",
    title, text, img, t: Date.now(),
  });
  write(NEWS, n.slice(-30));
  res.json({ ok: true });
});
app.post("/news/delete", auth, (req, res) => {
  write(NEWS, read(NEWS).filter((x) => x.id !== req.body.id));
  res.json({ ok: true });
});

// ===== القواعد =====
const fsR = require("fs"), pathR = require("path");
const RULESF = pathR.join(__dirname, "rules.json");

app.get("/rules", (req, res) => {
  try { res.json(JSON.parse(fsR.readFileSync(RULESF, "utf8"))); }
  catch (e) { res.json({}); }
});

app.post("/rules", auth, (req, res) => {
  const b = req.body || {};
  const t = (v, n) => String(v || "").slice(0, n);
  let old = {};
  try { old = JSON.parse(fsR.readFileSync(RULESF, "utf8")); } catch (e) {}
  const d = {
    rules: t(b.rules, 6000),
    guide: t(b.guide, 6000),
    faq: t(b.faq, 4000),
    ver: b.reset ? String(Date.now()) : String(old.ver || "1"),
  };
  fsR.writeFileSync(RULESF, JSON.stringify(d));
  res.json({ ok: true, ver: d.ver });
});
const PTS = String(MEM).replace(/[^\/\\]*$/, "points.json");
const rdP = () => { try { return read(PTS) || []; } catch (e) { return []; } };
const day = (o = 0) => new Date(Date.now() + 3*3600e3 - o*864e5).toISOString().slice(0, 10);

app.get("/points/:gid", (req, res) => {
  const r = rdP().find((x) => x.gid === req.params.gid) || { points: 0, streak: 0, last: "" };
  res.json({ points: r.points, streak: r.streak, last: r.last, can: r.last !== day() });
});
app.post("/claim", (req, res) => {
  const gid = clean(req.body.gid);
  if (!gid) return res.status(400).end();
  if (!read(MEM).some((x) => x.gid === gid)) return res.status(403).json({ error: "not_member" });
  const p = rdP();
  let r = p.find((x) => x.gid === gid);
  if (!r) { r = { gid, points: 0, last: "", streak: 0 }; p.push(r); }
  if (r.last === day()) return res.status(409).json({ error: "already" });
  r.streak = r.last === day(1) ? r.streak + 1 : 1;
  r.points = Math.min(1200, r.points + 100);
  r.last = day();
  write(PTS, p);
  res.json({ ok: true, points: r.points, streak: r.streak });
});
app.post("/grant", auth, (req, res) => {
  const gid = clean(req.body.gid);
  const n = Math.max(-1200, Math.min(1200, parseInt(req.body.points, 10) || 0));
  if (!gid || !n) return res.status(400).end();
  if (!read(MEM).some((x) => x.gid === gid)) return res.status(404).json({ error: "no_member" });
  const p = rdP();
  let r = p.find((x) => x.gid === gid);
  if (!r) { r = { gid, points: 0, last: "", streak: 0 }; p.push(r); }
  r.points = Math.max(0, Math.min(1200, r.points + n));
  write(PTS, p);
  res.json({ ok: true, points: r.points });
});
const CARDS = String(MEM).replace(/[^\/\\]*$/, "cards.json");
const RAR = ["UR","SSS","SS","S","A","B","C"];
const rdC = () => { try { return read(CARDS) || []; } catch (e) { return []; } };

app.get("/cards", (req, res) => {
  const g = clean(req.query.gid);
  res.json(rdC().map((c) => ({
    id: c.id, name: c.name, rarity: c.rarity, owner: c.owner || "", t: c.t,
    mine: !!g && c.og === g,
  })));
});

app.get("/cards/img/:id", (req, res) => {
  const c = rdC().find((x) => x.id === req.params.id);
  const m = c && /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(c.img || "");
  if (!m) return res.status(404).end();
  res.set("Content-Type", m[1]);
  res.set("Cache-Control", "public, max-age=86400");
  res.send(Buffer.from(m[2], "base64"));
});

app.post("/cards", (req, res) => {
  const b = req.body || {};
  const leader = req.headers["x-pass"] === PASS;
  let owner = "Jaber Momoshiki", og = "leader";
  if (!leader) {
    const gid = clean(b.gid);
    const m = gid && read(MEM).find((x) => x.gid === gid);
    if (!m) return res.status(403).json({ error: "not_member" });
    owner = m.name; og = gid;
  }
  const name = clean(b.name);
  const rarity = RAR.includes(b.rarity) ? b.rarity : "C";
  const img = String(b.img || "");
  if (!name || !img.startsWith("data:image/") || img.length > 700000) return res.status(400).end();
  const c = rdC();
  if (c.length >= 99) return res.status(400).json({ error: "full" });
  if (!leader && c.filter((x) => x.og === og).length >= 15) return res.status(400).json({ error: "limit" });
  c.push({ id: String(Date.now()), name, rarity, img, owner, og, t: Date.now() });
  write(CARDS, c);
  res.json({ ok: true });
});

app.post("/cards/delete", (req, res) => {
  const leader = req.headers["x-pass"] === PASS;
  const gid = clean(req.body.gid);
  const c = rdC();
  const t = c.find((x) => x.id === req.body.id);
  if (!t) return res.status(404).end();
  if (!leader && (!gid || t.og !== gid)) return res.status(403).end();
  write(CARDS, c.filter((x) => x.id !== t.id));
  res.json({ ok: true });
});
app.get("/music.m4a", (req, res) =>
  res.sendFile(require("path").join(__dirname, "RapDragonballsonGoku.m4a")));
app.listen(process.env.PORT || 3000);
