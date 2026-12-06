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
<script>
/* ربط الدخول وطلبات الانضمام بسيرفر Render */
const API='https://jaber-momoshiki.onrender.com';
async function api(path,opt){const r=await fetch(API+path,opt);if(!r.ok)throw new Error(r.status);return r.json()}
function hdr(){return {'Content-Type':'application/json','x-pass':(session&&session.pass)||''}}
async function gSubmit(e){e.preventDefault();
 const name=gName.value.trim(),id=gId.value.trim();
 if(!name||!id)return gSay('اكتب اسم العضو والـ Game ID');
 gSay('جاري الاتصال بالسيرفر... قد يستغرق دقيقة');
 try{
  const r=await api('/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,gameId:id})});
  const s=r.status;
  if(s==='leader'){session={role:'leader',name:LEADER_NAME,id:'leader',pass:id};put(SES,session);return enter()}
  if(s==='approved'){session={role:'member',name:r.name||name,id};put(SES,session);return enter()}
  gSay({denied:'كلمة سر القائد غير صحيحة',mismatch:'الاسم لا يطابق الـ ID المسجل',new:'تم تسجيل طلبك، بانتظار موافقة القائد',pending:'طلبك بانتظار موافقة القائد',rejected:'تم رفض طلبك'}[s]||'حدث خطأ');
 }catch(err){gSay('تعذر الاتصال بالسيرفر، حاول بعد قليل')}}
async function updBadge(){if(!isLeader())return;try{const d=await api('/requests',{headers:hdr()});const n=d.filter(r=>r.status==='pending').length;reqBadge.textContent=n?'('+n+')':''}catch(e){}}
async function renderReqs(){reqList.innerHTML='<div class="empty">جاري التحميل...</div>';
 try{requests=await api('/requests',{headers:hdr()})}catch(e){reqList.innerHTML='<div class="empty">تعذر تحميل الطلبات</div>';return}
 const L={pending:'بانتظار',approved:'مقبول',rejected:'مرفوض'};
 reqList.innerHTML=requests.length?requests.map((r,i)=>`<div class="item"><div class="body"><b>${escapeHtml(r.name)}</b><small>ID: ${escapeHtml(r.id)} • ${L[r.status]}</small></div>${r.status!=='approved'?`<button class="goldbtn" onclick="setReq(${i},'approved')">قبول</button>`:''}${r.status!=='rejected'?`<button class="del" onclick="setReq(${i},'rejected')">رفض</button>`:''}</div>`).join(''):'<div class="empty">لا توجد طلبات</div>'}
function openReqs(){renderReqs();reqDialog.showModal()}
async function setReq(i,st){try{await api('/decide',{method:'POST',headers:hdr(),body:JSON.stringify({id:requests[i].id,status:st})})}catch(e){return alert('تعذر الحفظ')}renderReqs();updBadge()}
(async()=>{if(!session)return;
 if(isLeader()&&!session.pass){try{localStorage.removeItem(SES)}catch(e){}return location.reload()}
 if(isLeader())return updBadge();
 try{const r=await api('/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:session.name,gameId:session.id})});
  if(r.status==='approved'){if(gate.classList.contains('hide')===false)enter()}else{try{localStorage.removeItem(SES)}catch(e){}location.reload()}}catch(e){}})();
</script>
