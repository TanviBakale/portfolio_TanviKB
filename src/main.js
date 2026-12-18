import './style.css';

/* ================= EDIT HERE ================= */
const SPEECH = [
  "Hi, I'm Tanvi Bakale, a full stack developer from Wardha.",
  "I build web apps with React and Node, add AI where it helps, and ship them online.",
  "My smart solar monitoring system was a finalist at L and T TECHgium.",
  "Take a look around, and let's build something together."
];
const SKILLS = {
  "Frontend":["JavaScript","React.js","Tailwind CSS","HTML","CSS","Flutter"],
  "Backend":["Node.js","Express.js","FastAPI","Flask","REST APIs"],
  "Databases":["MongoDB","MongoDB Atlas","PostgreSQL","MySQL","Firebase"],
  "Tools and cloud":["Git","GitHub","Netlify","Render","AWS IoT Core","MQTT"],
  "AI and ML":["Machine Learning","RAG","LLMs","OpenCV","YOLOv8","Scikit-learn"],
  "Languages":["Python","JavaScript","SQL"]
};
const TICKER = ["Express.js","FastAPI","MongoDB","PostgreSQL","Firebase","Flutter","AWS IoT Core","RAG","YOLOv8","OpenCV","Python","React.js","Node.js","MQTT"];

/* ================= RENDER ================= */
document.getElementById('yr').textContent = new Date().getFullYear();
const t = TICKER.join(' · ') + ' · ';
document.getElementById('tickerTxt').textContent = t + t + t + t;
document.getElementById('skillList').innerHTML = Object.entries(SKILLS).map(([k,v]) =>
  `<div class="skill-row"><h4>${k}</h4><div class="tags">${v.map(s=>`<span class="pill">${s}</span>`).join('')}</div></div>`).join('');

/* missing photo -> dashed placeholder instead of a broken icon */
document.querySelectorAll('.ph img').forEach(img => {
  const mark = () => img.parentElement.classList.add('missing');
  img.addEventListener('error', mark);
  if (img.complete && img.naturalWidth === 0) mark();
});

/* scroll reveal */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }), {threshold:.12});
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

/* dark mode */
const root = document.documentElement, themeBtn = document.getElementById('themeBtn');
function setTheme(m){ root.dataset.theme = m; themeBtn.textContent = m === 'dark' ? '☀️' : '🌙'; try{localStorage.setItem('theme',m)}catch(e){} }
let saved = null; try{ saved = localStorage.getItem('theme') }catch(e){}
setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
themeBtn.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

/* ================= INTRO: female voice + talking avatar ================= */
const intro = document.getElementById('intro'), cap = document.getElementById('caption'),
      playBtn = document.getElementById('playBtn'), sub = document.getElementById('subline'),
      note = document.getElementById('voiceNote');
let voice = null, running = false, token = 0;
const synth = window.speechSynthesis;

function pickVoice(){
  if (!synth) return;
  const vs = synth.getVoices(); if (!vs.length) return;
  const femaleHint = /(female|zira|samantha|heera|neerja|veena|aria|jenny|susan|hazel|karen|moira|tessa|fiona|victoria|google uk english female|google us english)/i;
  const maleHint = /(male|david|mark|ravi|rishi|george|james|daniel|alex)\b/i;
  const score = v => {
    let s = 0;
    if (/en[-_]IN/i.test(v.lang)) s += 4; else if (/^en/i.test(v.lang)) s += 2;
    if (femaleHint.test(v.name) && !/\bmale\b/i.test(v.name)) s += 5;
    if (maleHint.test(v.name) && !femaleHint.test(v.name)) s -= 6;
    if (/natural|online/i.test(v.name)) s += 1;
    return s;
  };
  voice = vs.slice().sort((a,b) => score(b)-score(a))[0];
}
if (synth){ pickVoice(); synth.onvoiceschanged = pickVoice; }

function endIntro(){
  token++; running = false;
  if (synth) synth.cancel();
  intro.classList.remove('speaking','talking');
  intro.classList.add('gone');
  document.body.classList.remove('locked');
  window.scrollTo(0,0);
}
function speakLine(i, my){
  if (my !== token) return;
  if (i >= SPEECH.length){ setTimeout(() => { if (my === token) endIntro(); }, 700); return; }
  cap.textContent = SPEECH[i];
  const u = new SpeechSynthesisUtterance(SPEECH[i]);
  if (voice){ u.voice = voice; u.lang = voice.lang; }
  u.rate = .98; u.pitch = 1.15;
  u.onstart = () => intro.classList.add('talking');
  u.onend   = () => { intro.classList.remove('talking'); speakLine(i+1, my); };
  u.onerror = () => { intro.classList.remove('talking'); speakLine(i+1, my); };
  synth.speak(u);
}
function playIntro(){
  if (running) return;
  token++; const my = token; running = true;
  intro.classList.remove('gone'); document.body.classList.add('locked');
  intro.classList.add('speaking'); playBtn.style.display = 'none'; sub.textContent = 'Listen in…';
  if (!synth){ // no speech support: show captions on a timer
    let i = 0; const tick = () => { if (my!==token) return; if (i>=SPEECH.length) return endIntro(); cap.textContent = SPEECH[i++]; intro.classList.add('talking'); setTimeout(()=>{intro.classList.remove('talking'); tick()}, 3200); };
    return tick();
  }
  synth.cancel(); pickVoice();
  note.textContent = voice ? 'Voice: ' + voice.name : '';
  speakLine(0, my);
}
playBtn.onclick = playIntro;
document.getElementById('skip').onclick = endIntro;
document.getElementById('replayBtn').onclick = () => {
  window.scrollTo(0,0); cap.textContent=''; sub.textContent='Press play to hear my intro.';
  playBtn.style.display=''; intro.classList.remove('speaking','talking'); intro.classList.remove('gone');
  document.body.classList.add('locked'); running = false;
};
