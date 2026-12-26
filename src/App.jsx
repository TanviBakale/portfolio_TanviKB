import { useEffect, useRef, useState } from 'react';

/* ================= EDIT HERE ================= */
const SPEECH = [
  { text: "Hello! I'm Tanvi Bakale, a full stack developer from Wardha." },
  { text: "I build web apps with React and Node, add AI where it helps, and ship them online." },
  {
    text: "My smart solar monitoring system was a finalist at L&T TECHgium.",
    say: "My smart solar monitoring system was a finalist at L and T, Tech-jee-um."
  },
  { text: "Thank you for visiting! Take a look around, and let's build something great together." }
];

const SKILLS = {
  "Frontend": ["JavaScript", "React.js", "Tailwind CSS", "HTML", "CSS", "Flutter"],
  "Backend": ["Node.js", "Express.js", "FastAPI", "Flask", "REST APIs"],
  "Databases": ["MongoDB", "MongoDB Atlas", "PostgreSQL", "MySQL", "Firebase"],
  "Tools and cloud": ["Git", "GitHub", "Netlify", "Render", "AWS IoT Core", "MQTT"],
  "AI and ML": ["Machine Learning", "RAG", "LLMs", "OpenCV", "YOLOv8", "Scikit-learn"],
  "Languages": ["Python", "JavaScript", "SQL"]
};

const TICKER = [
  "Express.js", "FastAPI", "MongoDB", "PostgreSQL", "Firebase", "Flutter",
  "AWS IoT Core", "RAG", "YOLOv8", "OpenCV", "Python", "React.js", "Node.js", "MQTT"
];

function PhotoSlot({ src, alt, className = '' }) {
  const [missing, setMissing] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setMissing(true);
    }
  }, []);

  return (
    <div
      className={`ph${className ? ` ${className}` : ''}${missing ? ' missing' : ''}`}
      data-name={src}
    >
      <img ref={imgRef} src={src} alt={alt} onError={() => setMissing(true)} />
    </div>
  );
}

