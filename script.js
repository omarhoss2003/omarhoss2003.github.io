const $ = id => document.getElementById(id);
const root = document.documentElement;

// While the page is moving, from the first touch until it settles, nothing else may start, stop or
// redraw. Work that comes up meanwhile waits in `settled` and runs once the page has stopped.
let moving = false, touching = false, settleTimer;
const settled = [];
function settle() {
  clearTimeout(settleTimer);
  if (touching) return;
  settleTimer = setTimeout(() => {
    moving = false;
    document.querySelectorAll('.hold').forEach(el => el.classList.remove('hold'));
    settled.forEach(job => job());
  }, 140);
}
function startMoving() {
  if (!moving) {
    moving = true;
    document.querySelectorAll('.live.on').forEach(el => el.classList.add('hold'));
  }
  settle();
}
addEventListener('scroll', startMoving, { capture: true, passive: true });
addEventListener('touchstart', () => { touching = true; }, { passive: true });
for (const end of ['touchend', 'touchcancel']) addEventListener(end, e => { touching = e.touches.length > 0; if (moving) settle(); }, { passive: true });

// Small repeated shapes
$('files').innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
$('wave').innerHTML = Array.from({ length: 48 }, (_, i) =>
  `<i style="--i:${i};--h:${(.2 + .8 * Math.abs(Math.sin(i * .9) * Math.cos(i * .23))).toFixed(2)}"></i>`).join('');

// The pitch: [shirt number, project, section id, x, y, one line about it]
const team = [
  [1, 'Music recommender', 'music', 280, 548, 'Predicts which songs a listener will play again within a month.'],
  [2, 'AI Study Buddy', 'studyai', 140, 462, 'Turns lecture notes and PDFs into flashcards.'],
  [5, 'PomodoroPlus', 'pomodoro', 280, 424, 'A focus timer with custom work and break lengths.'],
  [6, 'Othello AI', 'othello', 420, 462, 'A board game opponent that plans ahead. You can play it on this page.'],
  [8, 'Prediction dashboards', 'dashboards', 132, 326, 'Train a model on your data and get predictions in the browser.'],
  [11, 'Store sales', 'sales', 436, 326, 'Finds what drives weekly store sales.'],
  [10, 'Interview Assistant', 'interview-assistant', 280, 244, 'Listens to a job interview and suggests the next question.'],
  [7, 'Tennereum', 'tennereum', 160, 132, 'A marketplace where companies lend and borrow employees.'],
  [9, 'Manager Career 27', 'manager-career', 392, 132, 'A 3D football manager game that runs in your browser.', true],
];
$('team').innerHTML = team.map(([n, name, id, x, y, , gold]) => `
  <a href="#${id}" aria-label="${name}">
    <ellipse cx="${x + 9}" cy="${y + 27}" rx="29" ry="10" fill="#0b4a28" opacity=".55"/>
    <g class="man"><circle class="ring" cx="${x}" cy="${y}" r="30" fill="url(#${gold ? 'y' : 'w'})"/><text class="num" x="${x}" y="${y + 10}">${n}</text></g>
    <text class="tag" x="${x}" y="${y + 56}">${name}</text>
  </a>`).join('');
