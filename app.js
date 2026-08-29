
const plants = [{"name": "Madagascar Periwinkle (Vinca)", "botanical": "Catharanthus roseus", "confidence": "High", "water": "When top 2\u20133 cm soil is dry", "sun": "4\u20136 h sun / bright light", "care": "Deadhead lightly; avoid waterlogging.", "issue": "Generally healthy in close-ups.", "photo": "IMG_0243.jpeg"}, {"name": "Pink Rain Lily", "botanical": "Zephyranthes sp.", "confidence": "High", "water": "Moderate; keep lightly moist during active growth", "sun": "4\u20136 h sun", "care": "Allow foliage to remain after flowering.", "issue": "Flower appears healthy.", "photo": "IMG_0234.jpeg"}, {"name": "Mango", "botanical": "Mangifera indica", "confidence": "Medium\u2013High", "water": "Deep watering after upper soil dries", "sun": "6+ h sun", "care": "Container trees benefit from pruning and periodic feeding.", "issue": "Some leaves show stress/damage; monitor new growth.", "photo": "IMG_0239.jpeg"}, {"name": "Curry Leaf", "botanical": "Murraya koenigii", "confidence": "Medium", "water": "Water after surface dries", "sun": "5\u20136+ h sun", "care": "Pinch tips for branching; ensure drainage.", "issue": "Monitor leaf colour and pests.", "photo": "IMG_0237.jpeg"}, {"name": "Mint", "botanical": "Mentha sp.", "confidence": "High", "water": "Keep evenly moist, not soggy", "sun": "Morning sun / partial shade", "care": "Frequent harvesting encourages fresh shoots.", "issue": "Looks actively growing; remove dry stems.", "photo": "IMG_0238.jpeg"}, {"name": "Citrus", "botanical": "Citrus sp.", "confidence": "Medium", "water": "Deep watering; allow top layer to dry", "sun": "6+ h sun", "care": "Use well-draining mix; feed periodically.", "issue": "Several leaves show pale stippling; inspect undersides for mites/thrips.", "photo": "IMG_0236.jpeg"}];
let logs = JSON.parse(localStorage.getItem('gardenLogs')||'[]');
let tasks = JSON.parse(localStorage.getItem('gardenTasks')||'[]');

function save(){localStorage.setItem('gardenLogs',JSON.stringify(logs));localStorage.setItem('gardenTasks',JSON.stringify(tasks));}
function card(p,i){return `<article class="card">
<img src="images/${p.photo}" alt="${p.name}">
<div class="pad"><span class="badge">${p.confidence} confidence</span>
<h3>${p.name}</h3><div class="latin">${p.botanical}</div>
<p><b>☀️ Light:</b> ${p.sun}</p><p><b>💧 Water:</b> ${p.water}</p>
<p><b>🌿 Care:</b> ${p.care}</p><p><b>🔎 Observation:</b> ${p.issue}</p>
<button onclick="addTask('${p.name.replaceAll("'","")}')">Add care task</button></div></article>`}
function renderPlants(q=''){document.querySelector('#plants').innerHTML=plants.filter(p=>(p.name+p.botanical).toLowerCase().includes(q.toLowerCase())).map(card).join('')}
function addTask(name){let t=prompt('Care task for '+name,'Check soil moisture'); if(!t)return; let d=prompt('Due date (YYYY-MM-DD)',new Date().toISOString().slice(0,10));tasks.push({name,t,d,done:false});save();renderTasks()}
function renderTasks(){let e=document.querySelector('#tasks');e.innerHTML=tasks.length?tasks.map((x,i)=>`<div class="task ${x.done?'done':''}"><input type=checkbox ${x.done?'checked':''} onchange="toggleTask(${i})"><div><b>${x.name}</b><br>${x.t}<small>${x.d||''}</small></div><button class=ghost onclick="delTask(${i})">×</button></div>`).join(''):'<p class=muted>No care tasks yet.</p>'}
function toggleTask(i){tasks[i].done=!tasks[i].done;save();renderTasks()} function delTask(i){tasks.splice(i,1);save();renderTasks()}
function addLog(){let plant=document.querySelector('#logPlant').value, note=document.querySelector('#logNote').value.trim();if(!note)return;logs.unshift({plant,note,at:new Date().toLocaleString()});save();document.querySelector('#logNote').value='';renderLogs()}
function renderLogs(){document.querySelector('#logs').innerHTML=logs.length?logs.map(x=>`<div class=log><b>${x.plant}</b><small>${x.at}</small><p>${x.note}</p></div>`).join(''):'<p class=muted>No observations recorded.</p>'}
function show(tab){document.querySelectorAll('main>section').forEach(x=>x.hidden=true);document.querySelector('#'+tab).hidden=false;document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.tab==tab))}
window.addEventListener('load',()=>{renderPlants();renderTasks();renderLogs();document.querySelector('#logPlant').innerHTML=plants.map(p=>`<option>${p.name}</option>`).join('');document.querySelector('#search').oninput=e=>renderPlants(e.target.value);document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.tab));show('home');});



