{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const LES = UNITS.flatMap(u => u.ls), ALL = [...LES, ...SONGS];
const NES = ['do','do♯','re','mi♭','mi','fa','fa♯','sol','sol♯','la','si♭','si'], NEN = ['C','C♯','D','E♭','E','F','F♯','G','G♯','A','B♭','B'];
const nm = m => (S.set.names === 'en' ? NEN : NES)[m % 12], isB = m => [1,3,6,8,10].includes(m % 12);
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const css = v => { const e = document.createElement('i'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };

// ---------- progreso ----------
const S = {best:{}, days:{}, quiz:{}, set:{names:'es', view:'staff', labels:true, metro:true, vol:80, eng:'web', kb:'song', mic:false, oct:0, ready:false, two:false}, log:null};
let cloud = null, dirty = false, saveT;
const merge = o => { if (!o) return;
  for (const [k,v] of Object.entries(o.best||{})) if (v && +v.st >= 0 && (!S.best[k] || v.acc > S.best[k].acc)) S.best[k] = {st:+v.st, acc:+v.acc};
  for (const [k,v] of Object.entries(o.days||{})) S.days[k] = Math.max(S.days[k]||0, +v||0);
  for (const [k,v] of Object.entries(o.quiz||{})) S.quiz[k] = Math.max(S.quiz[k]||0, +v||0); };
try { const o = JSON.parse(localStorage.marfil||'null'); merge(o); Object.assign(S.set, o?.set); if (o?.log && Array.isArray(o.log.plan) && Array.isArray(o.log.ids)) S.log = o.log; } catch {}
function save() { dirty = true; try { localStorage.marfil = JSON.stringify(S); } catch {}
  clearTimeout(saveT); saveT = setTimeout(async () => { if (!cloud) return; dirty = false; try { await cloud.set(JSON.parse(JSON.stringify({best:S.best,days:S.days,quiz:S.quiz}))); } catch { dirty = true; } }, 1500); }
(async () => { try { if (!window.claude?.use) return;
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
  const id = await user.id(); if (!id) return;
  const ref = db.doc(`data/users/${id}/progress`), s = await ref.get();
  if (!s.exists && s.metadata?.fromCache) return;
  if (s.exists) merge(s.data()); cloud = ref; if (dirty) save(); if ($('#player').hidden && !quiz) route();
} catch {} })();
const addTime = s => { const k = day(); S.days[k] = (S.days[k]||0) + s; };
const streak = () => { let n = 0; const d = new Date(); if (!(S.days[day(d)] > 30)) d.setDate(d.getDate()-1); while (S.days[day(d)] > 30) { n++; d.setDate(d.getDate()-1); } return n; };

// ---------- sonido ----------
let mic = null, ac, out; const bufs = {}, held = {};
function audio() { if (!ac) { ac = new (window.AudioContext||webkitAudioContext)(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = S.set.vol/85; ac.onstatechange = sndUi; out.connect(c).connect(ac.destination); }
  session(); if (ac.state !== 'running') ac.resume().catch(() => {}); return ac; }
// iPhone: con 'playback' el audio suena aunque el interruptor de silencio esté puesto
let mute = null;
function session() { const want = mic ? 'play-and-record' : 'playback';
  if (navigator.audioSession) { try { if (navigator.audioSession.type !== want) navigator.audioSession.type = want; } catch {} return; }
  if (mute || !/iP(hone|ad|od)/.test(navigator.userAgent)) return;
  const n = 800, v = new DataView(new ArrayBuffer(44+n)), t = (o, x) => [...x].forEach((c,i) => v.setUint8(o+i, c.charCodeAt(0)));
  t(0,'RIFF'); v.setUint32(4,36+n,true); t(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,8000,true); v.setUint32(28,8000,true); v.setUint16(32,1,true); v.setUint16(34,8,true); t(36,'data'); v.setUint32(40,n,true); for (let i = 0; i < n; i++) v.setUint8(44+i, 128);
  mute = new Audio(URL.createObjectURL(new Blob([v.buffer], {type:'audio/wav'}))); mute.loop = true; mute.play().catch(() => { mute = null; }); }
// Safari desbloquea el audio al levantar el dedo, no al apoyarlo
for (const e of ['touchend','pointerup','click','keydown']) addEventListener(e, () => { if (!ac || ac.state !== 'running') audio(); if (S.set.eng === 'tag') prime(); }, true);
function sndUi() { const e = $('#sndS'); if (e && !testing) e.textContent = S.set.eng === 'tag' ? 'Usando el modo compatible.' : 'La prueba toca dos grupos de notas, cada uno con un método distinto.'; }
let testing = false;
function sndOpen() { const d = $('#snd'); d.hidden = !d.hidden; $('#vol').value = S.set.vol; testing = false; $('#sndQ').hidden = true; sndUi(); }
function buf(m) { if (bufs[m]) return bufs[m];
  const sr = ac.sampleRate, f0 = 440*2**((m-69)/12), len = Math.min(4, 1.4+(100-m)/22), b = ac.createBuffer(1, sr*len|0, sr), d = b.getChannelData(0);
  const N = Math.min(12, Math.floor(8000/f0)), bright = m > 72 ? 1.5 : 1.15;
  for (let n = 1; n <= N; n++) { const f = f0*n*Math.sqrt(1+.0004*n*n), w = 2*Math.PI*f/sr, c = 2*Math.cos(w), dec = Math.exp(-(1.1+n*.55)*(1+(m-40)/45)/sr);
    let a = .5/n**bright*(n === 7 ? .3 : 1), y1 = 0, y2 = -Math.sin(w);
    for (let i = 0; i < d.length; i++) { d[i] += a*y1; const y = c*y1-y2; y2 = y1; y1 = y; a *= dec; } }
  let s = 1; for (let i = 0; i < sr*.03; i++) { d[i] += (Math.random()-.5)*.05*s; s *= .996; }
  const at = sr*.003, rel = sr*.12; for (let i = 0; i < at; i++) d[i] *= i/at; for (let i = 0; i < rel; i++) d[d.length-1-i] *= i/rel;
  return bufs[m] = b; }
// Motor compatible: cada nota es un WAV en un <audio>, para dispositivos donde Web Audio no se oye
const wavs = {}, pool = []; let pi = 0, primed = false, playErr = '';
function wav(d, sr) { const v = new DataView(new ArrayBuffer(44+d.length*2)), t = (o, x) => [...x].forEach((c,i) => v.setUint8(o+i, c.charCodeAt(0)));
  t(0,'RIFF'); v.setUint32(4,36+d.length*2,true); t(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,sr,true); v.setUint32(28,sr*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true); t(36,'data'); v.setUint32(40,d.length*2,true);
  let pk = .01; for (const x of d) pk = Math.max(pk, Math.abs(x)); for (let i = 0; i < d.length; i++) v.setInt16(44+i*2, d[i]/pk*29000, true);
  return URL.createObjectURL(new Blob([v.buffer], {type:'audio/wav'})); }
// Safari exige que cada <audio> haya sonado una vez dentro de un toque
function prime() { if (primed) return; primed = true; const q = wav(new Float32Array(400), 8000);
  for (let i = 0; i < 12; i++) { const a = new Audio(q); a.preload = 'auto'; pool.push(a); a.play().catch(e => { primed = false; pool.length = 0; playErr = e.name; }); } }
function sound2(m, vel = .8, dur) { audio(); if (!pool.length) prime(); const a = pool[pi++ % pool.length]; if (!a) return () => {};
  const id = a._n = {}; clearInterval(a._f); a.src = wavs[m] ||= wav(buf(m).getChannelData(0), ac.sampleRate); const v0 = Math.min(1, vel*S.set.vol/85); a.volume = v0;
  a.play().then(() => { playErr = ''; }, e => { if (e.name !== 'AbortError') playErr = e.name; });
  const stop = () => { if (a._n !== id) return; let k = 5; clearInterval(a._f); a._f = setInterval(() => { if (a._n !== id) return; if (--k > 0) a.volume = v0*k/5; else { clearInterval(a._f); a.pause(); } }, 30); };
  if (dur) setTimeout(stop, dur*1000); return stop; }
function sound(m, vel = .8, dur) { if (S.set.eng === 'tag') return sound2(m, vel, dur); return sound1(m, vel, dur); }
function sound1(m, vel = .8, dur) { audio(); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf(m); g.gain.value = vel*.6; s.connect(g).connect(out); s.start();
  const stop = () => { g.gain.setTargetAtTime(0, ac.currentTime, .09); s.stop(ac.currentTime+.6); }; if (dur) setTimeout(stop, dur*1000); return stop; }
function tick(hi) { if (S.set.eng === 'tag') { sound2(hi ? 96 : 91, .35, .06); return; } audio(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'square'; o.frequency.value = hi ? 1900 : 1300; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.0005, t+.045); o.connect(g).connect(out); o.start(); o.stop(t+.05); }

// ---------- teclado ----------
const LOW = 'KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM'.split(' '), HIGH = 'KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU KeyI Digit9 KeyO Digit0 KeyP'.split(' ');
const codeMap = {}; LOW.forEach((c,i) => codeMap[c] = i); HIGH.forEach((c,i) => codeMap[c] = i+12);
let kb = null, sink = () => {}, shift = 48;
function makeKb(host, lo, hi, minW = 42) {
  while (isB(lo) ) lo--; while (isB(hi)) hi++;
  host.innerHTML = '<div class="kb"><div class="kin"></div></div>';
  const box = host.firstChild, inn = box.firstChild, ws = []; for (let m = lo; m <= hi; m++) if (!isB(m)) ws.push(m);
  inn.innerHTML = Array.from({length:hi-lo+1}, (_,i) => lo+i).map(m => `<button class="k ${isB(m)?'b':'w'}" data-m="${m}" tabindex="-1" aria-label="${NES[m%12]} ${Math.floor(m/12)-1}"></button>`).join('');
  const k = {host, box, inn, lo, hi, el:{}, w:0};
  for (const e of inn.children) k.el[e.dataset.m] = e;
  k.x = m => { const i = ws.indexOf(isB(m) ? m-1 : m); return isB(m) ? (i+1)*k.w - k.w*.3 : i*k.w; };
  k.kw = m => isB(m) ? k.w*.6 : k.w;
  k.fit = () => { k.w = Math.min(130, Math.max(minW, box.clientWidth/ws.length)); inn.style.width = k.w*ws.length+'px'; for (const m in k.el) { k.el[m].style.left = k.x(+m)+'px'; k.el[m].style.width = k.kw(+m)+'px'; } };
  k.off = () => inn.offsetLeft - box.scrollLeft;
  k.label = () => { for (const m in k.el) { const c = Object.keys(codeMap).find(c => codeMap[c]+shift === +m); const n = S.set.labels && !isB(+m) ? `<span>${nm(+m)}</span>` : ''; k.el[m].classList.toggle('mid', +m === 60); k.el[m].innerHTML = (c ? `<small>${c.replace(/Key|Digit/,'')}</small>` : '')+n; } };
  k.see = m => { const x = k.x(m), v = box.clientWidth, s = box.scrollLeft; if (x < s+k.w || x+k.w*2 > s+v) box.scrollTo({left: x-v/2, behavior:'smooth'}); };
  const pts = {}, at = e => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.k'); return t && inn.contains(t) ? +t.dataset.m : null; };
  inn.onpointerdown = e => { const m = at(e); if (m == null) return; e.preventDefault(); inn.setPointerCapture(e.pointerId); pts[e.pointerId] = m; down(m, 'p'+e.pointerId); };
  inn.onpointermove = e => { if (!(e.pointerId in pts)) return; const m = at(e); if (m != null && m !== pts[e.pointerId]) { up('p'+e.pointerId); pts[e.pointerId] = m; down(m, 'p'+e.pointerId); } };
  inn.onpointerup = inn.onpointercancel = e => { up('p'+e.pointerId); delete pts[e.pointerId]; };
  k.fit(); k.label(); k.ro = new ResizeObserver(k.fit); k.ro.observe(box); kb = k; return k;
}
function down(m, id) { if (held[id]) return; const stop = sound(m), r = sink(m) || {}, el = kb?.el[m]; held[id] = {stop, el};
  el?.classList.add(r.bad ? 'bad' : 'on', r.hand || 'R'); }
function up(id) { const h = held[id]; if (!h) return; delete held[id]; h.stop(); h.el?.classList.remove('on','bad','R','L'); }
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return;
  if (e.code in codeMap && kb) { e.preventDefault(); down(codeMap[e.code]+shift, e.code); }
  else if (P && e.code === 'Space') { e.preventDefault(); if (!$('#card').innerHTML) toggle(); }
  else if (P && e.code === 'Escape') exit(); });
addEventListener('keyup', e => up(e.code)); addEventListener('blur', () => Object.keys(held).forEach(up));
// MIDI: solo donde el navegador lo permita
let midiOn = false;
function midi() { if (midiOn || !navigator.requestMIDIAccess) return; midiOn = true;
  try { navigator.requestMIDIAccess().then(a => { const wire = () => a.inputs.forEach(i => i.onmidimessage = ({data:[s,n,v]}) => { const c = s & 240; if (c === 144 && v) down(n,'m'+n); else if (c === 128 || c === 144) up('m'+n); }); wire(); a.onstatechange = wire; }, () => {}); } catch {} }

// ---------- micrófono ----------
function pitch(b, sr) { let e = 0; for (const v of b) e += v*v; const rms = Math.sqrt(e/b.length); if (rms < .006) return {rms};
  const n = b.length/2|0, lo = sr/1400|0, hi = Math.min(n-1, sr/62|0), nac = new Float32Array(hi+1); let mx = 0;
  for (let l = lo; l <= hi; l++) { let r = 0, q = 0; for (let i = 0; i < n; i += 2) { const x = b[i], y = b[i+l]; r += x*y; q += x*x+y*y; } nac[l] = 2*r/q; if (nac[l] > mx) mx = nac[l]; }
  if (mx < .82) return {rms};
  for (let l = lo+1; l < hi; l++) if (nac[l] > mx*.93 && nac[l] >= nac[l-1] && nac[l] >= nac[l+1]) { const a = nac[l-1], c = nac[l], d = nac[l+1], p = l+(a-d)/(2*(a-2*c+d)||1); return {rms, m: Math.round(69+12*Math.log2(sr/p/440))}; }
  return {rms}; }
function micOff() { if (!mic) return; mic.st.getTracks().forEach(t => t.stop()); clearInterval(mic.iv); mic = null; session(); micUi(); }
async function micOn() {
  if (mic) return;
  try { audio(); if (navigator.audioSession) try { navigator.audioSession.type = 'play-and-record'; } catch {}
    const st = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    const src = ac.createMediaStreamSource(st), a = ac.createAnalyser(), f = ac.createAnalyser(); a.fftSize = 4096; f.fftSize = 8192; f.smoothingTimeConstant = 0; src.connect(a); src.connect(f);
    const t = new Float32Array(4096), F = new Float32Array(4096), sr = ac.sampleRate; let avg = 0, armed = false, armT = 0, last = null, cand = null, cn = 0, hitT = 0;
    const has = m => { const f0 = 440*2**((m-S.set.oct*12-69)/12), bin = f0*8192/sr, w = Math.max(1, Math.round(bin*.02)); let pk = -200, top = -200; for (const v of F) if (v > top) top = v; for (let i = Math.round(bin)-w; i <= Math.round(bin)+w; i++) pk = Math.max(pk, F[i]); const near = Math.min(F[Math.round(bin*.945)], F[Math.round(bin*1.06)]); return pk > -72 && pk > top-34 && pk > near+5; };
    mic = {st, iv: setInterval(() => { a.getFloatTimeDomainData(t); const q0 = pitch(t, sr), rms = q0.rms, m = q0.m == null ? null : q0.m+S.set.oct*12, now = performance.now();
      if (rms > .008 && rms > avg*1.35 && now-hitT > 170) { armed = true; armT = now; } avg += (rms-avg)*(rms < avg ? .3 : .15); if (now-armT > 450) armed = false;
      const want = wanted();
      if (want.length > 1) { if (!armed) return; f.getFloatFrequencyData(F); if (want.every(n => has(n.midi))) { want.forEach(n => heard(n.midi)); armed = false; last = -1; hitT = now; } return; }
      if (m == null) { if (rms < .006) last = null; return; }
      if (m === cand) cn++; else { cand = m; cn = 1; }
      if (cn < 2 || !(armed || m !== last)) return;
      let q = m; const w = want[0]; if (w && (w.midi-m) % 12 === 0) q = w.midi; else if (cn < 5 || !armed || m === last || now-armT < 110) return;
      last = m; armed = false; hitT = now; heard(q); }, 28)}; micUi();
  } catch { mic = null; $('#pMic').disabled = true; $('#pMic').textContent = 'Sin micrófono'; flash('El micrófono no está disponible aquí. Toca en pantalla o con las teclas del computador.', 4000); }
}
function heard(m) { const r = sink(m, true) || {}, el = kb?.el[m]; if (!el) return; const c = r.bad ? 'bad' : 'on'; el.classList.add(c, r.hand||'R'); setTimeout(() => el.classList.remove(c,'R','L'), 220); }
const micUi = () => { const b = $('#pMic'); b.setAttribute('aria-pressed', !!mic); b.textContent = mic ? 'Escuchando' : 'Micrófono'; };
$('#pMic').onclick = () => { if (mic) { S.set.mic = false; micOff(); } else { S.set.mic = true; micOn(); } save(); };
$('#sndB').onclick = $('#sndX').onclick = sndOpen;
$('#sndT').onclick = async () => { audio(); primed = pool.length > 0; prime(); testing = true; $('#sndQ').hidden = true; const t0 = ac.currentTime, wait = ms => new Promise(f => setTimeout(f, ms)), say = t => $('#sndS').textContent = t;
  say('Primer grupo: tres notas agudas'); for (const m of [72,76,79]) { sound1(m, .9, .8); await wait(350); } await wait(900); const moved = ac.currentTime > t0+.5;
  say('Segundo grupo: tres notas graves'); for (const m of [55,52,48]) { sound2(m, .9, .8); await wait(350); } await wait(900);
  say('¿Qué grupo oíste?'); $('#sndQ').hidden = false; $('#sndQ').dataset.info = `Audio: ${ac.state}, reloj ${moved ? 'avanza' : 'detenido'}, ${ac.sampleRate} Hz; reproductor: ${playErr || 'sin errores'}; volumen ${S.set.vol}; ${navigator.userAgent}`; };
$('#sndQ').onclick = e => { const k = e.target.closest('[data-h]')?.dataset.h; if (!k) return; $('#sndQ').hidden = true;
  if (k !== 'no') { S.set.eng = k; save(); $('#sndS').textContent = k === 'tag' ? 'Listo. La app usará el modo compatible en este dispositivo.' : 'Listo. La app usará el método normal.'; }
  else $('#sndS').textContent = 'Ningún método se oye, así que el sonido se pierde fuera de la app: volumen multimedia, pestaña o sitio silenciado, o salida a otro altavoz. Prueba también abrirla en otro navegador. Diagnóstico para enviar: '+$('#sndQ').dataset.info; };
$('#vol').oninput = e => { S.set.vol = +e.target.value; if (out) out.gain.value = S.set.vol/85; save(); };

// ---------- práctica ----------
let P = null, raf = 0;
const cv = $('#cv'), cx = cv.getContext('2d');
const active = n => P.hand === 'B' || n.hand === P.hand;
const wanted = () => { if (quiz) return quiz.m ? [{midi:quiz.m}] : []; if (!P || !P.run || P.mode === 'listen') return []; const l = P.p.notes.filter(n => active(n) && !n.s && n.t >= P.from-.001 && n.t < P.to-.001); if (!l.length) return []; const t = l[0].t; if (P.mode === 'time' && (t-P.cur)*P.spb() > .35) return []; return l.filter(n => n.t === t); };
const barAt = t => t < P.p.pick ? 0 : Math.floor((t-P.p.pick)/P.p.beats+.001) + (P.p.pick ? 1 : 0);
const barStart = i => P.p.pick ? (i ? P.p.pick+(i-1)*P.p.beats : 0) : i*P.p.beats;
let msgT; function flash(s, ms = 900) { const e = $('#msg'); e.textContent = s; clearTimeout(msgT); msgT = setTimeout(() => e.textContent = '', ms); }

function open(id) {
  const src = ALL.find(x => x.id === id), song = SONGS.includes(src), p = loadPiece(src, song && !S.set.two); quiz = null; $('#player').hidden = false; document.body.style.overflow = 'hidden';
  const ms = p.notes.map(n => n.midi); let lo = Math.floor(Math.min(...ms)/12)*12, hi = Math.ceil((Math.max(...ms)+1)/12)*12-1; if (hi-lo < 20) hi += 12;
  shift = Math.min(...ms) < 57 ? Math.max(36, lo) : 48; if (lo >= 60) shift = 48;
  P = {p, les: LES.includes(src), mode:'wait', hand: p.R && p.L ? 'B' : p.R ? 'R' : 'L', cur:0, dcur:0, from:0, to:p.len, speed:+$('#tempo').value/100, run:false, spb: () => 60/p.bpm/P.speed, nb: p.nbars+(p.pick?1:0)};
  playKb(lo, hi); sink = press; $('#pTitle').textContent = p.t; $('#sheet').hidden = true; ready(); cancelAnimationFrame(raf); lastT = 0; raf = requestAnimationFrame(loop);
}
function playKb(lo, hi) { P.lo = lo; P.hi = hi; if (S.set.kb === '61') makeKb($('#pKeys'), 36, 96, 22); else makeKb($('#pKeys'), lo, hi, 36); P.seen = null; }
const FING = ['','pulgar','índice','medio','anular','meñique'];
// Indicación en palabras para un teclado de 61 teclas (primer do = do 2)
function coach(w) { const k = w.map(n => n.t+'/'+n.midi).join()+S.set.kb+S.set.names; if (k === P.ck) return; P.ck = k;
  $('#coach').innerHTML = w.length ? ['L','R'].map(h => { const q = w.filter(n => n.hand === h); return q.length ? `<span class="c${h}"><b>${h === 'L' ? 'Izquierda' : 'Derecha'}: ${q.map(n => nm(n.midi)+(n.f ? `, dedo ${n.f} (${FING[n.f]})` : '')).join(' + ')}</b>${S.set.kb === '61' && q.length === 1 ? ` el ${Math.floor(q[0].midi/12)-2}.º ${nm(q[0].midi)} desde la izquierda` : ''}</span>` : ''; }).join('') : ''; }
function exit() { if (P) save(); P = null; Object.keys(held).forEach(up); cancelAnimationFrame(raf); micOff(); $('#player').hidden = true; document.body.style.overflow = ''; $('#card').innerHTML = ''; sink = () => {}; const h = back; location.hash = h; route(); }
let back = 'inicio'; $('#pExit').onclick = exit;
const NAMES = {wait:'Paso a paso', time:'Con ritmo', listen:'Escuchar'};
function ready() { P.run = false; reset(); $('#pMode').textContent = P.p.c || 'Lección'; $('#pPlay').disabled = true; ui();
  $('#card').innerHTML = `<div class="box"><h2>${P.p.t}</h2><p>${P.p.d || `${P.p.c}. ${P.p.nbars} compases en ${P.p.sig}. ${P.p.L ? 'Azul es la mano derecha y rojo la izquierda.' : 'Versión para una mano, la derecha.'}`}</p><div class="modes"><button data-go="wait"><b>Paso a paso</b>Espera a que aciertes</button><button data-go="time"><b>Con ritmo</b>Mide tu precisión</button><button data-go="listen"><b>Escuchar</b>La app la toca</button></div></div>`; }
function reset() { P.cur = P.dcur = P.from; for (const n of P.p.notes) { n.s = 0; n.pl = 0; n.e = 0; } P.wrong = 0; P.beat = null; }
function start(mode) { audio(); midi(); if (mode) P.mode = mode; if (S.set.mic && !mic && P.mode !== 'listen') micOn(); $('#card').innerHTML = ''; $('#pPlay').disabled = false; reset(); P.p.notes.forEach(n => buf(n.midi));
  if (P.mode !== 'wait') P.cur = P.dcur = P.from-P.p.beats; P.run = true; $('#pMode').textContent = NAMES[P.mode]; if (P.mode === 'time') flash('Prepárate', 1200); ui(); }
function toggle() { P.run = !P.run; ui(); }
const ui = () => { $('#pPlay').textContent = P.run ? 'Pausa' : 'Seguir'; };
$('#pPlay').onclick = toggle; $('#pRe').onclick = () => $('#card').innerHTML ? ready() : start();
$('#card').onclick = e => { const b = e.target.closest('[data-go],[data-fix],[data-x]'); if (!b) return;
  if (b.dataset.go) start(b.dataset.go); else if (b.dataset.fix) { const i = +b.dataset.fix; P.from = barStart(i); P.to = Math.min(P.p.len, barStart(i+1)); start('wait'); }
  else if (b.dataset.x === 'again') { P.from = 0; P.to = P.p.len; ready(); } else if (b.dataset.x === 'exit') exit(); else { location.hash = b.dataset.x; } };
$('#tempo').oninput = e => { $('#tempoL').textContent = e.target.value+' %'; if (P) P.speed = e.target.value/100; };

function press(m, viaMic) {
  if (!P.run || P.mode === 'listen') return {hand:'R'};
  if (P.mode === 'wait') { const w = wanted(), n = w.find(n => n.midi === m);
    if (n) { w.forEach(q => { if (q.midi === m) q.s = 1; }); if (w.length === 1) P.cur = Math.max(P.cur, n.t); return {hand:n.hand}; }
    if (w.length) { w.forEach(n => n.e = 1); P.wrong++; flash(`Eso es ${nm(m)}. Busca ${w.map(n => nm(n.midi)).join(', ')}.`, 1500); } return {bad:1}; }
  const off = viaMic ? .09 : 0, tol = viaMic ? .3 : .22; let best = null, bd = 9;
  for (const n of P.p.notes) if (active(n) && !n.s && n.midi === m && n.t >= P.from && n.t < P.to) { const d = Math.abs((P.cur-n.t)*P.spb()-off); if (d < bd) { bd = d; best = n; } }
  if (best && bd <= tol) { P.p.notes.forEach(q => { if (active(q) && q.t === best.t && q.midi === m) q.s = 1; }); const d = (P.cur-best.t)*P.spb()-off; flash(Math.abs(d) < .09 ? 'Justo' : d < 0 ? 'Un poco antes' : 'Un poco tarde', 500); return {hand:best.hand}; }
  P.wrong++; return {bad:1};
}
let lastT = 0;
function loop(ts) { if (!P) return; raf = requestAnimationFrame(loop); const dt = Math.min(.05, (ts-lastT)/1000 || 0); lastT = ts;
  if (P.run) { addTime(dt); const spb = P.spb(), prev = P.cur; let nx = P.cur+dt/spb;
    if (P.mode === 'wait') { const w = wanted(); if (w.length) nx = Math.min(nx, Math.max(P.cur, w[0].t)); }
    P.cur = nx;
    for (const n of P.p.notes) { if (n.t >= P.to-.001 || n.t < P.from-.001) continue;
      if ((P.mode === 'listen' || !active(n)) && !n.pl && n.t <= P.cur) { n.pl = 1; n.s = 1; if (!mic || P.mode === 'listen') sound(n.midi, .6, n.d*spb*.95); const el = kb.el[n.midi]; if (el) { el.classList.add('on', n.hand); setTimeout(() => el.classList.remove('on', n.hand), Math.max(90, n.d*spb*850)); } }
      if (P.mode === 'time' && active(n) && !n.s && (P.cur-n.t)*spb > (mic ? .4 : .22)) { n.s = -1; n.e = 1; } }
    const u = P.p.beats === 1.5 ? .5 : 1, b = Math.floor((P.cur-P.p.pick)/u+.001);
    if (P.mode === 'time' && S.set.metro && b !== P.beat && P.cur < P.to) { const k = Math.round(P.p.beats/u); if (!mic) tick(((b%k)+k)%k === 0); if (P.cur < P.from) flash(String(Math.ceil((P.from-P.cur)/u-.01)), 600); }
    P.beat = b;
    if (P.cur >= P.to+(P.mode === 'time' ? .3 : 0) && !(P.mode === 'wait' && wanted().length)) { P.run = false; setTimeout(() => P && finish(), 350); }
  }
  P.dcur += P.mode === 'wait' ? (P.cur-P.dcur)*Math.min(1, dt*14) : P.cur-P.dcur;
  const w = P.run ? wanted() : []; for (const m in kb.el) { const n = w.find(n => n.midi === +m); kb.el[m].classList.toggle('eR', n?.hand === 'R'); kb.el[m].classList.toggle('eL', n?.hand === 'L'); }
  coach(w); if (w.length) { if (P.seen !== w[0].t) { P.seen = w[0].t; kb.see(w[0].midi); } }
  $('#pProg i').style.width = Math.max(0, Math.min(1, P.dcur/P.p.len))*100+'%'; draw(); }
const star = n => `<span class="st" role="img" aria-label="${n} de 3 estrellas">${[1,2,3].map(i => `<svg class="${i<=n?'on':''}" viewBox="0 0 24 24"><path d="M12 2.8l2.8 6 6.4.8-4.7 4.5 1.2 6.5L12 17.4l-5.7 3.2 1.2-6.5L2.8 9.6l6.4-.8z"/></svg>`).join('')}</span>`;
function finish() {
  const p = P.p, nn = p.notes.filter(n => active(n) && n.t >= P.from-.001 && n.t < P.to-.001), full = P.from === 0 && P.to === p.len;
  if (P.mode === 'listen') { ready(); return; } logDone(p.id);
  const bad = nn.filter(n => n.e).length, acc = Math.max(0, Math.round(100*(nn.length-bad-(P.mode === 'time' ? P.wrong*.3 : 0))/nn.length)), st = acc >= 92 ? 3 : acc >= 75 ? 2 : acc >= 50 ? 1 : 0;
  if (full && (!S.best[p.id] || acc > S.best[p.id].acc)) S.best[p.id] = {st, acc}; save();
  const eb = [...new Set(nn.filter(n => n.e).map(n => barAt(n.t)))], i = LES.findIndex(l => l.id === p.id), nx = P.les ? LES[i+1] : null;
  $('#pPlay').disabled = true;
  $('#card').innerHTML = `<div class="box">${star(st)}<h2>${acc} % de aciertos</h2><p>${nn.length-bad} de ${nn.length} notas bien a la primera${P.mode === 'time' ? `, ${P.wrong} de más` : ''}.${full ? '' : ' Fragmento repasado.'}</p>
  ${eb.length ? `<div><b>Compases para repasar</b><div class="seg" style="margin-top:8px">${eb.slice(0,8).map(b => `<button class="chip" data-fix="${b}">${p.pick ? (b || 'Anacrusa') : b+1}</button>`).join('')}</div></div>` : ''}
  <div class="row">${nx && full && st ? `<button class="btn" data-x="p-${nx.id}">Siguiente lección</button>` : `<button class="btn" data-go="${P.mode}">Repetir</button>`}<button class="btn alt" data-x="again">Cambiar modo</button><button class="btn alt" data-x="exit">Salir</button></div></div>`;
}
$('#pSet').onclick = () => { const s = $('#sheet'); s.hidden = !s.hidden; $('#pSet').setAttribute('aria-expanded', !s.hidden); if (!s.hidden) sheet(); };
function sheet() { const seg = (k, v, o) => `<div class="seg">${o.map(([a,b]) => `<button class="chip" data-k="${k}" data-v="${a}" aria-pressed="${String(v) === a}">${b}</button>`).join('')}</div>`, names = Array.from({length:P.nb}, (_,i) => P.p.pick ? (i || 'Anacrusa') : i+1), f = barAt(P.from+.01), t = barAt(P.to-.01), op = s => names.map((n,i) => `<option value="${i}" ${i === s ? 'selected' : ''}>${n}</option>`).join('');
  $('#sheet').innerHTML = `<button class="chip" data-k="snd">Volumen y prueba de sonido</button>${P.les ? '' : `<p>Versión de la obra</p>${seg('two', S.set.two, [['false','Una mano'],['true','Dos manos']])}`}${P.p.R && P.p.L ? `<p>Mano que tocas</p>${seg('hand', P.hand, [['L','Izquierda'],['R','Derecha'],['B','Ambas']])}` : ''}<p>Vista</p>${seg('view', S.set.view, [['staff','Partitura'],['fall','Cascada']])}<p>Teclado en pantalla</p>${seg('kb', S.set.kb, [['song','Solo la obra'],['61','Mis 61 teclas']])}<p>Nombres en las teclas</p>${seg('nam', S.set.labels ? S.set.names : 'no', [['es','Do re mi'],['en','C D E'],['no','Ninguno']])}<p>Metrónomo en Con ritmo</p>${seg('metro', S.set.metro, [['true','Sí'],['false','No']])}<p>Repasar compases</p><div class="row"><select id="bf" aria-label="Desde el compás">${op(f)}</select> a <select id="bt" aria-label="Hasta el compás">${op(t)}</select></div>`;
  for (const id of ['bf','bt']) $('#'+id).onchange = () => { let a = +$('#bf').value, b = +$('#bt').value; if (b < a) b = a; P.from = barStart(a); P.to = Math.min(P.p.len, barStart(b+1)); again(); sheet(); }; }
const again = () => { if (!$('#card').innerHTML) start(); else reset(); };
$('#sheet').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const {k,v} = b.dataset; if (k === 'snd') { if ($('#snd').hidden) sndOpen(); return; }
  if (k === 'two') { S.set.two = v === 'true'; save(); open(P.p.id); return; } if (k === 'hand') { P.hand = v; again(); } else if (k === 'view') S.set.view = v; else if (k === 'kb') { S.set.kb = v; playKb(P.lo, P.hi); } else if (k === 'metro') S.set.metro = v === 'true'; else { S.set.labels = v !== 'no'; if (v !== 'no') S.set.names = v; kb.label(); } save(); sheet(); };