const men = [...$('team').children];
let picked = -1;
function pick(i) {
  if (i === picked) return;
  const [, name, id, x, y, text] = team[i], from = team[picked];
  men.forEach((m, j) => m.classList.toggle('pick', i === j));
  $('pname').textContent = name;
  $('ptext').textContent = text;
  $('plink').href = '#' + id;
  $('ball').style.transform = `translate(${x + 36}px, ${y + 16}px)`;
  if (from) $('pass').setAttribute('d', `M${from[3]} ${from[4]}Q${(from[3] + x) / 2 + 24} ${(from[4] + y) / 2 - 30} ${x} ${y}`);
  picked = i;
}
pick(8);
// With a mouse, pointing at a player shows the project and a click opens it.
// With a finger, a tap shows the project and the button opens it.
const noHover = matchMedia('(hover: none)');
let chosen = false;
men.forEach((m, i) => {
  m.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(i); });
  m.addEventListener('focus', () => pick(i));
  m.addEventListener('click', e => {
    if (!noHover.matches && e.pointerType !== 'touch') return;
    e.preventDefault();
    pick(i);
  });
});
// Once someone touches this section the ball stops moving on by itself, until they leave and come back
$('squad').addEventListener('touchstart', () => { chosen = true; }, { passive: true });
// The ball moves from the back up to the striker, and waits while someone is pointing at the section
const order = [0, 1, 4, 6, 3, 2, 5, 7, 8];
setInterval(() => {
  if (moving || chosen || !$('pitch').classList.contains('on') || document.hidden || (!noHover.matches && $('squad').matches(':hover, :focus-within'))) return;
  pick(order[(order.indexOf(picked) + 1) % order.length]);
}, 2800);

// Motion switch: one button stops the video and every animation.
// Visitors whose device asks for reduced motion start with it off.
const video = $('goal'), toggle = $('motion');
let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let heroSeen = true, restart, rewind = false;
function playVideo() {
  if (moving) return;
  if (rewind) { rewind = false; video.currentTime = 0; video.classList.remove('cut'); }
  if (still || !heroSeen || document.hidden) video.pause();
  else if (video.paused && (!video.ended || video.currentTime === 0)) video.play().catch(() => {});
}
settled.push(playVideo);
video.addEventListener('ended', () => {
  video.classList.add('cut');
  clearTimeout(restart);
  restart = setTimeout(() => { rewind = true; playVideo(); }, 400);
});
new IntersectionObserver(([e]) => { heroSeen = e.isIntersecting; playVideo(); }).observe(video);
document.addEventListener('visibilitychange', playVideo);

// Copy the email address. If the browser blocks that, select it so the visitor can copy it.
$('copy').addEventListener('click', async () => {
  const address = document.querySelector('.addr');
  let label = 'Copied';
  try {
    await navigator.clipboard.writeText(address.textContent);
  } catch {
    getSelection().selectAllChildren(address);
    if (document.execCommand('copy')) getSelection().removeAllRanges();
    else label = 'Selected, now copy';
  }
  $('copy').textContent = label;
  setTimeout(() => { $('copy').textContent = 'Copy address'; }, 2500);
});

// The interview example: listen, transcribe, suggest, evaluate, then round again
const demo = $('demo'), steps = [...demo.children], scores = demo.querySelector('.scores');
const lines = steps.map(li => li.querySelector('[data-type]')).map(p => p && { p, text: p.textContent });
const wait = async ms => {
  do await new Promise(r => setTimeout(r, ms)); while (moving);
};
let run = 0;
function type(line, n) {
  const shown = document.createElement('span'), rest = document.createElement('span');
  rest.className = 'rest';
  shown.textContent = line.text.slice(0, n);
  rest.textContent = line.text.slice(n);
  line.p.replaceChildren(shown, rest);
}
function finishDemo() {
  run++;
  steps.forEach(s => s.classList.remove('now'));
  lines.forEach(l => { if (l) l.p.textContent = l.text; });
  scores.classList.remove('zero');
}
async function playDemo() {
  const me = ++run;
  const now = i => steps.forEach((s, j) => s.classList.toggle('now', i === j));
  while (me === run) {
    lines.forEach(l => l && type(l, 0));
    scores.classList.add('zero');
    now(0);
    await wait(1600);
    for (const i of [1, 2]) {
      if (me !== run) return;
      now(i);
      for (let n = 1; n <= lines[i].text.length; n++) {
        type(lines[i], n);
        await wait(32);
        if (me !== run) return;
      }
      await wait(700);
    }
    if (me !== run) return;
    now(3);
    scores.classList.remove('zero');
    await wait(5000);
  }
}