// ---- Live camera + zero-shot object detection ----
const LIVE_LABELS = [
  'banana plant',
  'dragon fruit cactus',
  'mango tree',
  'curry leaf plant',
  'mint plant',
  'citrus plant',
  'Madagascar periwinkle flower',
  'pink rain lily'
];

let stream = null;
let facingMode = 'environment';
let detector = null;
let detectorLoading = false;
let detecting = false;
let liveTimer = null;
let trackSeq = 1;
let tracks = [];

const videoEl = document.querySelector('#video');
const overlayEl = document.querySelector('#overlay');
const statusEl = document.querySelector('#cameraStatus');

function setStatus(t){ if(statusEl) statusEl.textContent=t; }

function resizeOverlay(){
  if(!videoEl?.videoWidth) return;
  overlayEl.width = videoEl.videoWidth;
  overlayEl.height = videoEl.videoHeight;
}

async function loadDetector(){
  if(detector || detectorLoading) return detector;
  detectorLoading = true;
  setStatus('Loading plant detector… first load may take several minutes');
  try{
    const { pipeline } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2');
    detector = await pipeline('zero-shot-object-detection', 'Xenova/owlvit-base-patch32', { device:'wasm' });
    setStatus('Detector ready');
    return detector;
  }catch(err){
    console.error(err);
    setStatus('Detector could not load. Check internet, then retry.');
    throw err;
  }finally{ detectorLoading=false; }
}

async function startCamera(){
  const warn=document.querySelector('#secureWarning');
  if(!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    const msg = location.protocol==='file:'
      ? 'Camera access is blocked because this PWA is opened directly from a downloaded file. iPhone/Android browsers require HTTPS (or localhost) for live camera access. Upload this folder to GitHub Pages, Netlify, Vercel, or another HTTPS web host, then open that HTTPS link.'
      : 'Camera access requires a secure HTTPS page and browser camera permission.';
    if(warn){warn.hidden=false;warn.textContent=msg}
    setStatus('Camera unavailable: HTTPS is required');
    alert(msg);
    return;
  }
  try{
    if(warn) warn.hidden=true;
    if(stream) stream.getTracks().forEach(t=>t.stop());
    stream = await navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:facingMode}, width:{ideal:1280}, height:{ideal:720}},
      audio:false
    });
    videoEl.srcObject=stream;
    await videoEl.play();
    resizeOverlay();
    setStatus('Camera live — tap “Load AI detector” for plant labels');
  }catch(e){
    console.error(e);
    const m = e.name==='NotAllowedError'
      ? 'Camera permission was denied. Allow Camera access for this site in browser settings, then try again.'
      : 'Camera error: '+(e.message||e);
    setStatus(m);
    alert(m);
  }
}


async function enableDetector(){
  if(!stream){
    setStatus('Start the camera first');
    return;
  }
  try{
    await loadDetector();
    beginLoop();
  }catch(e){}
}

function stopCamera(){
  clearTimeout(liveTimer); liveTimer=null; detecting=false;
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  const ctx=overlayEl.getContext('2d');ctx.clearRect(0,0,overlayEl.width,overlayEl.height);
  setStatus('Camera stopped');
}

async function switchCamera(){
  facingMode = facingMode==='environment'?'user':'environment';
  await startCamera();
}

function iou(a,b){
  const x1=Math.max(a.xmin,b.xmin), y1=Math.max(a.ymin,b.ymin), x2=Math.min(a.xmax,b.xmax), y2=Math.min(a.ymax,b.ymax);
  const inter=Math.max(0,x2-x1)*Math.max(0,y2-y1);
  const aa=(a.xmax-a.xmin)*(a.ymax-a.ymin), bb=(b.xmax-b.xmin)*(b.ymax-b.ymin);
  return inter/(aa+bb-inter+1e-6);
}