// ---------- dibujo ----------
let col = {}; const recol = () => { col = {ink:css('--ink'), r:css('--r'), l:css('--l'), line:css('--line'), soft:css('--soft'), paper:css('--paper'), bg:css('--bg')}; };
new MutationObserver(recol).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']}); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', recol); recol();
function size(c, x) { const d = devicePixelRatio||1, w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w*d) || c.height !== Math.round(h*d)) { c.width = Math.round(w*d); c.height = Math.round(h*d); } x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,w,h); return [w,h]; }
const mus = (x, s, px, py, sz, al = 'center') => { x.font = `${sz}px "Noto Music"`; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(s, px, py); };
function staff(x, top, g, x0, x1, bass) { x.strokeStyle = col.ink; x.globalAlpha = .55; x.lineWidth = 1; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(x0, top+i*g); x.lineTo(x1, top+i*g); x.stroke(); } x.globalAlpha = 1; }
const clef = (x, top, g, px, bass) => { x.fillStyle = col.ink; if (bass) mus(x, '𝄢', px, top+g*4, g*4.05, 'left'); else mus(x, '𝄞', px, top+g*4, g*4.05, 'left'); };
const yOf = (n, top, g, bass) => top+4*g-(n.step-(bass ? 18 : 30))*g/2;
function head(x, px, y, g, d, c, top) { x.fillStyle = x.strokeStyle = c;
  x.save(); x.strokeStyle = col.ink; x.globalAlpha *= .6; x.lineWidth = 1; for (let l = top-g; l >= y-1; l -= g) { x.beginPath(); x.moveTo(px-g, l); x.lineTo(px+g, l); x.stroke(); } for (let l = top+5*g; l <= y+1; l += g) { x.beginPath(); x.moveTo(px-g, l); x.lineTo(px+g, l); x.stroke(); } x.restore();
  x.save(); x.translate(px, y); x.rotate(-.35); x.beginPath(); x.ellipse(0, 0, g*.64, g*.46, 0, 0, 7); if (d < 2) x.fill(); else { x.lineWidth = g*.2; x.stroke(); } x.restore();
  if ([.75,1.5,3].includes(d)) { x.beginPath(); x.arc(px+g*1.05, y-g*.25, g*.17, 0, 7); x.fill(); } }