// Animations only run while they are on screen
const seen = new Map();
function showLive() {
  if (moving) return;
  seen.forEach((isIntersecting, target) => setLive(target, isIntersecting && !still));
  seen.clear();
}
settled.push(showLive);
const live = new IntersectionObserver(entries => {
  entries.forEach(({ target, isIntersecting }) => seen.set(target, isIntersecting));
  showLive();
}, { threshold: .35 });
function setLive(target, on) {
  if (target === demo) {
    if (on !== target.classList.contains('on')) on ? playDemo() : finishDemo();
    target.classList.toggle('on', on);
  } else if (target.closest('.figs')) {
    if (on) { target.classList.add('on'); live.unobserve(target); }
  } else {
    target.classList.toggle('on', on);
    if (target === $('pitch') && !on) chosen = false;
  }
}

function setStill(value) {
  still = value;
  root.classList.toggle('still', still);
  toggle.textContent = still ? 'Play motion' : 'Pause motion';
  playVideo();
  live.disconnect();
  seen.clear();
  if (still) { finishDemo(); demo.classList.remove('on'); }
  document.querySelectorAll('.live').forEach(el => live.observe(el));
}
toggle.addEventListener('click', () => setStill(!still));
setStill(still);

// Othello. Same rules, weights and search as github.com/omarhoss2003/othello-ai
const W = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5];
const weight = i => W[i < 32 ? i : 63 - i];
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
// Squares are 0 (empty), 1 (black, the visitor) or -1 (white, the computer)
function flips(b, at, who) {
  if (b[at]) return [];
  const out = [], r0 = at >> 3, c0 = at & 7;
  for (const [dr, dc] of DIRS) {
    const line = [];
    let r = r0 + dr, c = c0 + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === -who) { line.push(r * 8 + c); r += dr; c += dc; }
    if (line.length && r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === who) out.push(...line);
  }
  return out;
}
function moves(b, who) {
  const out = [];
  for (let i = 0; i < 64; i++) if (flips(b, i, who).length) out.push(i);
  return out.sort((x, y) => weight(y) - weight(x));
}
function play(b, at, who) {
  const next = b.slice();
  for (const i of flips(b, at, who)) next[i] = who;
  next[at] = who;
  return next;
}
const nextPlayer = (b, who) => moves(b, -who).length ? -who : moves(b, who).length ? who : 0;
function value(b, depth, alpha, beta, turn, me) {
  if (!turn) { const m = me * b.reduce((s, x) => s + x, 0); return m + Math.sign(m) * 10000; }
  if (!depth) return me * b.reduce((s, x, i) => s + x * weight(i), 0) + 5 * (moves(b, me).length - moves(b, -me).length);
  let best = turn === me ? -Infinity : Infinity;
  for (const at of moves(b, turn)) {
    const child = play(b, at, turn), v = value(child, depth - 1, alpha, beta, nextPlayer(child, turn), me);
    if (turn === me) { best = Math.max(best, v); alpha = Math.max(alpha, v); }
    else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (beta <= alpha) break;
  }
  return best;
}
function bestMove(b, who, depth) {
  let move, best = -Infinity;
  for (const at of moves(b, who)) {
    const child = play(b, at, who), v = value(child, depth - 1, best, Infinity, nextPlayer(child, who), who);
    if (move === undefined || v > best) { move = at; best = v; }
  }
  return move;
}

const board = $('board');
board.innerHTML = '<button type="button"></button>'.repeat(64);
const cells = [...board.children];
let b, turn, game = 0;
const fresh = () => { const n = Array(64).fill(0); n[27] = n[36] = -1; n[28] = n[35] = 1; return n; };