function stabilize(dets){
  const next=[];
  for(const d of dets){
    let best=null, score=0;
    for(const t of tracks){
      if(t.label===d.label){
        const s=iou(t.box,d.box);
        if(s>score){score=s;best=t}
      }
    }
    if(best && score>0.15){
      const a=.65,b=.35;
      d.box={
        xmin:a*best.box.xmin+b*d.box.xmin, ymin:a*best.box.ymin+b*d.box.ymin,
        xmax:a*best.box.xmax+b*d.box.xmax, ymax:a*best.box.ymax+b*d.box.ymax
      };
      d.id=best.id;
    } else d.id=trackSeq++;
    next.push(d);
  }
  tracks=next;
  return next;
}

function drawDetections(dets){
  resizeOverlay();
  const ctx=overlayEl.getContext('2d');
  ctx.clearRect(0,0,overlayEl.width,overlayEl.height);
  ctx.lineWidth=Math.max(3,overlayEl.width/250);
  ctx.font=`${Math.max(16,overlayEl.width/42)}px system-ui`;
  for(const d of dets){
    const b=d.box;
    const w=b.xmax-b.xmin,h=b.ymax-b.ymin;
    ctx.strokeStyle='#42ff88';
    ctx.fillStyle='rgba(20,35,25,.72)';
    ctx.strokeRect(b.xmin,b.ymin,w,h);
    const label=`${d.label} ${(d.score*100).toFixed(0)}%`;
    const tw=ctx.measureText(label).width+16, th=Math.max(26,overlayEl.width/32);
    ctx.fillRect(b.xmin,Math.max(0,b.ymin-th),tw,th);
    ctx.fillStyle='#fff';
    ctx.fillText(label,b.xmin+8,Math.max(20,b.ymin-7));
  }
  setStatus(dets.length?`${dets.length} plant region${dets.length>1?'s':''} tracked`:'Scanning… no confident plant match');
}

async function detectFrame(){
  if(!detector || !stream || detecting || videoEl.readyState<2) return;
  detecting=true;
  try{
    const c=document.createElement('canvas');
    const maxW=640;
    const scale=Math.min(1,maxW/videoEl.videoWidth);
    c.width=Math.round(videoEl.videoWidth*scale);
    c.height=Math.round(videoEl.videoHeight*scale);
    c.getContext('2d').drawImage(videoEl,0,0,c.width,c.height);
    const dataUrl=c.toDataURL('image/jpeg',0.78);
    let raw = await detector(dataUrl, LIVE_LABELS, { threshold:0.12 });
    raw = Array.isArray(raw) ? raw : [];
    const sx=videoEl.videoWidth/c.width, sy=videoEl.videoHeight/c.height;
    const dets=raw
      .filter(x=>x.score>=0.12 && x.box)
      .slice(0,8)
      .map(x=>({
        label:x.label, score:x.score,
        box:{xmin:x.box.xmin*sx,ymin:x.box.ymin*sy,xmax:x.box.xmax*sx,ymax:x.box.ymax*sy}
      }));
    drawDetections(stabilize(dets));
  }catch(e){
    console.error(e);
    setStatus('Detection error — retrying');
  }finally{detecting=false}
}

function beginLoop(){
  clearTimeout(liveTimer);
  const tick=async()=>{ await detectFrame(); if(stream) liveTimer=setTimeout(tick,1200); };
  tick();
}

document.querySelector('#startCamera')?.addEventListener('click',startCamera);
document.querySelector('#loadDetector')?.addEventListener('click',enableDetector);
document.querySelector('#stopCamera')?.addEventListener('click',stopCamera);
document.querySelector('#switchCamera')?.addEventListener('click',switchCamera);
document.querySelector('#labelChips').innerHTML=LIVE_LABELS.map(x=>`<span class="chip">${x}</span>`).join('');
videoEl?.addEventListener('loadedmetadata',resizeOverlay);
window.addEventListener('resize',resizeOverlay);

if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

document.addEventListener('DOMContentLoaded',()=>{
  const warn=document.querySelector('#secureWarning');
  if((!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) && warn){
    warn.hidden=false;
    warn.textContent = location.protocol==='file:'
      ? 'Live camera cannot run from a downloaded index.html file. Deploy this folder on an HTTPS host first.'
      : 'Live camera needs HTTPS and camera permission.';
  }
});