function draw() { const [w,h] = size(cv, cx); if (S.set.view === 'fall') return drawFall(w, h);
  const x = cx, p = P.p, both = p.R && p.L, g = Math.min(14, h/(both ? 25 : 15)), need = both ? 15*g : 4*g, y0 = (h-need)/2, tR = y0, tL = both ? y0+11*g : y0;
  const min = Math.min(...p.notes.map(n => n.d)), pb = min < .5 ? g*13 : min < 1 ? g*6.5 : g*5.2, x0 = Math.max(w*.24, g*9), X = t => x0+(t-P.dcur)*pb;
  if (P.from > 0 || P.to < p.len) { x.fillStyle = col.bg; x.globalAlpha = .45; x.fillRect(X(P.from)-g*1.4, y0-g*3, X(P.to)-X(P.from), need+g*6); x.globalAlpha = 1; }
  if (p.R) staff(x, tR, g, 0, w); if (p.L) staff(x, tL, g, 0, w, 1);
  x.strokeStyle = col.ink; x.fillStyle = col.soft; for (let i = 0; i <= P.nb; i++) { const t = i === P.nb ? p.len : barStart(i), bx = X(t)-g*1.5; if (bx < 0 || bx > w) continue; x.globalAlpha = .6; x.lineWidth = i === P.nb ? 4 : 1.2; x.beginPath(); x.moveTo(bx, p.R ? tR : tL); x.lineTo(bx, (p.L ? tL : tR)+4*g); x.stroke(); x.globalAlpha = 1; if (i < P.nb && !(p.pick && !i)) { x.font = '600 13px Figtree'; x.textAlign = 'left'; x.fillText(p.pick ? i : i+1, bx+4, y0-g*3.3); } }
  for (const r of p.rests) { const px = X(r.t)+(r.d >= 2 ? r.d*pb/2-g*1.2 : 0); if (px < -50 || px > w+50) continue; const t = r.hand === 'R' ? tR : tL; x.fillStyle = col.soft; if (r.d >= 2) x.fillRect(px-g*.6, r.d >= 3 ? t+g : t+1.5*g, g*1.2, g*.5); else mus(x, r.d >= 1 ? '𝄽' : r.d >= .5 ? '𝄾' : '𝄿', px, t+4*g, g*4); }
  for (const [T, top, ba, c0] of [[p.R,tR,0,col.r],[p.L,tL,1,col.l]]) { if (!T) continue; const dim = P.hand !== 'B' && P.hand !== (ba ? 'L' : 'R'); const acc = {}; let cb = -1; const ch = [];
    for (const n of T.notes) { const b = barAt(n.t); if (b !== cb) { cb = b; for (const k in acc) delete acc[k]; } const sh = (acc[n.step]||0) !== n.acc; acc[n.step] = n.acc; const px = X(n.t), y = yOf(n, top, g, ba);
      const l = ch.at(-1); if (l && l.t === n.t) l.n.push(y); else ch.push({t:n.t, d:n.d, n:[y], s:n.s}); if (n.s) ch.at(-1).s = n.s; if (px < -60 || px > w+60) continue;
      x.globalAlpha = dim ? .3 : n.s === 1 ? .35 : 1; const c = n.s < 0 ? col.soft : c0; head(x, px, y, g, n.d, c, top);
      if (sh) mus(x, n.acc > 0 ? '♯' : n.acc < 0 ? '♭' : '♮', px-g*1.5, y+g*.75, g*2.4);
      if (n.s < 0) { x.strokeStyle = col.ink; x.lineWidth = 2; x.beginPath(); x.moveTo(px-g*.8, y-g*.8); x.lineTo(px+g*.8, y+g*.8); x.moveTo(px+g*.8, y-g*.8); x.lineTo(px-g*.8, y+g*.8); x.stroke(); }
      if (n.f) { x.fillStyle = col.ink; x.font = `700 ${Math.max(13,g*1.15)}px Figtree`; x.textAlign = 'center'; x.fillText(n.f, px, ba ? top+g*7.6 : top-g*1.9); } }
    for (let i = 0; i < ch.length; i++) { const c = ch[i]; if (c.d >= 4) continue; const gr = [c], u = p.beats === 1.5 ? 1.5 : 1, bt = q => Math.floor((q.t-p.pick)/u+.001); if (c.d < 1) while (ch[i+1] && ch[i+1].d < 1 && bt(ch[i+1]) === bt(c) && ch[i+1].t <= ch[i].t+ch[i].d+.26) gr.push(ch[++i]);
      if (X(gr.at(-1).t) < -80 || X(c.t) > w+80) continue; const ys = gr.flatMap(q => q.n), mid = top+2*g, upS = ys.reduce((a,b) => a+b)/ys.length > mid-1, sx = q => X(q.t)+(upS ? g*.58 : -g*.58), end = upS ? Math.min(...ys)-g*3.2 : Math.max(...ys)+g*3.2;
      x.strokeStyle = x.fillStyle = c0; x.globalAlpha = dim ? .3 : gr.every(q => q.s) ? .35 : 1; x.lineWidth = Math.max(1.3, g*.13); for (const q of gr) { x.beginPath(); x.moveTo(sx(q), upS ? Math.max(...q.n) : Math.min(...q.n)); x.lineTo(sx(q), end); x.stroke(); }
      const s = upS ? 1 : -1; if (gr.length > 1) { x.fillRect(sx(c), upS ? end : end-g*.45, sx(gr.at(-1))-sx(c), g*.45); gr.forEach((q,j) => { if (q.d < .5) { const o = gr[j+1] || gr[j-1], a = sx(q), b = gr[j+1] && o.d < .5 ? sx(o) : a+(gr[j+1] ? 1 : -1)*g; x.fillRect(Math.min(a,b), end+s*g*.75-(upS ? 0 : g*.45), Math.abs(b-a), g*.45); } }); }
      else if (c.d < 1) for (let k = 0; k < (c.d < .5 ? 2 : 1); k++) { const fy = end+s*k*g*.8; x.lineWidth = g*.28; x.beginPath(); x.moveTo(sx(c), fy); x.quadraticCurveTo(sx(c)+g*.9, fy+s*g*.7, sx(c)+g*.75, fy+s*g*1.8); x.stroke(); } }
    x.globalAlpha = 1; }
  const cw = g*6.4; x.fillStyle = col.paper; x.fillRect(0, 0, cw, h); for (const [T, top, ba] of [[p.R,tR,0],[p.L,tL,1]]) { if (!T) continue; staff(x, top, g, 8, cw+1, ba); clef(x, top, g, 12, ba); x.font = `800 ${g*2.5}px Gabarito`; x.textAlign = 'center'; const [a,b] = p.sig.split('/'); x.fillText(a, g*5, top+g*1.88); x.fillText(b, g*5, top+g*3.88); }
  x.fillStyle = col.r; x.globalAlpha = .16; x.fillRect(x0-g*1.05, y0-g*3, g*2.1, need+g*6); x.globalAlpha = 1; }
