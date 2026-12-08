/* Château d’Herbelon — page « Le vent du lac » : le vent mesuré au lac, et le petit jeu de kite qui le suit */
(function () {
'use strict';
const EN = document.documentElement.lang === 'en';
const DICT = {"KITE AU CHATEAU": "KITE AT THE CHATEAU", "REMONTEZ AU VENT,": "SAIL UPWIND,", "SAUTEZ, TOURNEZ": "JUMP AND SPIN", "LE VENT EST REEL": "THE WIND IS REAL", "VENT SIMULE": "SIMULATED WIND", "PAS DE VENT,": "NO WIND,", "PAS DE KITE.": "NO KITE.", "BOUTON : SIMULER DU VENT": "BUTTON: SIMULATE WIND", "OU PARTIR A LA NAGE ?": "OR GO FOR A SWIM?", "ESPACE : A LA NAGE": "SPACE: SWIM", "ESPACE OU SAUTER": "SPACE OR JUMP", "FIN DE SESSION": "SESSION OVER", "AU VENT ": "UPWIND ", "FIGURES ": "TRICKS ", "RECORD ": "BEST ", "PAS DE VENT AUJOURD’HUI": "NO WIND TODAY", "REVENEZ AVEC LE VENT,": "COME BACK WITH THE WIND,", "OU SIMULEZ-EN UN.": "OR SIMULATE SOME.", "A LA NAGE…": "SWIMMING…", "C’EST PARTI !": "LET’S GO!", "PLOUF…": "SPLASH…", "RAFALE !": "GUST!", "SAUT DE LA MIRA +300": "OVER LA MIRA +300", "CHUTE ! RECEPTION DE TRAVERS": "WIPEOUT! SIDEWAYS", "VIREMENT": "TACK", "DEMI-TOUR": "GYBE", "PAS ASSEZ DE VITESSE": "NOT ENOUGH SPEED", "CHUTE SUR LA RIVE !": "WIPEOUT ON THE SHORE!", "CHUTE ! LA MIRA PASSE": "WIPEOUT! LA MIRA", "CITRONNADE ! +150": "LEMONADE! +150", "SANTE !": "CHEERS!", "PAS DE VENT, PAS DE SAUT": "NO WIND, NO JUMP", "SIRENE AU LOIN…": "SIREN IN THE DISTANCE…", "BAIGNADE INTERDITE": "NO SWIMMING HERE", "RENTREZ BOIRE UN VERRE": "GO BACK FOR A DRINK", "CITRONNADE": "LEMONADE", "CITRONNADE !": "LEMONADE!", "SAUT": "JUMP", " RETOUR": " BACK", "TORNADE !!!": "TORNADO !!!", "VENT SIMULE 18 KM/H": "SIMULATED 18 KM/H", "PAUSE": "PAUSED"};
const tr = s => EN && DICT[s] != null ? DICT[s] : s;
const API = 'https://api.pioupiou.fr/v1/live/1506';
const cv = document.getElementById('vt-screen'); if (!cv) return;
const g = cv.getContext('2d');
const W = 168, H = 224;
g.imageSmoothingEnabled = false;
const $ = id => document.getElementById('vt-' + id);
const DIRS = EN ? ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'] : ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'];
const dirName = h => DIRS[Math.round(((h % 360) + 360) % 360 / 22.5) % 16];
const TAU = Math.PI * 2, D2R = Math.PI / 180;

/* ---------- vent mesuré à la balise du club SRVG (OpenWindMap n° 1506) ---------- */
const wind = { avg: 0, max: 0, dir: 180, age: null, live: false, offline: false };
function verdict(w) {
  if (wind.offline) return EN ? 'Check back a little later, or simulate some wind to play.' : 'Revenez un peu plus tard, ou simulez du vent pour jouer.';
  if (w < 8) return EN ? 'Flat calm. No wind, no kite: time for a coffee on the terrace.' : 'Pétole. Pas de vent, pas de kite : c’est l’heure d’un café en terrasse.';
  if (w < 15) return EN ? 'A light breeze. Out come the big sails.' : 'Petite brise. Les grandes voiles sortent.';
  if (w < 25) return EN ? 'A good wind. The kites are out.' : 'Joli vent. Les kites sont de sortie.';
  if (w < 35) return EN ? 'It’s blowing! The regulars are already on the water.' : 'Ça souffle ! Les habitués sont déjà sur l’eau.';
  return EN ? 'Strong wind. Quite a show from the terrace.' : 'Coup de vent. Spectacle garanti depuis la terrasse.';
}
function showWind() {
  if (wind.offline) {
    $('spd').textContent = '–';
    $('facts').textContent = EN ? 'The anemometer is not answering right now.' : 'L’anémomètre ne répond pas pour le moment.';
  } else {
    $('spd').textContent = Math.round(wind.avg);
    const when = wind.age == null ? '' : wind.age < 1 ? (EN ? 'just now' : 'à l’instant') : (EN ? wind.age + ' min ago' : 'il y a ' + wind.age + ' min');
    $('facts').textContent = (EN ? 'Gusts ' : 'Rafales ') + Math.round(wind.max) + ' km/h · ' + (EN ? 'from the ' : 'vient du ') + dirName(wind.dir) + (when ? ' · ' + when : '');
  }
  $('verdict').textContent = verdict(wind.avg);
  $('arrow').setAttribute('transform', 'rotate(' + (wind.dir + 180) + ')');
  $('led').setAttribute('class', 'vt-led' + (wind.live ? '' : ' off'));
  $('src').textContent = wind.live ? (EN ? 'Live from the lake' : 'En direct du lac') : (EN ? 'Anemometer offline' : 'Anémomètre muet');
  syncSim();
}
async function fetchWind() {
  try {
    const m = (await (await fetch(API, { cache: 'no-store' })).json()).data;
    const ms = m.measurements, age = Math.round((Date.now() - Date.parse(ms.date)) / 60000);
    if (m.status.state !== 'on' || age > 90 || ms.wind_speed_avg == null) throw new Error('muet');
    Object.assign(wind, { avg: ms.wind_speed_avg, max: ms.wind_speed_max ?? ms.wind_speed_avg, dir: ms.wind_heading ?? 0, age, live: true, offline: false });
  } catch (e) { Object.assign(wind, { avg: 0, max: 0, live: false, offline: true, age: null }); }
  showWind();
}

/* ---------- le lac, d’après son contour OpenStreetMap (nord en haut, 1 px ≈ 7 m, élargi de 40 %) ---------- */
const LAKE = '0,22,17,3,31,0,49,8,63,30,75,21,89,32,116,32,132,44,150,73,183,75,212,68,219,75,212,113,225,127,217,141,214,176,247,147,246,137,278,105,297,100,338,108,368,76,373,80,387,73,411,50,433,43,464,53,471,46,481,51,508,39,532,43,544,40,556,25,581,16,642,6,683,13,689,19,737,7,757,13,771,34,789,41,827,27,885,23,985,53,1027,56,1044,83,1121,88,1038,84,1023,71,1021,60,982,56,966,49,949,52,883,30,859,35,838,32,772,50,749,38,742,22,692,32,640,15,593,28,581,26,577,32,562,35,550,48,504,50,483,66,417,59,405,83,385,98,376,112,379,116,360,122,361,129,330,125,318,130,302,165,307,171,295,169,285,183,229,219,216,239,222,276,231,281,245,279,238,291,251,292,246,304,262,310,241,311,232,317,245,320,225,328,222,359,232,365,217,372,212,390,216,402,202,411,206,422,223,432,217,440,221,453,234,463,225,464,223,477,207,485,217,502,204,519,217,524,212,530,221,554,227,555,215,570,211,597,214,608,233,617,235,625,281,646,275,655,281,665,274,671,298,720,293,731,303,752,296,776,277,779,280,795,290,804,302,804,307,817,314,820,326,838,322,857,331,870,355,875,377,892,375,913,386,938,385,954,376,964,333,973,326,982,306,982,301,981,302,970,292,967,297,959,349,942,341,932,342,908,337,905,346,899,329,890,315,891,320,885,305,885,291,876,297,844,280,818,263,811,235,810,246,802,236,791,247,791,242,779,272,753,268,739,242,730,273,719,261,709,259,697,245,689,228,694,242,680,243,663,222,643,217,628,189,618,179,632,169,631,162,614,169,604,149,603,161,594,143,576,117,582,118,571,94,564,74,572,93,555,130,557,124,539,130,539,124,530,130,527,124,514,130,510,125,509,120,516,101,510,93,516,95,507,84,497,106,504,120,492,133,437,139,432,135,427,144,405,137,399,142,400,148,362,158,349,165,326,155,323,165,318,169,295,167,251,163,251,175,210,187,194,189,158,198,127,191,112,195,82,142,80,124,58,120,38,82,35,75,27,61,37,36,3,19,6,3,30,0,22'.split(',').map(Number);
const M = 30, KX = 1.4 * Math.cos(44.91 * D2R) * 111320 / 7 / 1e4, KY = 110540 / 7 / 1e4, SPAN = 983;
const poly = []; for (let i = 0; i < LAKE.length; i += 2) poly.push([M + LAKE[i] * KX, M + (SPAN - LAKE[i + 1]) * KY]);
const WW = Math.ceil(Math.max(...poly.map(p => p[0])) + M), WH = Math.ceil(Math.max(...poly.map(p => p[1])) + M);
const spans = Array.from({ length: WH }, () => []);
for (let i = 0; i < poly.length - 1; i++) {
  const [x1, y1] = poly[i], [x2, y2] = poly[i + 1];
  if (y1 === y2) continue;
  for (let y = Math.ceil(Math.min(y1, y2) - 0.5); y + 0.5 <= Math.max(y1, y2); y++) {
    const yy = y + 0.5; if (yy < Math.min(y1, y2) || y < 0 || y >= WH) continue;
    spans[y].push(x1 + (yy - y1) * (x2 - x1) / (y2 - y1));
  }
}
spans.forEach(r => r.sort((a, b) => a - b));
function inLake(x, y, pad = 2) {
  const r = spans[y | 0]; if (!r) return false;
  for (let i = 0; i + 1 < r.length; i += 2) if (x > r[i] + pad && x < r[i + 1] - pad) return true;
  return false;
}
const shoreAt = y => { const r = spans[y | 0] || []; return r.length ? r[0] : 0; };
// le château : 44,8982 N, 5,6742 E, sur la rive ouest
const CHY = Math.round(M + (SPAN - 341.5) * KY), SX = shoreAt(CHY);
const K = 0.13, Wp = (px, py) => [SX + (px - 745) * K, CHY + (py - 257) * K];   // plan du domaine → monde
const STAIR = Wp(684, 499), PONT = { x: shoreAt(STAIR[1]), y: STAIR[1] }, PLAT = { x: PONT.x + 16, y: PONT.y };   // la plateforme flottante
// le trajet de La Mira : la ligne médiane du lac, du barrage au sud
const path = []; {
  let prev = null;
  for (let y = Math.round(M + 8 * KY); y < M + (SPAN - 130) * KY; y += 6) {
    const r = spans[y]; let bestMid = null;
    for (let i = 0; i + 1 < r.length; i += 2) {
      const mid = (r[i] + r[i + 1]) / 2, w = r[i + 1] - r[i];
      if (w < 14) continue;
      if (bestMid === null || (prev !== null ? Math.abs(mid - prev) < Math.abs(bestMid - prev) : w > 0)) bestMid = mid;
    }
    if (bestMid !== null && (prev === null || Math.abs(bestMid - prev) < 30)) { path.push([bestMid, y]); prev = bestMid; }
  }
  for (let k = 0; k < 3; k++) for (let i = 1; i < path.length - 1; i++) path[i][0] = (path[i - 1][0] + path[i][0] + path[i + 1][0]) / 3;
}
const hash = (i, j) => { let h = i * 374761393 + j * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
const inDomain = (x, y) => x > SX - 76 && x < SX && y > CHY - 30 && y < CHY + 56;
// mini-carte
const MS = 0.02, mini = document.createElement('canvas'); mini.width = Math.ceil(WW * MS) + 2; mini.height = Math.ceil(WH * MS) + 2; {
  const m = mini.getContext('2d'); m.fillStyle = '#1f3a2fd0'; m.fillRect(0, 0, mini.width, mini.height);
  m.fillStyle = '#5fd0cc'; for (let y = 0; y < WH; y += 4) { const r = spans[y]; for (let i = 0; i + 1 < r.length; i += 2) m.fillRect(1 + Math.floor(r[i] * MS), 1 + Math.floor(y * MS), Math.max(1, Math.round((r[i + 1] - r[i]) * MS)), 1); }
}


/* ---------- état ---------- */
let state = 'title', t = 0, cam = { x: SX - 100, y: CHY - 110 }, best = 0, simWind = false;
let P = null, mira = { i: 40, d: 1, jumped: false }, gust = 0, gustIn = 400, msgs = [], streaks = [];
const waiter = { w: 1, cd: 0 };          // w : 0 = sur la terrasse, 1 = sur la plateforme, plateau prêt
let gend = null;                          // le bateau de la gendarmerie
try { best = +localStorage.getItem('herbelon-kite-record') || 0; } catch (e) {}
$('best').textContent = (EN ? 'Best ' : 'Record ') + best;
const keys = {};
const kiteOK = () => simWind || (!wind.offline && wind.avg >= 8);
function gw() { const base = simWind ? 18 : wind.avg; return gust > 0 ? base * Math.min(1.6, Math.max(1, (simWind ? 26 : wind.max) / Math.max(base, 1))) : base; }
function upVec() { const a = wind.dir * D2R; return { x: Math.sin(a), y: -Math.cos(a) }; }   // vers d’où vient le vent
const dirOf = h => ({ x: Math.sin(h), y: -Math.cos(h) });                                    // cap : 0 = nord, sens horaire
function angToWind(h) { const u = upVec(), d = dirOf(h); return Math.acos(Math.max(-1, Math.min(1, u.x * d.x + u.y * d.y))); }
function sideOf(h) { const u = upVec(), d = dirOf(h); return Math.sign(u.x * d.y - u.y * d.x) || 1; }
function reachAway() { let h = wind.dir * D2R + Math.PI / 2; if (dirOf(h).x < 0) h += Math.PI; return h; }
function miraPos() {
  const i = Math.max(0, Math.min(path.length - 1.001, mira.i)), a = path[Math.floor(i)], b = path[Math.floor(i) + 1] || a, f = i % 1;
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f };
}
function nearestMid(x, y) {
  const r = spans[y | 0] || []; let mid = x, bd = 1e9;
  for (let i = 0; i + 1 < r.length; i += 2) { const m = (r[i] + r[i + 1]) / 2, dd = Math.min(Math.abs(x - r[i]), Math.abs(x - r[i + 1])); if (dd < bd) { bd = dd; mid = m; } }
  return mid;
}
function towardWater() { const mid = nearestMid(P.x, P.y); let h = wind.dir * D2R + Math.PI / 2; if (dirOf(h).x * (mid - P.x) < 0) h += Math.PI; return h; }
function reset() {
  const swim = !kiteOK();
  P = { mode: swim ? 'swim' : 'kite', x: PLAT.x + 18, y: PLAT.y + 8, h: reachAway(), v: swim ? 0.18 : 0.3, z: 0, air: 0, airDur: 0, spin: 0, take: 0, sw: false,
        rot: 0, forme: 100, pts: 0, up: 0, combo: 0, lastTrick: -999, side: 0, down: 0, drink: 0, swimT: 0 };
  P.side = sideOf(P.h); gend = null;
  const j = path.findIndex(p => p[1] > P.y); mira.d = 1; mira.i = Math.max(0, j - 70);
}
function say(text, color = '#ffffff', life = 90) { msgs.push({ text, color, life }); if (msgs.length > 3) msgs.shift(); }
function trickName(n) { return [tr('SAUT'), '180', '360', '540', '720 !', '900 !!', '1080 !!'][n] || tr('TORNADE !!!'); }
function addCombo(base, label) {
  P.combo = (t - P.lastTrick < 240) ? P.combo + 1 : 1; P.lastTrick = t;
  const pts = base * P.combo; P.pts += pts;
  say(label + (P.combo > 1 ? ' X' + P.combo : '') + ' +' + pts, P.combo > 1 ? '#f2b134' : '#ffffff');
}
function crash(why) { P.down = 90; P.v = 0; P.air = 0; P.z = 0; P.combo = 0; P.forme -= 15; say(why, '#ff9b9b', 80); }
const total = () => P.pts + Math.round(P.up);
function endGame(kind) {
  state = 'over'; P.end = kind || 'forme';
  if (P.mode === 'kite' && total() > best) { best = total(); try { localStorage.setItem('herbelon-kite-record', best); } catch (e) {} }
  $('best').textContent = (EN ? 'Best ' : 'Record ') + best;
}

function updateWaiter() {           // le serveur fait l’aller-retour entre la terrasse et la plateforme
  if (waiter.cd > 0) { waiter.cd--; waiter.w = Math.max(0, waiter.w - 1 / 120); }
  else waiter.w = Math.min(1, waiter.w + 1 / 150);
}
function serve() {                  // arrivée à la plateforme
  P.drink = 100; P.v = 0; P.air = 0; P.z = 0;
}
function update() {
  t++;
  if (--gustIn <= 0 && kiteOK() && (simWind || wind.max > wind.avg + 4)) { gust = 100; gustIn = 300 + Math.random() * 400; if (state === 'play' && P.mode === 'kite') say(tr('RAFALE !'), '#f2b134', 60); }
  if (gust > 0) gust--;
  mira.i += 0.06 * mira.d; if (mira.i > path.length - 2 || mira.i < 1) mira.d *= -1;   // La Mira fait ses allers-retours
  msgs.forEach(m => m.life--); msgs = msgs.filter(m => m.life > 0);
  updateWaiter();
  if (state !== 'play' || keys.pause) return;
  const mp = miraPos();
  if (Math.hypot(mp.x - P.x, mp.y - P.y) > 520 && t % 480 === 0) {      // elle repasse près du joueur
    mira.d = Math.random() < 0.5 ? 1 : -1;
    const j = path.findIndex(p => p[1] > P.y); if (j > 0) mira.i = Math.max(1, Math.min(path.length - 2, j - mira.d * 45));
  }
  if (P.drink > 0) {                // le verre, sur la plateforme
    P.drink--; P.x += (PLAT.x + 8 - P.x) * 0.1; P.y += (PLAT.y + 1 - P.y) * 0.1;
    if (P.drink === 60) {
      P.forme = 100;
      if (P.mode === 'kite') { P.pts += 150; say(tr('CITRONNADE ! +150'), '#bff2c0', 100); } else say(tr('SANTE !'), '#bff2c0', 100);
      waiter.cd = 1500;
    }
    if (P.drink === 0) { if (P.mode === 'swim') { endGame('swim'); return; } P.h = reachAway(); P.side = sideOf(P.h); P.v = 0.3; }
    return;
  }
  if (P.mode === 'swim') { updateSwim(); return; }
  const w = gw(), crant = keys.c && !P.air, turn = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
  P.forme -= 0.011;
  if (P.forme <= 0) { P.forme = 0; endGame('forme'); return; }
  if (P.down > 0) { if (--P.down === 0) { P.h = towardWater(); P.side = sideOf(P.h); P.v = 0.2; P.sw = false; } return; }
  if (P.air > 0) {        // en l’air : on tourne pour les figures
    P.air++; const dh = turn * 0.14; P.h += dh; P.rot += dh; P.spin += dh;   // la planche tourne, et l’élan tourne avec elle
    P.z = Math.sin(Math.PI * P.air / P.airDur);
    if (Math.abs(P.x - mp.x) < 7 && Math.abs(P.y - mp.y) < 16 && !mira.jumped) { mira.jumped = true; P.pts += 300; say(tr('SAUT DE LA MIRA +300'), '#f2b134', 110); }
    if (P.air >= P.airDur) {
      P.air = 0; P.z = 0;
      const f = ((P.rot % TAU) + TAU) % TAU;
      const fwd = f < 1.05 || f > TAU - 1.05, sw = Math.abs(f - Math.PI) < 1.05;
      if (!fwd && !sw) { P.rot = 0; crash(tr('CHUTE ! RECEPTION DE TRAVERS')); }
      else {
        const n = Math.round(Math.abs(P.spin) / Math.PI);
        if (sw) P.sw = !P.sw;                       // planche inversée, même direction
        addCombo(20 + n * 50 + Math.round(P.airDur / 3), trickName(n) + (sw ? (P.sw ? ' SWITCH' : tr(' RETOUR')) : ''));
        P.rot = 0;
      }
      P.side = sideOf(P.h);
    }
  } else {
    P.h += turn * 0.045 * (crant ? 0.6 : 1);
    const a = angToWind(P.h), noGo = crant ? 0.62 : 0.82, base = 0.35 + w / 30;
    let target = a < noGo ? 0.08 : base * Math.pow(Math.sin(Math.min(a, 1.9)), 0.7) * (a > 2.6 ? 0.75 : 1);
    if (crant) target *= 0.82;
    P.v += (target - P.v) * 0.04;
    const s = sideOf(P.h);
    if (s !== P.side) { if (a < Math.PI / 2) addCombo(60, tr('VIREMENT')); else addCombo(30, tr('DEMI-TOUR')); P.side = s; }
    if (keys.jump) { if (P.v > 0.5 && a >= noGo) { P.air = 1; P.airDur = Math.round(42 + w * 1.3); P.spin = 0; P.rot = 0; mira.jumped = false; } else say(tr('PAS ASSEZ DE VITESSE'), '#bdeceb', 50); }
  }
  keys.jump = false;
  // déplacement + dérive sous le vent (le crantage la réduit)
  const d = dirOf(P.h), u = upVec(), leeway = P.air ? 0 : (0.02 + w / 400) * (crant ? 0.25 : 1);
  const dx = d.x * P.v - u.x * leeway, dy = d.y * P.v - u.y * leeway;
  if (inLake(P.x + dx, P.y + dy)) { P.x += dx; P.y += dy; P.up += Math.max(0, dx * u.x + dy * u.y); }
  else if (!P.air) {     // toucher la rive, c’est la chute
    const mid = nearestMid(P.x, P.y); for (let k = 0; k < 12 && !inLake(P.x, P.y, 4); k++) P.x += Math.sign(mid - P.x) || 1;
    crash(tr('CHUTE SUR LA RIVE !'));
  }
  if (!P.air && Math.abs(P.x - mp.x) < 6 && Math.abs(P.y - mp.y) < 14) { crash(tr('CHUTE ! LA MIRA PASSE')); P.x += 14 * (P.x > mp.x ? 1 : -1); if (!inLake(P.x, P.y)) P.x -= 28 * (P.x > mp.x ? 1 : -1); }
  if (!P.air && waiter.w >= 1 && waiter.cd === 0 && Math.abs(P.x - PLAT.x) < 11 && Math.abs(P.y - PLAT.y) < 9) serve();
}
function updateSwim() {             // pas de vent : à la nage… jusqu’à l’arrivée des gendarmes
  P.swimT++;
  if (!gend) {
    const turn = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); P.h += turn * 0.05;
    const d = dirOf(P.h), nx = P.x + d.x * 0.18, ny = P.y + d.y * 0.18;
    if (inLake(nx, ny)) { P.x = nx; P.y = ny; } else P.h += Math.PI / 2;
    if (keys.jump) say(tr('PAS DE VENT, PAS DE SAUT'), '#bdeceb', 50);
    keys.jump = false;
    if (P.swimT === 150) {
      const mid = nearestMid(P.x, P.y); gend = { x: mid + 30 * Math.sign(mid - P.x || 1), y: P.y - 90, phase: 'approach' };
      if (!inLake(gend.x, gend.y)) { gend.x = mid; gend.y = P.y - 60; }
      say(tr('SIRENE AU LOIN…'), '#9fc4ff', 90);
    }
    return;
  }
  if (gend.phase === 'approach') {
    const dx = P.x + 8 - gend.x, dy = P.y - gend.y, dd = Math.hypot(dx, dy);
    if (dd > 2) { gend.x += dx / dd * 0.9; gend.y += dy / dd * 0.9; }
    else { gend.phase = 'talk'; gend.t = 0; say('GENDARMERIE !', '#9fc4ff', 200); say(tr('BAIGNADE INTERDITE'), '#ffffff', 200); say(tr('RENTREZ BOIRE UN VERRE'), '#ffffff', 200); }
  } else if (gend.phase === 'talk') {
    if (++gend.t > 170) gend.phase = 'tow';
  } else {                          // remorquage jusqu’à la plateforme du château
    const tx = PLAT.x + 14, ty = PLAT.y + 1, dx = tx - gend.x, dy = ty - gend.y, dd = Math.hypot(dx, dy);
    if (dd > 2) { gend.x += dx / dd * 0.8; gend.y += dy / dd * 0.8; P.x = gend.x - 7; P.y = gend.y + 2; }
    else { waiter.cd = 0; waiter.w = 1; serve(); }
  }
}