function draw(from = -1) {
  const open = turn === 1 ? moves(b, 1) : [];
  cells.forEach((cell, i) => {
    let disc = cell.firstChild;
    if (!b[i]) disc?.remove();
    else {
      const was = disc?.classList.contains('w');
      if (!disc) { disc = document.createElement('span'); disc.className = i === from ? 'disc new' : 'disc'; cell.append(disc); }
      const far = from < 0 ? 0 : Math.max(Math.abs((i >> 3) - (from >> 3)), Math.abs((i & 7) - (from & 7)));
      disc.style.setProperty('--w', far);
      if (disc.classList.toggle('w', b[i] < 0) !== was && was !== undefined) disc.classList.add('flip');
    }
    cell.disabled = !open.includes(i);
    cell.setAttribute('aria-label', `Row ${(i >> 3) + 1}, column ${(i & 7) + 1}, ${b[i] ? (b[i] > 0 ? 'black' : 'white') : open.includes(i) ? 'you can play here' : 'empty'}`);
  });
  $('sb').textContent = b.filter(x => x > 0).length;
  $('sw').textContent = b.filter(x => x < 0).length;
}
const count = n => `${n} ${n === 1 ? 'disc' : 'discs'}`;
function move(at) {
  const who = turn, n = flips(b, at, who).length;
  b = play(b, at, who);
  turn = nextPlayer(b, who);
  draw(at);
  if (!turn) {
    const sum = b.reduce((s, x) => s + x, 0);
    $('say').textContent = sum > 0 ? 'You win. Nicely played.' : sum < 0 ? 'The computer wins this one.' : "It's a draw.";
    return;
  }
  if (turn === -1) {
    $('say').textContent = who === -1 ? 'You have no move, so the computer goes again.' : `You flipped ${count(n)}. The computer is thinking.`;
    const id = game;
    setTimeout(() => { if (id === game) move(bestMove(b, -1, 4)); }, 950);
  } else $('say').textContent = who === 1 ? 'The computer has no move, so go again.' : `The computer flipped ${count(n)}. Your turn.`;
}
board.addEventListener('animationend', e => e.target.classList.remove('flip', 'new'));
board.addEventListener('click', e => {
  const i = cells.indexOf(e.target.closest('button'));
  if (i >= 0 && turn === 1 && flips(b, i, 1).length) move(i);
});
$('again').addEventListener('click', () => { game++; b = fresh(); turn = 1; draw(); $('say').textContent = 'New game. You go first.'; });

// Open part way through a game, so there is something to play with straight away
b = fresh(); turn = 1;
for (let i = 0; i < 14 && turn; i++) { b = play(b, bestMove(b, turn, 2), turn); turn = nextPlayer(b, turn); }
while (turn === -1) { b = play(b, bestMove(b, turn, 2), turn); turn = nextPlayer(b, turn); }
draw();

// Manager Career photos on phones: say which photo is showing, and offer the other one
const shots = $('shots'), atEnd = () => shots.scrollLeft > (shots.scrollWidth - shots.clientWidth) / 2;
shots.addEventListener('scroll', () => {
  const second = atEnd(), label = `Photo ${second ? 2 : 1} of 2`;
  if ($('shotno').textContent === label) return;
  $('shotno').textContent = label;
  $('shotgo').firstChild.data = second ? 'First photo ' : 'Next photo ';
  $('shotgo').classList.toggle('back', second);
}, { passive: true });
$('shotgo').addEventListener('click', () => slideTo(shots, 'scrollLeft', atEnd() ? 0 : shots.scrollWidth - shots.clientWidth));

