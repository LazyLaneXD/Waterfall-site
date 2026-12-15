export const games = [
  { id: 'snake', name: 'Neon Snake', category: 'Arcade', number: '01', color: '#b7ea70', symbol: '〰', description: 'A classic with a little extra bite.', instructions: 'Use the arrow keys or the controls below to steer. Eat the dots and avoid the walls and your tail.' },
  { id: 'breakout', name: 'Brick Breaker', category: 'Arcade', number: '02', color: '#b7a5f2', symbol: '▦', description: 'Break the blocks. Keep the streak.', instructions: 'Move with the arrow keys, the controls below, or your pointer. Keep the ball in play and clear the bricks.' },
  { id: 'dodger', name: 'Meteor Rush', category: 'Action', number: '03', color: '#f1a793', symbol: '✳', description: 'Dodge the chaos, chase the high score.', instructions: 'Use the left and right arrows or the controls below to dodge falling meteors. Survive as long as you can.' },
  { id: 'flappy', name: 'Sky Hop', category: 'Action', number: '04', color: '#8dcddd', symbol: '↗', description: 'A tiny flight with big ambitions.', instructions: 'Press Space, tap the game, or use ACTION to hop through the gaps.' },
  { id: 'pong', name: 'Paddle Battle', category: 'Arcade', number: '05', color: '#e8b3d2', symbol: '◫', description: 'A one-on-one retro rally.', instructions: 'Use the up and down arrows, the controls below, or your pointer to move your paddle. First to five wins.' },
  { id: 'aim', name: 'Target Practice', category: 'Action', number: '06', color: '#e7d77f', symbol: '◎', description: 'Thirty seconds. How sharp are you?', instructions: 'Click or tap the targets as quickly as you can before the timer runs out.' },
  { id: 'memory', name: 'Memory Match', category: 'Puzzle', number: '07', color: '#91d7bd', symbol: '✦', description: 'Find the pairs and flex your brain.', instructions: 'Click or tap two cards to reveal them. Match every pair in as few moves as possible.' },
  { id: 'ttt', name: 'Tic Tac Toe', category: 'Puzzle', number: '08', color: '#f4c18b', symbol: '×', description: 'Three in a row takes the crown.', instructions: 'Click or tap a square to place your X. Get three in a row before the computer.' },
  { id: '2048', name: 'Number Shift', category: 'Puzzle', number: '09', color: '#acc4f1', symbol: '²', description: 'Slide, combine, and reach 2048.', instructions: 'Use the arrow keys or the controls below. Matching tiles combine; reach 2048!' },
  { id: 'reaction', name: 'Quick Reflex', category: 'Skill', number: '10', color: '#d8b8ec', symbol: '⚡', description: 'Wait for green. Then be lightning.', instructions: 'Wait for the screen to turn green, then click or tap as fast as you can. Press ACTION to start again.' },
];