/* ---------- dessin ---------- */
function px(c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }
function arrow(x, y, ang, len, c) {
  const dx = Math.sin(ang), dy = -Math.cos(ang);
  for (let i = 0; i < len; i++) px(c, x + dx * i, y + dy * i);
  for (let i = 1; i < 3; i++) { px(c, x + dx * (len - 1 - i) + dy * i, y + dy * (len - 1 - i) - dx * i); px(c, x + dx * (len - 1 - i) - dy * i, y + dy * (len - 1 - i) + dx * i); }
}
function wpoly(pts, fill) {   // polygone du plan du domaine
  g.fillStyle = fill; g.beginPath();
  pts.forEach(([a, b], i) => { const [x, y] = Wp(a, b); g[i ? 'lineTo' : 'moveTo'](Math.round(x - cam.x), Math.round(y - cam.y)); });
  g.closePath(); g.fill();
}
function wline(pts, color, width) {
  g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.beginPath();
  pts.forEach(([a, b], i) => { const [x, y] = Wp(a, b); g[i ? 'lineTo' : 'moveTo'](Math.round(x - cam.x) + 0.5, Math.round(y - cam.y) + 0.5); });
  g.stroke();
}
function wrect(a, b, w, h, fill) { const [x, y] = Wp(a, b); px(fill, x - cam.x, y - cam.y, Math.max(2, Math.round(w * K)), Math.max(2, Math.round(h * K))); }
function wdot(a, b, r, fill) { const [x, y] = Wp(a, b); g.fillStyle = fill; g.beginPath(); g.arc(Math.round(x - cam.x), Math.round(y - cam.y), r, 0, TAU); g.fill(); }
function drawDomainGround() {
  const oy = CHY - cam.y; if (oy < -90 || oy > H + 90) return;
  wline([[140,-120],[205,140],[240,230],[275,330],[300,440],[318,560],[336,760],[350,900]], '#bfb196', 4);   // route d’Herbelon
  wline([[140,-120],[205,140],[240,230],[275,330],[300,440],[318,560],[336,760],[350,900]], '#e6dcc4', 2);
  wpoly([[188,42],[702,40],[716,662],[340,668],[300,440],[262,260],[222,130]], '#a9c47e');                    // le domaine
  wpoly([[395,436],[603,448],[606,664],[400,664]], '#c4dc96');                                                  // la pelouse, puis le parc
  wline([[395,436],[601,448]], '#8fae66', 1);
  wpoly([[330,158],[472,166],[472,346],[398,348],[396,194],[330,192]], '#e7dcc3');                             // la cour
  wline([[262,172],[400,180]], '#e7dcc3', 2);
  wline([[666,44],[665,198],[664,335],[677,340],[680,485],[686,560],[688,664]], '#efe6d0', 1);                  // mur d’enceinte
  wline([[602,420],[603,450],[605,560],[606,662]], '#efe6d0', 1);
  wrect(674, 492, 20, 14, '#efe6d0'); wrect(648, 604, 46, 18, '#efe6d0');                                        // escaliers vers le lac
  const [sx2] = Wp(694, 499); px('#efe6d0', sx2 - cam.x, PONT.y - cam.y, PONT.x - sx2 + 1, 2);                  // l’allée jusqu’à l’eau
}
function drawPlatform() {
  const x = PLAT.x - cam.x, y = PLAT.y - cam.y; if (y < -20 || y > H + 20) return;
  px('#8a6a4a', PONT.x - cam.x - 1, y, x - (PONT.x - cam.x) - 4, 1);          // la passerelle
  px('#d9f4f2', x - 7, y + 5, 15, 1);
  px('#7a5636', x - 6, y - 4, 13, 9); px('#b08a5a', x - 6, y - 4, 12, 8);     // la plateforme en bois
  for (let i = -4; i < 6; i += 3) px('#94704a', x + i, y - 4, 1, 8);
  px('#efe6d0', x - 4, y + 1, 4, 2);                                           // un transat
  const pc = [x + 3, y - 2];                                                   // le parasol rayé
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(pc[0], pc[1], 4, 0, TAU); g.fill();
  g.fillStyle = '#e0578f'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(pc[0], pc[1]); g.arc(pc[0], pc[1], 4, k * Math.PI / 2, k * Math.PI / 2 + Math.PI / 4); g.fill(); }
}
function drawWaiter() {
  if (waiter.w <= 0) return;
  const pth = [Wp(632, 270), Wp(684, 499), [PONT.x, PONT.y], [PLAT.x - 2, PLAT.y - 2]];
  const f = waiter.w * 3, k = Math.min(2, Math.floor(f)), r = Math.min(1, f - k);
  const [x1, y1] = pth[k], [x2, y2] = pth[k + 1], wx = x1 + (x2 - x1) * r - cam.x, wy = y1 + (y2 - y1) * r - cam.y;
  px('#1d2420', wx, wy + 1, 3, 3); px('#ffffff', wx, wy - 1, 3, 3); px('#f0c39c', wx + 0.5, wy - 3, 2, 2);
  px('#f2b134', wx + 3, wy - 2, 3, 1);
  if (waiter.w >= 1) { px('#bff2c0', wx + 4, wy - 4, 1, 2); if (t % 40 < 8) px('#ffffff', wx + 5, wy - 6); }   // le verre qui brille
  if (P && P.drink > 30 && P.drink < 90) txt(tr('CITRONNADE !'), Math.min(W - 60, Math.max(4, wx - 20)), wy - 14, '#ffffff');
}
function drawDomainTop() {
  const oy = CHY - cam.y; if (oy < -90 || oy > H + 90) return;
  for (let i = 0; i < 26; i++) { const a = 205 + hash(i, 3) * 490, b = 50 + hash(3, i) * 110; wdot(a, b, 2 + (i % 3 === 0), i % 2 ? '#4f7a4a' : '#5f8a50'); }   // le bois au nord
  [[199,54],[241,57],[268,61],[296,63],[209,85],[235,109]].forEach(([a, b]) => { wrect(a, b, 22, 16, '#c9965f'); });                     // les chalets
  wpoly([[322,320],[372,316],[386,500],[334,504]], '#c07a5c'); wline([[347,318],[360,502]], '#8a4f3a', 1);      // l’ancienne grange
  wpoly([[465,185],[610,185],[610,330],[465,330]], '#b39f86');                                                  // le château, toit en croupe
  wpoly([[465,185],[520,257],[465,330]], '#a08c74'); wpoly([[610,185],[555,257],[610,330]], '#c9b59d');
  wpoly([[465,185],[610,185],[555,257],[520,257]], '#bba78e');
  wline([[520,257],[555,257]], '#5b4a35', 1);
  wpoly([[610,213],[654,213],[654,288],[610,288]], '#97a2a6'); wline([[632,214],[632,287]], '#6f7b80', 1);       // la terrasse couverte
  wdot(468, 188, 3, '#8a7563'); wdot(607, 327, 3, '#8a7563');                                                   // les deux tours
  wdot(468, 188, 1, '#4a3a2a'); wdot(607, 327, 1, '#4a3a2a');
  wdot(395, 398, 4, '#6f9a52'); wdot(575, 412, 3, '#6f9a52'); wdot(555, 545, 3, '#7a4556');                      // grands arbres, hêtre pourpre
  wdot(448, 628, 3, '#6f9a52'); wdot(552, 622, 3, '#6f9a52'); wdot(612, 640, 3, '#6f9a52');
  wrect(637, 631, 24, 18, '#a98a66');                                                                           // local à matériel
}
function drawWorld() {
  px('#4f7a4a', 0, 0, W, H);
  const x0 = Math.floor(cam.x / 7), y0 = Math.floor(cam.y / 7);   // la forêt des rives
  for (let j = y0; j < y0 + H / 7 + 2; j++) for (let i = x0; i < x0 + W / 7 + 2; i++) {
    const wx = i * 7 + hash(i, j) * 5, wy = j * 7 + hash(j, i) * 5;
    if (hash(i + 9, j) < 0.6 && !inDomain(wx, wy)) { px('#2f5a3a', wx - cam.x, wy - cam.y, 3, 3); px('#6d9a5e', wx - cam.x, wy - cam.y, 1, 1); }
  }
  drawDomainGround();
  for (let sy = 0; sy < H; sy++) {        // l’eau, ligne par ligne, lac plein comme en été
    const wy = Math.floor(cam.y + sy), r = spans[wy]; if (!r) continue;
    for (let i = 0; i + 1 < r.length; i += 2) {
      const l = r[i] - cam.x, rr = r[i + 1] - cam.x; if (rr < 0 || l > W) continue;
      px('#3f6b4c', l - 1, sy, rr - l + 2, 1);
      px((Math.floor(wy / 6) % 2) ? '#2fb3b0' : '#2aa8a6', l, sy, rr - l, 1);
      px('#62c9c3', l, sy, 2, 1); px('#62c9c3', rr - 2, sy, 2, 1);
    }
  }
  drawDomainTop(); drawPlatform();
}
function drawMira() {
  const p = miraPos(), sx = p.x - cam.x, sy = p.y - cam.y;
  if (sy < -40 || sy > H + 40 || sx < -20 || sx > W + 20) return;
  for (let i = 1; i < 8; i++) { px('#d9f4f2', sx - 4 - i * 0.6, sy - mira.d * (14 + i * 3)); px('#d9f4f2', sx + 4 + i * 0.6, sy - mira.d * (14 + i * 3)); }
  px('#1f3a2f', sx - 5, sy - 13, 10, 26);
  px('#ffffff', sx - 4, sy - 12, 8, 24); px('#2c7a80', sx - 4, sy + 2, 8, 2);
  px('#d7e3e6', sx - 3, sy - 8, 6, 9); px('#e0578f', sx - 1, sy - 6, 2, 2);
  px('#ffffff', sx - 2, sy - mira.d * 13 - 1, 4, 2);
}
function drawGend() {
  if (!gend) return;
  const sx = gend.x - cam.x, sy = gend.y - cam.y;
  px('#d9f4f2', sx - 1, sy + 8, 3, 3);
  px('#1b2f5e', sx - 4, sy - 8, 8, 16); px('#2f55a8', sx - 3, sy - 7, 6, 14); px('#ffffff', sx - 3, sy - 1, 6, 2);
  const on = t % 16 < 8; px(on ? '#4f8cff' : '#ff4f4f', sx - 2, sy - 4, 2, 2); px(on ? '#ff4f4f' : '#4f8cff', sx, sy - 4, 2, 2);
  if (gend.phase !== 'approach' || t % 30 < 20) txt('GENDARMERIE', Math.max(2, Math.min(W - 62, sx - 30)), sy - 20, '#9fc4ff');
}
function drawRider() {
  const sx = P.x - cam.x, sy = P.y - cam.y, d = dirOf(P.h), u = upVec(), lift = P.z * 10;
  if (P.mode === 'swim') {                 // le nageur
    const s = t % 30 < 15;
    px('#d9f4f2', sx - 3, sy + 1, 7, 1); px('#f0c39c', sx - 1, sy - 1, 3, 3); px('#e0578f', sx - 1, sy - 2, 3, 1);
    px('#f0c39c', sx + (s ? -3 : 3), sy + (s ? -1 : 0), 1, 1);
    return;
  }
  if (P.down > 0) { px('#e0578f', sx - u.x * 14 - 3, sy - u.y * 14, 6, 2); px('#1f3a2f', sx - 1, sy - 1, 2, 2); return; }
  if (P.air) px('#00000040', sx - 3, sy, 6, 2);
  const ry = sy - lift, tip = P.sw ? -3 : 3;
  for (let i = -3; i <= 3; i++) px(i === tip ? '#c9b48e' : '#f5f3ee', sx + d.x * i, ry + d.y * i, 2, 2);   // la planche (nez en couleur)
  px('#1f3a2f', sx - 0.5 - d.x * (P.sw ? -1 : 1), ry - 1.5 - d.y * (P.sw ? -1 : 1), 3, 3); px('#f0c39c', sx + 0.5 - d.x * (P.sw ? -1 : 1), ry - 1.5 - d.y * (P.sw ? -1 : 1));   // le rideur, côté talons
  const sw = Math.sin(t / 25) * 0.35 + (keys.c ? 0.5 * P.side : 0), ka = Math.atan2(-u.y, -u.x) + sw;
  const kx = sx + Math.cos(ka) * 18, ky = ry + Math.sin(ka) * 18 - lift * 0.5;
  g.strokeStyle = '#ffffff70'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(sx) + 1, Math.round(ry)); g.lineTo(Math.round(kx), Math.round(ky)); g.stroke();
  g.strokeStyle = '#e0578f'; g.lineWidth = 2; g.beginPath(); g.arc(Math.round(kx), Math.round(ky), 5, ka - 1.3 + Math.PI, ka + 1.3 + Math.PI); g.stroke();
}
function drawStreaks() {
  if (!kiteOK()) return;
  const u = upVec(), sp = 0.4 + gw() / 25, n = Math.min(60, Math.round(10 + gw() * 1.5));
  while (streaks.length < n) streaks.push({ x: Math.random() * W, y: Math.random() * H });
  streaks.length = Math.min(streaks.length, n);
  for (const s of streaks) {
    s.x -= u.x * sp; s.y -= u.y * sp;
    if (s.x < -6 || s.x > W + 6 || s.y < -6 || s.y > H + 6) { s.x = Math.random() * W; s.y = Math.random() * H; }
    if (inLake(s.x + cam.x, s.y + cam.y, 3)) for (let i = 0; i < 4; i++) px(gust > 0 ? '#ffffff' : '#bdeceb', s.x + u.x * i, s.y + u.y * i);
  }
}
function txt(s, x, y, c = '#ffffff', al = 'left') { g.textAlign = al; g.fillStyle = '#00000090'; g.fillText(s, x + 1, y + 1); g.fillStyle = c; g.fillText(s, x, y); }
function edgeMarker(wx, wy, label, color) {      // flèche au bord de l’écran vers un objet hors champ
  const sx = wx - cam.x, sy = wy - cam.y;
  if (sx > 4 && sx < W - 4 && sy > 24 && sy < H - 4) return;
  const cx = W / 2, cy = (H + 22) / 2, ang = Math.atan2(sx - cx, -(sy - cy));
  const ex = Math.max(8, Math.min(W - 8, sx)), ey = Math.max(30, Math.min(H - 12, sy));
  arrow(ex - Math.sin(ang) * 4, ey + Math.cos(ang) * 4, ang, 7, color);
  txt(label, Math.max(4, Math.min(W - 4, ex)), ey + (ey > H / 2 ? -14 : 6), color, ex < 30 ? 'left' : ex > W - 30 ? 'right' : 'center');
}
function draw() {
  if (P) { const d = dirOf(P.h); cam.x += (P.x + d.x * 18 - W / 2 - cam.x) * 0.08; cam.y += (P.y + d.y * 26 - H / 2 - cam.y) * 0.08; }
  else { cam.x = SX - 80; cam.y = CHY - 90 + Math.sin(t / 200) * 20; }
  g.font = '8px Silkscreen, monospace'; g.textBaseline = 'top';
  drawWorld(); drawStreaks(); drawMira(); drawWaiter(); drawGend(); if (P && state === 'play') drawRider();
  if (P && state === 'play' && P.mode === 'kite') {
    const mp = miraPos(); if (Math.hypot(mp.x - P.x, mp.y - P.y) < 420) edgeMarker(mp.x, mp.y, 'LA MIRA', '#ffffff');
    if (waiter.w >= 1 && Math.hypot(PLAT.x - P.x, PLAT.y - P.y) < 400) edgeMarker(PLAT.x, PLAT.y, tr('CITRONNADE'), '#bff2c0');
  }
  px('#1f3a2fc0', 0, 0, W, 21);
  if (kiteOK()) { const ang = wind.dir * D2R + Math.PI; arrow(7 - Math.sin(ang) * 4, 10 + Math.cos(ang) * 4, ang, 9, '#e8dcc5'); }
  txt(simWind ? tr('VENT SIMULE 18 KM/H') : (wind.offline ? '-- KM/H' : Math.round(wind.avg) + ' KM/H ' + dirName(wind.dir)), 15, 2, simWind ? '#f2b134' : '#ffffff');
  if (P && P.mode === 'kite') {
    txt(String(total()), W - 3, 2, '#ffffff', 'right');
    txt(tr('AU VENT ') + Math.round(P.up), 3, 11, '#bdeceb');
    px('#00000060', W - 34, 13, 31, 5); px(P.forme > 30 ? '#8fd48f' : '#ff9b9b', W - 33, 14, Math.round(29 * P.forme / 100), 3);
    const mx = W - mini.width - 3, my = H - mini.height - 3, mp = miraPos();       // mini-carte
    g.drawImage(mini, mx, my);
    px('#e8dcc5', mx + 1 + SX * MS - 2, my + 1 + CHY * MS - 1, 2, 2);
    px('#ffffff', mx + 1 + mp.x * MS, my + 1 + mp.y * MS, 1, 2);
    if (t % 30 < 20) px('#e0578f', mx + 1 + P.x * MS - 1, my + 1 + P.y * MS - 1, 2, 2);
  } else if (P) txt(tr('A LA NAGE…'), 3, 11, '#bdeceb');
  msgs.forEach((m, i) => txt(m.text, W / 2, 50 + i * 10, m.color, 'center'));
  if (state === 'title' || state === 'over') {
    px('#1f3a2fe0', 10, 70, W - 20, 86);
    const L = (s, y, c) => txt(s, W / 2, y, c || '#ffffff', 'center');
    if (state === 'over' && P.end === 'swim') {
      L(tr('PAS DE VENT AUJOURD’HUI'), 78, '#e8dcc5'); L(tr('PAS DE KITE.'), 94); L(tr('REVENEZ AVEC LE VENT,'), 108); L(tr('OU SIMULEZ-EN UN.'), 118);
    } else if (state === 'over') {
      L(tr('FIN DE SESSION'), 78, '#e8dcc5'); L(tr('AU VENT ') + Math.round(P.up), 94); L(tr('FIGURES ') + P.pts, 104); L(tr('RECORD ') + best, 118, '#f2b134');
    } else if (kiteOK()) {
      L(tr('KITE AU CHATEAU'), 78, '#e8dcc5'); L(tr('REMONTEZ AU VENT,'), 96); L(tr('SAUTEZ, TOURNEZ'), 106); L(simWind ? tr('VENT SIMULE') : tr('LE VENT EST REEL'), 120, '#bdeceb');
    } else {
      L(tr('PAS DE VENT,'), 78, '#e8dcc5'); L(tr('PAS DE KITE.'), 88, '#e8dcc5'); L(tr('BOUTON : SIMULER DU VENT'), 106, '#f2b134'); L(tr('OU PARTIR A LA NAGE ?'), 118, '#bdeceb');
    }
    L(t % 60 < 40 ? (state === 'title' && !kiteOK() ? tr('ESPACE : A LA NAGE') : tr('ESPACE OU SAUTER')) : '', 140, '#f2b134');
  } else if (keys.pause) txt(tr('PAUSE'), W / 2, 100, '#ffffff', 'center');
}
function loop() { update(); draw(); requestAnimationFrame(loop); }