function drawFall(w, h) { const x = cx, p = P.p, pb = Math.min(110, h/3.2)*(p.beats === 1.5 ? 1.7 : 1), off = kb.off(); x.strokeStyle = col.line; x.lineWidth = 1;
  for (let i = 0; i < P.nb; i++) { const y = h-(barStart(i)-P.dcur)*pb; if (y > 0 && y < h) { x.beginPath(); x.moveTo(0,y); x.lineTo(w,y); x.stroke(); } }
  for (const n of p.notes) { const y = h-(n.t-P.dcur)*pb, hh = n.d*pb-4; if (y < 0 || y-hh > h+4) continue; const nx = off+kb.x(n.midi)+2, nw = kb.kw(n.midi)-4; x.globalAlpha = active(n) ? (n.s === 1 ? .45 : 1) : .3; x.fillStyle = n.s < 0 ? col.soft : n.hand === 'R' ? col.r : col.l; x.beginPath(); x.roundRect(nx, y-hh, nw, hh, 7); x.fill(); if (nw > 17 && hh > 20) { x.fillStyle = col.paper; x.font = '700 13px Figtree'; x.textAlign = 'center'; x.fillText(n.f || nm(n.midi), nx+nw/2, y-8); } } x.globalAlpha = 1; }

// ---------- guía ----------
const LVOK = () => { const d = id => S.best[id]?.st; return d('u6a') ? 4 : d('u4d') ? 3 : d('u3d') ? 2 : 1; };
function plan() { if (S.log?.day === day()) return S.log; const done = LES.filter(l => S.best[l.id]?.st), pend = SONGS.filter(s => s.n <= LVOK() && (S.best[s.id]?.st||0) < 3);
  const l = nextL(), w = done.filter(x => x.id !== l.id).at(-1); S.log = {day:day(), ids:[], plan:[w?.id, l.id, (pend[0]||SONGS[0]).id, 'quiz'].filter(Boolean)}; return S.log; }