function pickVoice() {
  const synth = window.speechSynthesis;
  if (!synth) return null;
  const vs = synth.getVoices();
  if (!vs.length) return null;

  // Strictly English voices only
  const englishVoices = vs.filter((v) => /^en([-_]|$)/i.test(v.lang));
  if (!englishVoices.length) return null;

  const topFemaleHint = /\b(neerja|ananya|kavya|aria|jenny|emma|ava|sonia|libby|natasha|clara|michelle|samantha)\b/i;
  const femaleHint = /(female|heera|veena|zira|susan|hazel|karen|moira|tessa|fiona|victoria|serena|kate|catherine|allison|stephanie|joanna|salli|ivy|kendra|kimberly|google uk english female|google us english)/i;
  const maleHint = /\b(male|man|boy|david|mark|ravi|rishi|prabhat|george|james|daniel|alex|liam|ryan|guy|christopher|eric|steffan|roger|william|sam|thomas|andrew|brian|connor|conrad|oliver|arthur|aaron|fred|ralph|albert|bruce|junior|benjamin|lucas|matthew|noah|henry|sebastian|wayne|mitchell|edward|martin|nicholas|peter|robert|stephen|paul|kevin|jason|richard|john|michael|charles|joseph|anthony|lee)\b/i;

  const isMale = (v) => maleHint.test(v.name) && !/female/i.test(v.name);
  const candidates = englishVoices.filter((v) => !isMale(v));
  const pool = candidates.length ? candidates : englishVoices;

  const score = (v) => {
    let s = 0;
    if (topFemaleHint.test(v.name)) s += 12;
    else if (femaleHint.test(v.name)) s += 8;
    if (/natural|expressive|neural|online|enhanced|premium/i.test(v.name)) s += 5;
    if (/en[-_]IN/i.test(v.lang)) s += 3;
    else if (/en[-_](GB|US)/i.test(v.lang)) s += 2;
    else s += 1;
    return s;
  };

  return pool.slice().sort((a, b) => score(b) - score(a))[0];
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
  } catch {
    // ignore storage errors
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [introGone, setIntroGone] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [talking, setTalking] = useState(false);
  const [playHidden, setPlayHidden] = useState(false);
  const [subline, setSubline] = useState('Press play to hear my intro.');
  const [caption, setCaption] = useState('');
  const [voiceNote, setVoiceNote] = useState('');

  const tokenRef = useRef(0);
  const runningRef = useRef(false);
  const voiceRef = useRef(null);
  const timeoutRef = useRef(null);

  /* dark mode */
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  /* body scroll lock while intro is visible */
  useEffect(() => {
    document.body.classList.toggle('locked', !introGone);
    return () => document.body.classList.remove('locked');
  }, [introGone]);

  /* scroll reveal */
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  /* speech synthesis voices */
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const update = () => {
      voiceRef.current = pickVoice();
    };
    update();
    synth.onvoiceschanged = update;
    return () => {
      tokenRef.current++;
      clearTimeout(timeoutRef.current);
      synth.cancel();
      synth.onvoiceschanged = null;
    };
  }, []);

  function endIntro() {
    tokenRef.current++;
    runningRef.current = false;
    clearTimeout(timeoutRef.current);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
    setTalking(false);
    setIntroGone(true);
    window.scrollTo(0, 0);
  }

  function speakLine(i, my) {
    if (my !== tokenRef.current) return;
    if (i >= SPEECH.length) {
      timeoutRef.current = setTimeout(() => {
        if (my === tokenRef.current) endIntro();
      }, 700);
      return;
    }
    const item = SPEECH[i];
    const displayText = typeof item === 'string' ? item : item.text;
    const spokenText = typeof item === 'string' ? item : (item.say || item.text);
    setCaption(displayText);
    const voice = voiceRef.current || pickVoice();
    if (voice) voiceRef.current = voice;
    const u = new SpeechSynthesisUtterance(spokenText);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else {
      u.lang = 'en-IN';
    }
    const isNatural = voice && /natural|expressive|neural|online|enhanced|premium|google|samantha/i.test(voice.name);
    u.volume = 1; // loud & clear
    u.rate = isNatural ? 0.96 : 0.95; // clear, articulate professional pace
    u.pitch = isNatural ? 1.06 : 1.12; // sweet, warm female tone
    u.onstart = () => setTalking(true);
    u.onend = () => {
      setTalking(false);
      timeoutRef.current = setTimeout(() => speakLine(i + 1, my), 180);
    };
    u.onerror = () => {
      setTalking(false);
      speakLine(i + 1, my);
    };
    window.speechSynthesis.speak(u);
  }

  function playIntro() {
    if (runningRef.current) return;
    tokenRef.current++;
    const my = tokenRef.current;
    runningRef.current = true;
    setIntroGone(false);
    setSpeaking(true);
    setPlayHidden(true);
    setSubline('Listen in…');

    const synth = window.speechSynthesis;
    if (!synth) {
      let i = 0;
      const tick = () => {
        if (my !== tokenRef.current) return;
        if (i >= SPEECH.length) return endIntro();
        const item = SPEECH[i++];
        setCaption(typeof item === 'string' ? item : item.text);
        setTalking(true);
        timeoutRef.current = setTimeout(() => {
          setTalking(false);
          tick();
        }, 3200);
      };
      tick();
      return;
    }
    synth.cancel();
    const startSpeech = () => {
      if (my !== tokenRef.current) return;
      voiceRef.current = pickVoice();
      setVoiceNote(voiceRef.current ? `Voice: ${voiceRef.current.name} (${voiceRef.current.lang})` : 'Voice: English (default)');
      speakLine(0, my);
    };
    // Brief delay after cancel() so the first word isn't clipped in Chrome/Edge
    timeoutRef.current = setTimeout(startSpeech, 80);
  }

  function replayIntro() {
    tokenRef.current++;
    clearTimeout(timeoutRef.current);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    window.scrollTo(0, 0);
    setCaption('');
    setSubline('Press play to hear my intro.');
    setVoiceNote('');
    setPlayHidden(false);
    setSpeaking(false);
    setTalking(false);
    setIntroGone(false);
    runningRef.current = false;
  }

  const tickerText = (TICKER.join(' · ') + ' · ').repeat(4);
  const introClasses = [
    introGone ? 'gone' : '',
    speaking ? 'speaking' : '',
    talking ? 'talking' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {/* ================= INTRO SCREEN ================= */}
      <div id="intro" className={introClasses}>
        {/* Animated cartoon girl (pure SVG, mouth moves while voice speaks) */}
        <svg
          id="girl"
          viewBox="0 0 260 300"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Animated avatar of Tanvi"
        >
          <g className="bob">
            {/* back hair */}
            <path d="M62 120 C52 60 90 28 130 28 C170 28 208 60 198 120 C200 175 214 215 196 250 L64 250 C46 215 60 175 62 120Z" fill="#1d1208" />
            {/* neck + body */}
            <rect x="112" y="178" width="36" height="40" rx="12" fill="#c98f66" />
            <path d="M40 300 C42 238 80 214 130 214 C180 214 218 238 220 300Z" fill="#23365a" />
            <path d="M130 214 L104 232 L130 300 L156 232Z" fill="#f2f4f2" />
            <path d="M130 214 L112 224 L130 252Z" fill="#c98f66" />
            <path d="M130 214 L148 224 L130 252Z" fill="#c98f66" />
            <path d="M104 232 L90 300 L130 300Z M156 232 L170 300 L130 300Z" fill="#1c2c4a" />
            {/* waving hand */}
            <g className="wave">
              <ellipse cx="226" cy="236" rx="14" ry="18" fill="#c98f66" />
              <rect x="212" y="248" width="28" height="30" rx="10" fill="#23365a" />
            </g>
            {/* face */}
            <ellipse cx="130" cy="120" rx="58" ry="66" fill="#d9a077" />
            {/* ears */}
            <ellipse cx="72" cy="126" rx="8" ry="12" fill="#d9a077" />
            <ellipse cx="188" cy="126" rx="8" ry="12" fill="#d9a077" />
            {/* hair front / parting */}
            <path d="M70 108 C74 58 104 44 130 46 C158 44 188 60 190 108 C176 84 152 70 130 68 C108 70 84 84 70 108Z" fill="#1d1208" />
            {/* eyebrows */}
            <path d="M92 98 q14-8 28 0" stroke="#1d1208" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M140 98 q14-8 28 0" stroke="#1d1208" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* eyes */}
            <g className="blink">
              <ellipse cx="106" cy="118" rx="9" ry="11" fill="#fff" />
              <circle cx="107" cy="119" r="6" fill="#2b1a0c" />
              <circle cx="109" cy="116" r="2" fill="#fff" />
            </g>
            <g className="blink">
              <ellipse cx="154" cy="118" rx="9" ry="11" fill="#fff" />
              <circle cx="155" cy="119" r="6" fill="#2b1a0c" />
              <circle cx="157" cy="116" r="2" fill="#fff" />
            </g>
            {/* nose + bindi-free cheeks */}
            <path d="M130 124 q-4 14 2 16" stroke="#b97b55" strokeWidth="3" fill="none" strokeLinecap="round" />
            <circle cx="94" cy="144" r="9" fill="#e58f7a" opacity=".35" />
            <circle cx="166" cy="144" r="9" fill="#e58f7a" opacity=".35" />
            {/* mouth */}
            <path className="mouth-closed" d="M114 152 q16 12 32 0" stroke="#8a2f3a" strokeWidth="4" fill="none" strokeLinecap="round" />
            <g className="mouth-open">
              <ellipse cx="130" cy="154" rx="14" ry="10" fill="#6d1f2c" />
              <ellipse cx="130" cy="159" rx="8" ry="4" fill="#e0707f" />
            </g>
            {/* glasses */}
            <g stroke="#1c2a06" strokeWidth="3" fill="none">
              <rect x="88" y="104" width="38" height="30" rx="13" />
              <rect x="134" y="104" width="38" height="30" rx="13" />
              <path d="M126 118 h8" />
            </g>
          </g>
        </svg>
        <h1>Hi, I’m Tanvi.</h1>
        <div className="sub serif" id="subline">{subline}</div>
        <div id="bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
        <div id="caption" aria-live="polite">{caption}</div>
        {!playHidden && (
          <button className="btn" id="playBtn" onClick={playIntro}>▶ Play intro</button>
        )}
        <button id="skip" onClick={endIntro}>Skip to portfolio</button>
        <div id="voiceNote">{voiceNote}</div>
      </div>

      {/* ================= NAV ================= */}
      <nav>
        <div className="wrap">
          <a className="logo" href="#hero">Tanvi Bakale</a>
          <ul>
            <li><a href="#about">About</a></li>
            <li><a href="#skills">Skills</a></li>
            <li><a href="#work">Work</a></li>
            <li><a href="#education">Education</a></li>
            <li><a href="#achievements">Achievements</a></li>
            <li><a href="#contact">Contact</a></li>
          </ul>
          <div className="nav-r">
            <button
              className="btn"
              id="themeBtn"
              aria-label="Toggle dark mode"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <button className="btn lime" id="replayBtn" onClick={replayIntro}>Replay intro</button>
          </div>
        </div>
      </nav>

      {/* ================= HERO ================= */}
      <header id="hero">
        <div className="ghost" aria-hidden="true">TANVI</div>
        <div className="wrap">
          <div>
            <h1>Full Stack<br />Developer.</h1>
            <p>I build web apps with React and Node, add AI where it helps, and ship them online.</p>
            <div className="btns">
              <a className="btn dark" href="#work">See my work</a>
              <a className="btn lime" href="#contact">Let’s talk</a>
            </div>
          </div>
          <div className="arch">
            <PhotoSlot src="images/tanvi.jpg" alt="Tanvi Bakale" />
          </div>
        </div>
      </header>
      <div className="ticker"><div id="tickerTxt">{tickerText}</div></div>

      {/* ================= ABOUT ================= */}
      <section id="about">
        <div className="wrap">
          <h2 className="reveal">About me</h2>
          <div className="about-grid">
            <div className="card-stage reveal">
              <div className="swing">
                <div className="lanyard" />
                <div className="clip" />
                <div className="idcard">
                  <div className="slot" />
                  <div className="tag">DEVELOPER ID</div>
                  <PhotoSlot src="images/tanvi.jpg" alt="Tanvi Bakale ID photo" />
                  <h3>Tanvi Bakale</h3>
                  <small>Full Stack · AI · IoT</small>
                  <small>Bajaj Institute of Technology, Wardha</small>
                  <div className="stripe" />
                </div>
              </div>
            </div>
            <div className="about-txt reveal">
              <p>I’m a <b>full stack developer</b> from Wardha, Maharashtra. I like building things that are used, not just demoed: a React front end, a Node or FastAPI back end, a database, and a live link.</p>
              <p>My projects often sit where software meets hardware. I’ve worked with <b>ESP32 sensors, MQTT and AWS IoT Core</b>, and added <b>computer vision and GenAI</b> on top to turn raw readings into decisions.</p>
              <p>My smart solar monitoring system was a finalist at <b>L&amp;T TECHgium</b>, and our team won a prize at the India International Science Festival 2025.</p>
              <div className="facts">
                <div><strong>5</strong><span>Projects shipped</span></div>
                <div><strong>2</strong><span>National-level events</span></div>
                <div><strong>3</strong><span>Tiers deployed live</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SKILLS ================= */}
      <section id="skills">
        <div className="wrap">
          <h2 className="reveal">What I work with</h2>
          <div className="reveal" id="skillList">
            {Object.entries(SKILLS).map(([group, items]) => (
              <div className="skill-row" key={group}>
                <h4>{group}</h4>
                <div className="tags">
                  {items.map((skill) => (
                    <span className="pill" key={skill}>{skill}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= WORK ================= */}
      <section id="work">
        <div className="wrap">
          <h2 className="reveal">Selected work</h2>

          <article className="proj reveal">
            <div>
              <div className="no">01</div>
              <h3>Smart Solar Panel Monitoring System</h3>
              <div className="stack">React.js, Flutter, AWS IoT Core, ESP32, MQTT, YOLOv8, GenAI</div>
              <span className="badge">L&amp;T TECHgium 2026 finalist</span>
              <ul>
                <li>Real-time dashboard in React.js and Flutter showing ESP32 sensor data streamed through MQTT and AWS IoT Core, with a digital twin view.</li>
                <li>INA219 current sensors on an ESP32 board measure each panel’s voltage and current.</li>
                <li>YOLOv8 fault detection and GenAI alerts that flag panel issues automatically, with a per-panel health report and root cause analysis.</li>
              </ul>
            </div>
            <div className="shots">
              <PhotoSlot className="wide" src="images/solar-dashboard.jpg" alt="Panel health report dashboard" />
              <PhotoSlot src="images/solar-hardware.jpg" alt="ESP32 with INA219 current sensors" />
              <PhotoSlot src="images/setup.jpg" alt="Solar panel hardware setup" />
            </div>
          </article>

          <article className="proj reveal">
            <div>
              <div className="no">02</div>
              <h3>Student Information Management System</h3>
              <div className="stack">React.js, Node.js, Express.js, MongoDB Atlas, REST APIs, Netlify, Render</div>
              <span className="badge">Three-tier cloud app</span>
              <ul>
                <li>Deployed a three-tier app: frontend on Netlify, Express API on Render, database on MongoDB Atlas.</li>
                <li>REST endpoints to add, view, search, update and delete student records, with the connection string kept in a Render environment variable.</li>
              </ul>
            </div>
          </article>

          <article className="proj reveal">
            <div>
              <div className="no">03</div>
              <h3>GenAI Digital Twin for Medical Device Design</h3>
              <div className="stack">React.js, FastAPI, Python, Gemini API, RAG</div>
              <span className="badge">Semi-finalist, Tata Elxsi Teleport S3</span>
              <ul>
                <li>Full stack app with a React.js frontend and FastAPI APIs for design assistance, compliance checks and risk analysis.</li>
                <li>RAG knowledge system over medical standards and datasheets, using the Gemini API for design guidance and virtual validation.</li>
              </ul>
            </div>
          </article>

          <article className="proj reveal">
            <div>
              <div className="no">04</div>
              <h3>Athlyst: AI Sports Talent Assessment</h3>
              <div className="stack">Flutter, Firebase, MediaPipe Pose, TensorFlow Lite, OpenCV</div>
              <span className="badge">Mobile app</span>
              <ul>
                <li>Flutter app that analyses athlete performance with MediaPipe Pose and TensorFlow Lite, saving results and reports in Firebase.</li>
                <li>Real-time squat and sit-up tracking with joint-angle measurement, stage detection, and automatic rep counting.</li>
                <li>Automates fitness-test assessment, talent scoring and reporting to replace manual evaluation.</li>
              </ul>
            </div>
            <div className="shots pair">
              <PhotoSlot src="images/sports-squat.jpg" alt="Real-time squat detection with pose skeleton, angle, stage and rep count" />
              <PhotoSlot src="images/sports-situp.jpg" alt="Real-time sit-up test with pose skeleton, angle and rep count" />
            </div>
          </article>

          <article className="proj reveal">
            <div>
              <div className="no">05</div>
              <h3>Raspberry Pi Thermal Camera</h3>
              <div className="stack">Raspberry Pi, Python, OpenCV, MLX thermal sensor, VNC</div>
              <span className="badge">Hardware + vision</span>
              <ul>
                <li>Python app on a Raspberry Pi that reads a thermal sensor and renders a live colour heatmap with OpenCV.</li>
                <li>Overlays minimum, maximum and centre temperature on every frame, and is operated remotely over VNC.</li>
              </ul>
            </div>
            <div className="shots">
              <PhotoSlot className="wide" src="images/thermal.jpg" alt="Thermal camera heatmap on Raspberry Pi" />
            </div>
          </article>
        </div>
      </section>

      {/* ================= EDUCATION ================= */}
      <section id="education">
        <div className="wrap">
          <h2 className="reveal">Education</h2>
          <div className="edu reveal">
            <div>
              {/* EDIT: put your exact degree, branch and years here */}
              <h3>Bajaj Institute of Technology</h3>
              <p>Wardha, Maharashtra</p>
              <p>Bachelor of Technology · add your branch and years</p>
            </div>
            <div><span className="pill">add CGPA when confirmed</span></div>
          </div>
        </div>
      </section>

      {/* ================= ACHIEVEMENTS ================= */}
      <section id="achievements">
        <div className="wrap">
          <h2 className="reveal">Achievements</h2>

          <div className="hl reveal">
            <div className="star" aria-hidden="true">★</div>
            <span className="badge">Highlight</span>
            <h3>Finalist, L&amp;T Technology Services TECHgium, 9th Edition</h3>
            <p>Presented our <b>GenAI IoT Digital Twin for Solar Monitoring</b> to engineers and visitors at the TECHgium finals, representing Bajaj Institute of Technology, Wardha.</p>
            <div className="gal">
              <PhotoSlot src="images/techgium-1.jpg" alt="At the TECHgium 9th edition entrance" />
              <PhotoSlot src="images/techgium-2.jpg" alt="Explaining the project at the TECHgium stall" />
              <PhotoSlot src="images/techgium-3.jpg" alt="Crowd at the TECHgium project stall" />
            </div>
          </div>

          <div className="ach-grid">
            <div className="ach reveal">
              <PhotoSlot src="images/iisf.jpg" alt="Receiving the IISF 2025 consolation prize" />
              <span className="pill">2025</span>
              <h3>Consolation Prize, India International Science Festival</h3>
              <p>Won a ₹20,000 consolation prize at IISF 2025 with my team.</p>
            </div>
            <div className="ach reveal">
              <span className="pill">Tata Elxsi</span>
              <h3>Semi-finalist, Teleport Season 3</h3>
              <p>Reached the semi-finals with the GenAI Digital Twin for Medical Device Design.</p>
              <br />
              <span className="pill">Project 5</span>
              <h3>Hardware and vision work</h3>
              <p>Built a Raspberry Pi thermal imaging tool alongside the solar IoT system.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= CONTACT ================= */}
      <section id="contact">
        <div className="wrap">
          <div className="contact-box reveal">
            <h2>Let’s build something.</h2>
            <p>Open to internships, full time roles and interesting collaborations.</p>
            <div className="btns">
              {/* EDIT these links */}
              <a className="btn dark" href="mailto:your-email@example.com">Email me</a>
              <a className="btn lime" href="https://www.linkedin.com/in/your-handle" target="_blank" rel="noopener">LinkedIn</a>
              <a className="btn lime" href="https://github.com/TanviBakale" target="_blank" rel="noopener">GitHub</a>
            </div>
          </div>
        </div>
      </section>
      <footer>© <span id="yr">{new Date().getFullYear()}</span> Tanvi Bakale</footer>
    </>
  );
}