// Links inside the page glide to their section
const phonePages = matchMedia('(max-width: 860px) and (min-height: 500px) and (orientation: portrait)');
let glide, slide = 0;
const endGlide = () => root.classList.remove('glide');
settled.push(endGlide);
// Safari can ignore or cut short its own smooth scrolling where pages snap, so on phones
// snapping is switched off, the page is moved step by step, and snapping is switched on again.
function slideTo(box, side, to) {
  const from = box[side], start = performance.now(), id = ++slide, time = still ? 0 : 520;
  box.style.scrollSnapType = 'none';
  const stop = () => { if (id === slide) slide++; box.style.scrollSnapType = ''; removeEventListener('touchstart', stop); };
  addEventListener('touchstart', stop, { passive: true });
  (function step(now) {
    if (id !== slide) { box.style.scrollSnapType = ''; return; }
    const t = time ? Math.min(1, Math.max(0, (now - start) / time)) : 1;
    box[side] = from + (to - from) * (1 - (1 - t) ** 3);
    if (t < 1) requestAnimationFrame(step); else stop();
  })(start);
}
// Coming from the pitch to a project in the list: light up its row for a moment
function flash(row) {
  if (!row?.matches('.list a')) return;
  document.querySelectorAll('.flash').forEach(el => el.classList.remove('flash'));
  row.classList.add('flash');
  clearTimeout(flash.timer);
  flash.timer = setTimeout(() => row.classList.remove('flash'), 2600);
}
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]:not(.skip)');
  if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const hash = link.getAttribute('href'), to = $(hash.slice(1));
  if (!to) return;
  flash(to);
  if (phonePages.matches) {
    e.preventDefault();
    history.replaceState(null, '', hash);
    const page = to.closest('.hero, .band') || to.querySelector('.band');
    slideTo(document.body, 'scrollTop', document.body.scrollTop + page.getBoundingClientRect().top - document.querySelector('.topbar').offsetHeight);
  } else if (!still) {
    root.classList.add('glide');
    clearTimeout(glide);
    glide = setTimeout(endGlide, 2000);
  }
});
if (location.hash) flash($(location.hash.slice(1)));

// Pages: dots on the right show where you are, and each page settles in as you reach it
const pages = [['top', 'Start'], ['squad', 'All projects'], ['manager-career', 'Manager Career 27'], ['results', 'What I improved'], ['interview-assistant', 'AI Interview Assistant'], ['othello', 'Othello AI'], ['tennereum', 'Tennereum'], ['more', 'More projects'], ['experience', 'Experience'], ['contact', 'Contact']];
$('dots').innerHTML = pages.map(([id, name]) => `<a href="#${id}" aria-label="${name}"><span>${name}</span></a>`).join('');
const dots = [...$('dots').children];
const arrive = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
  target.classList.toggle('here', isIntersecting);
}), { rootMargin: '-25% 0px -25% 0px' });
const current = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
  if (!isIntersecting) return;
  const at = pages.findIndex(([id]) => id === target.id);
  dots.forEach((dot, i) => i === at ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current'));
}), { rootMargin: '-50% 0px -50% 0px' });
pages.forEach(([id]) => { arrive.observe($(id)); current.observe($(id)); });
root.classList.add('paged');

// One scroll, one page: a wheel notch or trackpad swipe moves exactly one page.
// Phones and very short windows scroll normally. So does a page taller than the window, until its edge.
const fullPages = matchMedia('(min-width: 861px) and (min-height: 560px)');
let turnedAt = -1e4, lastWheel = -1e4, lastSize = 0;
addEventListener('wheel', e => {
  if (!fullPages.matches || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
  const now = performance.now(), size = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1);
  // After a trackpad swipe the events keep coming and fade out: only a new push counts as a new scroll
  const newPush = now - lastWheel > 150 || size >= 100 || size > lastSize * 1.5 + 4;
  lastWheel = now; lastSize = size;
  if (now - turnedAt < 700 || (now - turnedAt < 1500 && !newPush)) { e.preventDefault(); return; }
  const bar = document.querySelector('.topbar').offsetHeight, down = e.deltaY > 0;
  const boxes = pages.map(([id]) => $(id).getBoundingClientRect());
  let at = 0;
  boxes.forEach((box, i) => { if (box.top <= innerHeight / 2) at = i; });
  if (down ? boxes[at].bottom > innerHeight + 4 && boxes[at].height > innerHeight - bar + 4 : boxes[at].top < bar - 4 && boxes[at].height > innerHeight - bar + 4) return;
  const next = pages[at + (down ? 1 : -1)];
  e.preventDefault();
  if (!next) return;
  turnedAt = now;
  $(next[0]).scrollIntoView({ behavior: still ? 'instant' : 'smooth', block: 'start' });
}, { passive: false });