export function startGame(id, canvas, scoreElement) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  let alive = true, frame = 0, last = 0, score = 0, over = false, message = '';
  const timers = new Set();
  const later = (fn, delay) => {
    const timer = setTimeout(() => { timers.delete(timer); if (alive) fn(); }, delay);
    timers.add(timer);
  };
  const rand = (n) => Math.floor(Math.random() * n);
  const rect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const text = (value, x, y, size = 20, color = '#f4f8ef', align = 'center') => {
    ctx.fillStyle = color; ctx.font = `700 ${size}px "Space Grotesk", sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y);
  };
  const circle = (x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const finish = (label) => { over = true; message = label; };
  const background = () => {
    rect(0, 0, W, H, '#0b1320');
    ctx.strokeStyle = '#192638'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  };
  let update = () => {}, draw = () => {}, key = () => {}, pointer = () => {};
  const setScore = (label) => { scoreElement.textContent = label; };

  if (id === 'snake') {
    const size = 20, cols = W / size, rows = H / size;
    let snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }], dir = { x: 1, y: 0 }, next = dir, food, elapsed = 0;
    const placeFood = () => {
      const empty = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!snake.some((part) => part.x === x && part.y === y)) empty.push({ x, y });
      if (!empty.length) { finish('Perfect game!'); return; }
      food = empty[rand(empty.length)];
    };
    placeFood();
    key = (k) => {
      const directions = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } };
      const d = directions[k]; if (d && d.x !== -dir.x && d.y !== -dir.y) next = d;
    };
    update = (dt) => {
      elapsed += dt;
      if (elapsed < 110) return;
      elapsed = 0; dir = next;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      const eating = head.x === food.x && head.y === food.y;
      if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || snake.slice(0, eating ? undefined : -1).some((part) => part.x === head.x && part.y === head.y)) { finish('Game over'); return; }
      snake.unshift(head);
      if (eating) { score++; placeFood(); } else snake.pop();
    };
    draw = () => { circle(food.x * size + 10, food.y * size + 10, 7, '#f2a59a'); snake.forEach((p, i) => rect(p.x * size + 2, p.y * size + 2, 16, 16, i ? '#8bbf58' : '#c8f76a')); setScore(`DOTS  /  ${score}`); };
  } else if (id === 'breakout') {
    let paddle = W / 2, ball = { x: W / 2, y: 300, vx: 3.2, vy: -3.2 }, bricks = Array.from({ length: 40 }, (_, i) => ({ x: 35 + (i % 8) * 67, y: 50 + Math.floor(i / 8) * 24, live: true }));
    key = (k) => { if (k === 'ArrowLeft') paddle -= 35; if (k === 'ArrowRight') paddle += 35; paddle = Math.max(50, Math.min(W - 50, paddle)); };
    pointer = (x) => { paddle = Math.max(50, Math.min(W - 50, x)); };
    update = (dt) => {
      const speed = dt / 16; ball.x += ball.vx * speed; ball.y += ball.vy * speed;
      if (ball.x < 8 || ball.x > W - 8) ball.vx *= -1;
      if (ball.y < 8) ball.vy = Math.abs(ball.vy);
      if (ball.vy > 0 && ball.y >= H - 35 && ball.y <= H - 18 && Math.abs(ball.x - paddle) < 55) { ball.vy = -Math.abs(ball.vy); ball.vx = (ball.x - paddle) / 16 || 1; }
      if (ball.y > H) finish('Game over');
      for (const brick of bricks) if (brick.live && ball.x > brick.x && ball.x < brick.x + 59 && ball.y > brick.y && ball.y < brick.y + 17) { brick.live = false; ball.vy *= -1; score++; if (score === bricks.length) finish('You cleared it!'); break; }
    };
    draw = () => { bricks.forEach((b, i) => { if (b.live) rect(b.x, b.y, 59, 17, ['#c8f76a', '#b7a5f2', '#8dcddd', '#f1a793', '#e7d77f'][Math.floor(i / 8)]); }); rect(paddle - 50, H - 25, 100, 10, '#f3f7ed'); circle(ball.x, ball.y, 7, '#c8f76a'); setScore(`BRICKS  /  ${score} OF 40`); };
  } else if (id === 'dodger') {
    let x = W / 2, rocks = [], elapsed = 0, time = 0;
    key = (k) => { if (k === 'ArrowLeft') x = Math.max(20, x - 35); if (k === 'ArrowRight') x = Math.min(W - 20, x + 35); };
    pointer = (px) => { x = Math.max(20, Math.min(W - 20, px)); };
    update = (dt) => {
      time += dt; elapsed += dt; score = Math.floor(time / 1000);
      if (elapsed > 500) { elapsed = 0; rocks.push({ x: 15 + rand(W - 30), y: -20, r: 10 + rand(12), speed: 2 + Math.random() * 2 + score / 20 }); }
      rocks.forEach((r) => { r.y += r.speed * dt / 16; if (Math.hypot(r.x - x, r.y - (H - 35)) < r.r + 12) finish('Meteor got you!'); });
      rocks = rocks.filter((r) => r.y < H + 30);
    };
    draw = () => { rocks.forEach((r) => circle(r.x, r.y, r.r, '#f1a793')); text('▲', x, H - 35, 36, '#c8f76a'); setScore(`SURVIVED  /  ${score} SEC`); };
  } else if (id === 'flappy') {
    let y = H / 2, velocity = 0, pipes = [], elapsed = 0;
    const jump = () => { if (!over) velocity = -5.7; };
    key = (k) => { if (k === ' ' || k === 'ArrowUp') jump(); }; pointer = jump;
    update = (dt) => {
      const s = dt / 16; velocity += .28 * s; y += velocity * s; elapsed += dt;
      if (elapsed > 1500) { elapsed = 0; pipes.push({ x: W, gap: 80 + rand(H - 160), passed: false }); }
      pipes.forEach((p) => { p.x -= 2.5 * s; if (!p.passed && p.x + 50 < 125) { p.passed = true; score++; } if (p.x < 145 && p.x + 50 > 105 && (y - 12 < p.gap - 75 || y + 12 > p.gap + 75)) finish('Flight over'); });
      pipes = pipes.filter((p) => p.x > -60); if (y < 0 || y > H) finish('Flight over');
    };
    draw = () => { pipes.forEach((p) => { rect(p.x, 0, 50, p.gap - 75, '#9acc69'); rect(p.x, p.gap + 75, 50, H - p.gap, '#9acc69'); }); circle(125, y, 13, '#f2d879'); text('›', 130, y, 20, '#19231b'); setScore(`GAPS  /  ${score}`); };
  } else if (id === 'pong') {
    let player = H / 2, cpu = H / 2, ball = { x: W / 2, y: H / 2, vx: 4, vy: 2 }, theirs = 0;
    const reset = () => { ball = { x: W / 2, y: H / 2, vx: Math.random() < .5 ? -4 : 4, vy: Math.random() < .5 ? -2 : 2 }; };
    key = (k) => { if (k === 'ArrowUp') player -= 30; if (k === 'ArrowDown') player += 30; player = Math.max(40, Math.min(H - 40, player)); };
    pointer = (_x, y) => { player = Math.max(40, Math.min(H - 40, y)); };
    update = (dt) => {
      const s = dt / 16; ball.x += ball.vx * s; ball.y += ball.vy * s;
      if (ball.y < 7 || ball.y > H - 7) ball.vy *= -1;
      cpu += Math.max(-2.6 * s, Math.min(2.6 * s, ball.y - cpu));
      if (ball.x < 37 && ball.x > 18 && Math.abs(ball.y - player) < 44 && ball.vx < 0) ball.vx = Math.abs(ball.vx) + .1;
      if (ball.x > W - 37 && ball.x < W - 18 && Math.abs(ball.y - cpu) < 44 && ball.vx > 0) ball.vx = -Math.abs(ball.vx) - .1;
      if (ball.x < 0) { theirs++; reset(); } if (ball.x > W) { score++; reset(); }
      if (score === 5 || theirs === 5) finish(score === 5 ? 'You win!' : 'Computer wins');
    };
    draw = () => { for (let y = 0; y < H; y += 25) rect(W / 2 - 1, y, 2, 12, '#324253'); rect(25, player - 40, 10, 80, '#c8f76a'); rect(W - 35, cpu - 40, 10, 80, '#b7a5f2'); circle(ball.x, ball.y, 7, '#fff'); setScore(`YOU  ${score}  /  ${theirs}  COMPUTER`); };
  } else if (id === 'aim') {
    let target = { x: 100 + rand(400), y: 70 + rand(280) }, time = 30000;
    pointer = (x, y) => { if (Math.hypot(x - target.x, y - target.y) < 28) { score++; target = { x: 40 + rand(W - 80), y: 40 + rand(H - 80) }; } };
    update = (dt) => { time -= dt; if (time <= 0) finish('Time is up!'); };
    draw = () => { circle(target.x, target.y, 28, '#c8f76a'); circle(target.x, target.y, 18, '#182820'); circle(target.x, target.y, 8, '#c8f76a'); setScore(`TARGETS  /  ${score}     TIME  /  ${Math.max(0, Math.ceil(time / 1000))} SEC`); };
  } else if (id === 'memory') {
    const symbols = ['✦', '●', '▲', '■', '♥', '☀', '◆', '✿'];
    const cards = [...symbols, ...symbols].map((symbol) => ({ symbol, matched: false })).sort(() => Math.random() - .5);
    let selected = [], locked = false;
    pointer = (x, y) => {
      const col = Math.floor((x - 130) / 85), row = Math.floor((y - 30) / 95), index = row * 4 + col;
      if (locked || col < 0 || col > 3 || row < 0 || row > 3 || (x - 130) % 85 > 75 || (y - 30) % 95 > 80 || cards[index].matched || selected.includes(index)) return;
      selected.push(index);
      if (selected.length === 2) {
        score++;
        if (cards[selected[0]].symbol === cards[selected[1]].symbol) { selected.forEach((i) => { cards[i].matched = true; }); selected = []; if (cards.every((card) => card.matched)) finish('All matched!'); }
        else { locked = true; later(() => { selected = []; locked = false; }, 700); }
      }
    };
    draw = () => { cards.forEach((card, i) => { const x = 130 + (i % 4) * 85, y = 30 + Math.floor(i / 4) * 95, revealed = card.matched || selected.includes(i); rect(x, y, 75, 80, revealed ? '#c8f76a' : '#26394b'); text(revealed ? card.symbol : '?', x + 37, y + 40, 30, revealed ? '#17231c' : '#a9bdca'); }); setScore(`MOVES  /  ${score}`); };
  } else if (id === 'ttt') {
    let board = Array(9).fill(''), thinking = false;
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const winner = () => lines.map((line) => line.map((i) => board[i])).find((line) => line[0] && line.every((cell) => cell === line[0]))?.[0];
    const check = () => { const win = winner(); if (win) finish(win === 'X' ? 'You win!' : 'Computer wins'); else if (board.every(Boolean)) finish('It is a draw!'); };
    pointer = (x, y) => {
      const col = Math.floor((x - 150) / 100), row = Math.floor((y - 60) / 100), index = row * 3 + col;
      if (thinking || col < 0 || col > 2 || row < 0 || row > 2 || board[index]) return;
      board[index] = 'X'; check(); if (over) return;
      thinking = true;
      later(() => { const available = board.map((v, i) => v ? -1 : i).filter((i) => i >= 0); board[available[rand(available.length)]] = 'O'; thinking = false; check(); }, 350);
    };
    draw = () => { board.forEach((v, i) => { const x = 150 + (i % 3) * 100, y = 60 + Math.floor(i / 3) * 100; rect(x + 3, y + 3, 94, 94, '#223443'); if (v) text(v, x + 50, y + 52, 55, v === 'X' ? '#c8f76a' : '#b7a5f2'); }); setScore('YOU: X   /   COMPUTER: O'); };
  } else if (id === '2048') {
    let board = Array(16).fill(0);
    const add = () => { const empty = board.map((v, i) => v ? -1 : i).filter((i) => i >= 0); if (empty.length) board[empty[rand(empty.length)]] = Math.random() < .9 ? 2 : 4; };
    add(); add();
    key = (k) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return;
      const old = board.join(',');
      for (let line = 0; line < 4; line++) {
        const indexes = Array.from({ length: 4 }, (_, n) => k === 'ArrowLeft' ? line * 4 + n : k === 'ArrowRight' ? line * 4 + 3 - n : k === 'ArrowUp' ? n * 4 + line : (3 - n) * 4 + line);
        const values = indexes.map((i) => board[i]).filter(Boolean);
        for (let i = 0; i < values.length - 1; i++) if (values[i] === values[i + 1]) { values[i] *= 2; score += values[i]; values.splice(i + 1, 1); }
        indexes.forEach((index, i) => { board[index] = values[i] || 0; });
      }
      if (board.join(',') !== old) add();
      if (board.includes(2048)) finish('You reached 2048!');
      else if (board.every(Boolean) && !board.some((v, i) => (i % 4 < 3 && v === board[i + 1]) || (i < 12 && v === board[i + 4]))) finish('No moves left');
    };
    draw = () => { board.forEach((value, i) => { const x = 140 + (i % 4) * 80, y = 50 + Math.floor(i / 4) * 80; rect(x, y, 72, 72, value ? ['#c8f76a','#b7a5f2','#8dcddd','#f1a793','#e7d77f'][Math.min(4, Math.log2(value) - 1)] : '#223443'); if (value) text(value, x + 36, y + 37, value > 100 ? 24 : 30, '#17231c'); }); setScore(`SCORE  /  ${score}`); };
  } else if (id === 'reaction') {
    let state = 'waiting', start = 0, result = 0, round = 0;
    const reset = () => { state = 'waiting'; const current = ++round; later(() => { if (state === 'waiting' && current === round) { state = 'go'; start = performance.now(); } }, 1500 + rand(3000)); };
    const act = () => { if (state === 'waiting') { state = 'early'; round++; } else if (state === 'go') { result = Math.round(performance.now() - start); state = 'result'; } else reset(); };
    key = (k) => { if (k === ' ') act(); }; pointer = act; reset();
    draw = () => { rect(0, 0, W, H, state === 'go' ? '#b6e970' : state === 'early' ? '#db8e89' : '#293c51'); text(state === 'waiting' ? 'Wait for green...' : state === 'go' ? 'TAP NOW!' : state === 'early' ? 'Too early! Tap to try again.' : `${result} ms — tap to try again`, W / 2, H / 2, 28, state === 'go' ? '#17231c' : '#fff'); setScore(state === 'result' ? `REACTION  /  ${result} MS` : 'READY  /  SET  /  GO'); };
  }
  const onKey = (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (!over) key(event.key);
  };
  const onPointer = (event) => {
    const bounds = canvas.getBoundingClientRect();
    if (!over) pointer((event.clientX - bounds.left) * W / bounds.width, (event.clientY - bounds.top) * H / bounds.height);
  };
  document.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);
  if (id === 'breakout' || id === 'pong' || id === 'dodger') canvas.addEventListener('pointermove', onPointer);
  function loop(now) {
    if (!alive) return;
    const dt = last ? Math.min(now - last, 32) : 0; last = now;
    if (!over) update(dt);
    background(); draw();
    if (over) { rect(0, 0, W, H, '#08101acc'); text(message, W / 2, H / 2 - 12, 32); text('Hit restart to play again', W / 2, H / 2 + 25, 15, '#c8f76a'); }
    frame = requestAnimationFrame(loop);
  }
  frame = requestAnimationFrame(loop);
  return () => { alive = false; cancelAnimationFrame(frame); timers.forEach(clearTimeout); document.removeEventListener('keydown', onKey); canvas.removeEventListener('pointerdown', onPointer); canvas.removeEventListener('pointermove', onPointer); };
}