/* ---------- commandes ---------- */
function act() { if (state !== 'play') { reset(); state = 'play'; msgs = []; say(P.mode === 'kite' ? tr('C’EST PARTI !') : tr('PLOUF…'), '#ffffff', 60); } else keys.jump = true; }
const map = { ArrowLeft: 'l', q: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowDown: 'c', s: 'c' };
addEventListener('keydown', e => {
  const tag = document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter'))) return;
  if (document.activeElement !== cv && !(state === 'play' && cv.getBoundingClientRect().bottom > 0 && cv.getBoundingClientRect().top < innerHeight)) return;
  if (['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' '].includes(e.key)) e.preventDefault();
  if (map[e.key]) keys[map[e.key]] = true;
  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) act();
  if (e.key === 'p' || e.key === 'P') keys.pause = !keys.pause;
});
addEventListener('keyup', e => { if (map[e.key]) keys[map[e.key]] = false; });
function hold(btn, k) {
  const on = e => { e.preventDefault(); keys[k] = true; btn.classList.add('on'); if (state !== 'play') act(); };
  const off = () => { keys[k] = false; btn.classList.remove('on'); };
  btn.addEventListener('pointerdown', on); ['pointerup','pointerleave','pointercancel'].forEach(ev => btn.addEventListener(ev, off));
}
hold($('l'), 'l'); hold($('r'), 'r'); hold($('c'), 'c');
$('j').addEventListener('pointerdown', e => { e.preventDefault(); act(); });
cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.focus(); act(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') keys.pause = true; });
function syncSim() {               // le bouton n’apparaît que s’il manque du vent
  const b = $('sim'); if (!b) return;
  b.hidden = !(simWind || !kiteOK());
  b.textContent = simWind ? (EN ? 'Back to the real wind' : 'Revenir au vent réel') : (EN ? 'No wind? Simulate 18 km/h' : 'Pas de vent ? Simuler 18 km/h');
  b.setAttribute('aria-pressed', simWind ? 'true' : 'false');
}
$('sim').addEventListener('click', () => { simWind = !simWind; state = 'title'; P = null; gend = null; msgs = []; syncSim(); cv.focus(); });

fetchWind(); setInterval(fetchWind, 180000); syncSim();
(document.fonts ? document.fonts.load('8px Silkscreen') : Promise.resolve()).finally(() => requestAnimationFrame(loop));
})();