function logDone(id) { const L = plan(); if (!L.ids.includes(id)) L.ids.push(id); save(); }
const HAND = flip => { const tips = [[24,122,74,196],[58,48,76,150],[96,26,100,150],[134,40,124,150],[172,76,146,162]], c = `var(--${flip ? 'l' : 'r'})`, X = x => flip ? 196-x : x;
  return `<svg viewBox="0 0 196 240" role="img" aria-label="Mano ${flip ? 'izquierda' : 'derecha'}: 1 pulgar, 2 índice, 3 medio, 4 anular, 5 meñique"><path d="M${X(62)} 146Q${X(110)} 128 ${X(160)} 152Q${X(164)} 206 ${X(142)} 240H${X(80)}Q${X(58)} 200 ${X(62)} 146Z" fill="${c}"/>${tips.map(([x,y,u,v],i) => `<line x1="${X(x)}" y1="${y}" x2="${X(u)}" y2="${v}" stroke="${c}" stroke-width="31" stroke-linecap="round"/><text x="${X(x)}" y="${y+7}" text-anchor="middle" font-size="20" font-weight="800" fill="var(--onr)">${i+1}</text>`).join('')}</svg>`; };
let deferred = null; const APP = /github\.io$|^localhost$/.test(location.hostname), alone = () => matchMedia('(display-mode:standalone)').matches;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#inst').hidden = false; });
addEventListener('appinstalled', () => { deferred = null; $('#inst').hidden = true; });
$('#inst').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#inst').hidden = true; };
if (APP) { document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">'); navigator.serviceWorker?.register('sw.js').catch(() => {}); }

// ---------- pantallas ----------
let quiz = null, filt = {q:'', n:0};
const nextL = () => LES.find(l => !S.best[l.id]?.st) || LES.at(-1);
const LV = ['','Inicial','Fácil','Medio','Avanzado'];
function contour(p) { const n = loadPiece(p, !S.set.two).notes.filter(n => n.t < 24), ms = n.map(n => n.midi), a = Math.min(...ms), b = Math.max(...ms), T = Math.max(...n.map(n => n.t+n.d)); return `<svg viewBox="0 0 240 44" preserveAspectRatio="none" aria-hidden="true">${n.map(n => `<rect x="${(n.t/T*240).toFixed(1)}" y="${(38-(n.midi-a)/(b-a)*36).toFixed(1)}" width="${Math.max(1.5,n.d/T*240-1).toFixed(1)}" height="4" fill="var(--${n.hand.toLowerCase()})"/>`).join('')}</svg>`; }
const V = {
 inicio() { const l = nextL(), done = LES.filter(l => S.best[l.id]?.st).length, st = Object.values(S.best).reduce((a,b) => a+b.st, 0), wk = Array.from({length:7}, (_,i) => { const d = new Date(); d.setDate(d.getDate()-6+i); return [d.toLocaleDateString('es',{weekday:'narrow'}).toUpperCase(), Math.round((S.days[day(d)]||0)/60)]; }), mx = Math.max(10, ...wk.map(w => w[1]));
  $('#main').innerHTML = `<section class="hero"><div class="in"><h1>Aprende piano tocando</h1><p>Lee la partitura, toca, y la app te espera hasta que aciertes. Usa tu piano con el micrófono, la pantalla o las teclas del computador.</p><div class="row">${S.set.ready ? `<a class="btn" href="#p-${l.id}">${done ? 'Seguir' : 'Empezar'}: ${l.t}</a><a class="btn alt" href="#guia">Rutina de hoy</a>` : `<a class="btn" href="#guia">Prepara tu teclado</a><a class="btn alt" href="#p-${l.id}">${l.t}</a>`}<a class="btn alt" href="#canciones">Ver las ${SONGS.length} obras</a></div></div><div class="fall" aria-hidden="true"></div><div id="hk"></div></section>
  <section class="band paper"><div class="in stats"><div><span class="big">${streak()}</span>días seguidos</div><div><span class="big">${done}</span>de ${LES.length} lecciones</div><div><span class="big">${st}</span>estrellas</div><div class="week" role="img" aria-label="Minutos de práctica de los últimos siete días: ${wk.map(w => w[1]).join(', ')}">${wk.map(([d,m]) => `<div>${m || ''}<i style="height:${m/mx*46}px"></i>${d}</div>`).join('')}</div></div></section>`;
  $('#hk').style.cssText = 'height:clamp(130px,26vh,230px)'; const k = makeKb($('#hk'), innerWidth < 700 ? 60 : 48, 76, 36); k.box.style.height = '100%';
  const tune = loadPiece(SONGS.find(s => s.id === 'canon')).notes.filter(n => n.t >= 16 && n.t < 28).map(n => ({...n, t:n.t-16})), F = $('.fall'), lay = () => { const H = F.clientHeight, u = H/9; F.innerHTML = tune.map(n => { const m = n.hand === 'L' && innerWidth < 700 ? 0 : n.midi; return m && k.el[m] ? `<i style="left:${k.off()+k.x(m)+3}px;width:${k.kw(m)-6}px;bottom:${n.t*u}px;height:${n.d*u-4}px;background:var(--${n.hand.toLowerCase()})"></i>` : ''; }).join(''); }; const fro = new ResizeObserver(lay); fro.observe(F); lay(); },
 guia() { const L = plan(), items = L.plan.map((id,i) => { const p = ALL.find(x => x.id === id); return id === 'quiz' ? {h:'#entreno', a:'Lee notas', t:'Entreno de un minuto', m:2, id} : p && {h:'#p-'+id, a:LES.includes(p) ? (id === L.plan.filter(x => LES.some(l => l.id === x)).at(-1) ? 'Aprende' : 'Calienta') : 'Toca una obra', t:p.t, m:LES.includes(p) ? (id === L.plan[0] && L.plan.length > 3 ? 3 : 5) : 5, id}; }).filter(Boolean), n = items.filter(i => L.ids.includes(i.id)).length;
  $('#main').innerHTML = `<section class="band"><div class="in"><h1>Guía para tu teclado</h1><p style="margin-top:12px">Pon la tablet en el atril. Tú tocas el teclado real, y la app te dice qué tecla sigue y escucha si acertaste.</p></div></section><div id="gk"></div>
  <section class="band paper"><div class="in two"><div><h2>Encuentra el do central</h2><ol><li>Enciende el teclado y elige el sonido de piano, que suele ser el tono 00.</li><li>Detén el ritmo automático y deja el volumen a la mitad.</li><li>Busca los grupos de dos teclas negras. La blanca a la izquierda de cada grupo es un do.</li><li>Cuenta los do desde la izquierda. En 61 teclas, el central es el tercero.</li></ol></div>
  <div class="cal"><p id="calS" role="status">${S.set.ready ? 'Tu teclado ya está listo. Puedes repetir la prueba cuando quieras.' : 'Toca el botón, permite el micrófono y luego presiona el tercer do de tu teclado.'}</p><div class="row"><button class="btn" id="cal">Escuchar mi teclado</button><button class="btn alt" id="calN">Ya lo encontré</button></div></div></div></section>
  <section class="band"><div class="in"><h2>Tu rutina de hoy</h2><p style="margin-top:8px">${n === items.length ? 'Rutina completa. Vuelve mañana para seguir la racha.' : `Unos ${items.reduce((a,i) => a+i.m, 0)} minutos. Llevas ${n} de ${items.length}.`}</p><div class="rut">${items.map(i => `<a href="${i.h}" class="${L.ids.includes(i.id) ? 'ok' : ''}"><span>${i.a}</span><b>${i.t}</b><em>${L.ids.includes(i.id) ? 'Hecho' : i.m+' min'}</em></a>`).join('')}</div></div></section>
  <section class="band paper"><div class="in two"><div><h2>Los dedos tienen número</h2><p style="margin-top:12px">El 1 es el pulgar y el 5 el meñique, en las dos manos. Las lecciones muestran ese número sobre cada nota.</p><ul><li>Siéntate con los codos a la altura de las teclas.</li><li>Curva los dedos, como si sostuvieras una pelota.</li><li>Empieza lento. Baja la velocidad si fallas dos veces en el mismo lugar.</li></ul></div><div class="hands"><figure>${HAND(1)}<figcaption>Izquierda</figcaption></figure><figure>${HAND(0)}<figcaption>Derecha</figcaption></figure></div></div></section>
  <section class="band"><div class="in"><h2>Qué aprenderás en seis semanas</h2><div class="weeks">${UNITS.map((u,i) => { const d = u.ls.filter(l => S.best[l.id]?.st).length; return `<div><span>Semana ${i+1}</span><b>${u.t}</b><span>${['María tenía un corderito','Himno de la alegría','Martinillo','Noche de paz','Canon','Minueto en sol'][i]}</span><i class="bar"><i style="width:${d/u.ls.length*100}%"></i></i><span>${d} de ${u.ls.length} lecciones</span></div>`; }).join('')}</div></div></section>
  ${alone() ? '' : `<section class="band paper"><div class="in"><h2>Pon el ícono en tu pantalla</h2><ol><li>Abre el menú ⋮ de Chrome.</li><li>Toca ${APP ? '«Instalar app» o ' : ''}«Agregar a la pantalla principal».</li><li>Confirma. Marfil quedará junto a tus otras apps.</li></ol></div></section>`}`;
  $('#gk').style.cssText = 'height:clamp(120px,24vh,210px)'; const k = makeKb($('#gk'), 36, 96, 22); k.box.style.height = '100%'; k.see(60); const c = k.el[60]; c.classList.add('eR');
  const good = t => { S.set.ready = true; S.set.kb = '61'; save(); $('#calS').textContent = t; };
  $('#calN').onclick = () => { micOff(); good('Listo. La app mostrará tus 61 teclas. Sigue con la rutina de hoy.'); };
  $('#cal').onclick = async () => { audio(); const old = S.set.oct; S.set.oct = 0; let got = false; sink = (m, via) => { if (!via) return {}; if (m%12) { $('#calS').textContent = `Escuché ${nm(m)}. Busca la tecla blanca a la izquierda de dos negras.`; return {bad:1}; }
      const o = (60-m)/12; if (Math.abs(o) > 2) return {}; got = true; S.set.oct = o; S.set.mic = true; setTimeout(micOff, 0); good('Ese es tu do central. La app ya reconoce tu teclado y escuchará sola en cada lección.'); return {}; };
    $('#calS').textContent = 'Permite el micrófono si Chrome lo pide.'; await micOn(); if (!mic) { S.set.oct = old; $('#calS').textContent = 'No pude usar el micrófono. Si acabas de dar permiso, toca el botón otra vez. También puedes seguir con «Ya lo encontré».'; return; }
    $('#calS').textContent = 'Escuchando. Presiona el tercer do desde la izquierda.'; setTimeout(() => { if (!got && $('#calS') && mic && !P) { micOff(); S.set.oct = old; $('#calS').textContent = 'No reconocí el do. Sube el volumen del teclado, acerca la tablet y prueba otra vez.'; } }, 25000); }; },
 camino() { const nx = nextL().id; $('#main').innerHTML = `<section class="band"><div class="in"><h1>Camino</h1>${UNITS.map(u => `<section class="unit"><div><h2>${u.t}</h2><p>${u.d}</p></div><div class="les" style="${innerWidth > 760 ? `grid-template-columns:repeat(${u.ls.length},minmax(0,1fr))` : ''}">${u.ls.map(l => `<a href="#p-${l.id}" class="${l.id === nx ? 'next' : ''}">${l.t}${l.id === nx ? '<small>Sigue aquí</small>' : star(S.best[l.id]?.st||0)}</a>`).join('')}</div></section>`).join('')}</div></section>`; },
 canciones() { $('#main').innerHTML = `<section class="band paper" style="min-height:calc(100% - 64px)"><div class="in"><h1>Canciones</h1><div class="row filt"><input id="q" type="search" placeholder="Buscar obra o autor" aria-label="Buscar obra o autor"><div class="seg">${['Todas',...LV.slice(1)].map((l,i) => `<button class="chip" data-n="${i}">${l}</button>`).join('')}</div><div class="seg" role="group" aria-label="Versión"><button class="chip" data-two="false">Una mano</button><button class="chip" data-two="true">Dos manos</button></div></div><div id="list"></div><p style="margin-top:18px;color:var(--soft)">Obras de dominio público en arreglos sencillos.</p></div></section>`;
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(), lst = () => { $$('[data-two]').forEach(b => b.setAttribute('aria-pressed', b.dataset.two === String(S.set.two))); $$('[data-n]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === filt.n)); $('#list').innerHTML = SONGS.filter(s => (!filt.n || s.n === filt.n) && norm(s.t+' '+s.c).includes(norm(filt.q))).map(s => `<a class="song" href="#p-${s.id}"><div><b>${s.t}</b><span>${s.c}</span></div>${contour(s)}<span class="lv">${LV[s.n]}</span>${star(S.best[s.id]?.st||0)}</a>`).join('') || '<p>Ninguna obra coincide. Prueba con otro nombre o nivel.</p>'; };
  $('#q').value = filt.q; $('#q').oninput = e => { filt.q = e.target.value; lst(); }; $$('[data-n]').forEach(b => b.onclick = () => { filt.n = +b.dataset.n; lst(); }); $$('[data-two]').forEach(b => b.onclick = () => { S.set.two = b.dataset.two === 'true'; save(); lst(); }); lst(); },
 libre() { $('#main').innerHTML = `<section class="band"><div class="in"><h1>Piano libre</h1><p style="margin-top:12px">Toca lo que quieras y graba una idea. En el computador, la fila Z–M es la octava grave y la fila Q–P la aguda.</p><div class="row" style="margin-top:18px"><button class="btn" id="rec">Grabar</button><button class="btn alt" id="rp" disabled>Reproducir</button><button class="chip" id="od">Octava −</button><button class="chip" id="ou">Octava +</button></div><p class="big" id="now" style="margin-top:20px;min-height:1.1em" aria-live="polite"></p></div></section><div id="fk" style="height:clamp(170px,38vh,320px)"></div>`;
  shift = 48; const mk = () => { const k = makeKb($('#fk'), 36, 84, 40); k.box.style.height = '100%'; k.see(64); }; mk(); let tape = [], t0 = 0, ts = [];
  const CH = {'0,4,7':'mayor','0,3,7':'menor','0,3,6':'disminuido','0,4,8':'aumentado','0,4,7,10':'séptima','0,3,7,10':'menor séptima','0,4,7,11':'séptima mayor'};
  sink = m => { if (t0) tape.push([performance.now()-t0, m]); setTimeout(() => { const on = [...new Set(Object.values(held).map(h => +h.el?.dataset.m).filter(Boolean))].sort((a,b) => a-b), pcs = [...new Set(on.map(m => m%12))]; let s = on.map(nm).join(' '); for (const r of pcs) { const c = CH[pcs.map(p => (p-r+12)%12).sort((a,b) => a-b)]; if (c) { s = `${nm(r)} ${c}`; break; } } if ($('#now')) $('#now').textContent = s; }, 20); };
  $('#rec').onclick = () => { if (t0) { t0 = 0; $('#rec').textContent = 'Grabar'; $('#rp').disabled = !tape.length; } else { ts.forEach(clearTimeout); tape = []; t0 = performance.now(); $('#rec').textContent = 'Detener'; } };
  $('#rp').onclick = () => { ts.forEach(clearTimeout); const a = tape[0][0], k = kb; ts = tape.map(([t,m]) => setTimeout(() => { if (kb !== k) return; sound(m, .8, .7); k.el[m]?.classList.add('on'); setTimeout(() => k.el[m]?.classList.remove('on'), 220); }, t-a)); };
  const oc = d => { shift = Math.max(24, Math.min(60, shift+d)); kb.label(); kb.see(shift+14); }; $('#od').onclick = () => oc(-12); $('#ou').onclick = () => oc(12); },
 entreno() { $('#main').innerHTML = `<section class="band paper"><div class="in quiz"><h1>Entreno de un minuto</h1><div class="seg" style="justify-content:center">${[['sol','Clave de sol'],['fa','Clave de fa'],['oido','De oído']].map(([k,t]) => `<button class="chip" data-q="${k}">${t}${S.quiz[k] ? `, récord ${S.quiz[k]}` : ''}</button>`).join('')}</div><canvas id="qc" role="img" aria-label="Nota por leer"></canvas><p id="qm" role="status">Elige una prueba. Tienes 60 segundos para acertar todas las notas que puedas.</p></div></section><div id="qk" style="height:clamp(140px,30vh,240px)"></div>`;
  shift = 60; const k = makeKb($('#qk'), 60, 76, 36); k.box.style.height = '100%'; const c = $('#qc'), x = c.getContext('2d'); let kind = 'sol', tmr = 0, pend = 0;
  const paint = () => { if (!c.isConnected) return; const [w,h] = size(c, x), g = 14, top = h/2-g*2, ba = kind === 'fa', m = quiz?.m; if (kind === 'oido') { x.fillStyle = col.ink; x.font = '800 44px Gabarito'; x.textAlign = 'center'; x.fillText(quiz ? '?' : '', w/2, h/2+14); x.font = '600 16px Figtree'; x.fillText('Suena un do y luego la nota que buscas', w/2, h/2+60); } else { staff(x, top, g, 10, w-10); clef(x, top, g, 20, ba); if (m) { const step = (Math.floor(m/12)-1)*7+[0,0,1,1,2,3,3,4,4,5,5,6][m%12], y = yOf({step}, top, g, ba); head(x, w/2, y, g, 1, ba ? col.l : col.r, top); } }
    if (quiz) { const s = Math.max(0, (quiz.end-performance.now())/60000); x.fillStyle = col.r; x.fillRect(10, h-8, (w-20)*s, 6); } };
  const askN = () => { const lo = kind === 'fa' ? 41 : kind === 'sol' ? 60 : 60, hi = kind === 'fa' ? 60 : kind === 'sol' ? 79 : 72; let m; do m = lo+Math.floor(Math.random()*(hi-lo+1)); while (isB(m) || m === quiz.m); quiz.m = m; quiz.miss = 0; if (kind === 'oido') { sound(60,.7,.6); pend = setTimeout(() => quiz && sound(m,.8,.9), 650); } paint(); };
  sink = m => { if (!quiz?.m) return {}; if (m%12 === quiz.m%12) { if (!quiz.miss) quiz.ok++; $('#qm').textContent = `Bien, ${nm(m)}. Llevas ${quiz.ok}.`; clearTimeout(pend); const q = quiz; setTimeout(() => quiz === q && askN(), 250); return {}; } quiz.miss = 1; $('#qm').textContent = `Eso es ${nm(m)}. Prueba otra vez.`; return {bad:1}; };
  $$('[data-q]').forEach(b => b.onclick = () => { audio(); if (b.dataset.q === 'oido') micOff(); else if (S.set.mic) micOn(); clearInterval(tmr); clearTimeout(pend); kind = b.dataset.q; $$('[data-q]').forEach(o => o.setAttribute('aria-pressed', o === b)); quiz = {ok:0, end:performance.now()+60000}; $('#qm').textContent = 'Toca la nota en el teclado. Vale en cualquier octava.'; askN();
    const q = quiz; tmr = setInterval(() => { if (quiz !== q) return clearInterval(tmr); if (performance.now() > q.end) { clearInterval(tmr); quiz = null; const rec = q.ok > (S.quiz[kind]||0); if (rec) S.quiz[kind] = q.ok; addTime(60); logDone('quiz'); micOff(); $('#qm').textContent = `Tiempo. ${q.ok} aciertos a la primera${rec ? ', nuevo récord' : ''}.`; } paint(); }, 100); });
  document.fonts?.load('40px "Noto Music"', '𝄞').then(paint); paint(); }
};
function route() { const h = location.hash.slice(1), id = h.startsWith('p-') && h.slice(2);
  Object.keys(held).forEach(up);
  if (id && ALL.some(p => p.id === id)) { back = SONGS.some(s => s.id === id) ? 'canciones' : 'camino'; if (!$('#main').innerHTML) V[back](); open(id); return; }
  if (P) { exit(); return; } micOff();
  quiz = null; kb = null; sink = () => {}; shift = 48; const v = V[h] ? h : 'inicio'; $$('nav a').forEach(a => a.getAttribute('href') === '#'+v ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current')); V[v](); scrollTo(0,0); }
addEventListener('hashchange', route); addEventListener('pagehide', () => { try { localStorage.marfil = JSON.stringify(S); } catch {} });
document.fonts?.load('40px "Noto Music"', '𝄞𝄢𝄽'); route();
window.__t = {get P() { return P; }, get pool() { return pool; }, S, wanted, pitch};
}
