// PopQuiz! — plain JavaScript + DOM, no libraries.
(() => {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const TIME = { easy: 20, medium: 15, hard: 10 };
  const LETTERS = ['A', 'B', 'C', 'D'];
  const RING_LEN = 2 * Math.PI * 44; // timer circle circumference

  // ---------- small storage helper (works even if storage is blocked) ----------
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
    }
  };

  // ---------- state ----------
  const settings = { name: '', category: 'general', level: 'medium', count: 10 };
  let quiz = null; // the running game
  let soundOn = store.get('pq.sound', true);

  // ---------- elements ----------
  const screens = { start: $('#startScreen'), quiz: $('#quizScreen'), result: $('#resultScreen') };
  const el = {
    name: $('#playerName'), categoryGroup: $('#categoryGroup'), levelGroup: $('#levelGroup'), countGroup: $('#countGroup'),
    startBtn: $('#startBtn'), bestLine: $('#bestLine'),
    qCounter: $('#qCounter span'), score: $('#scoreVal'), streak: $('#streakVal'), streakChip: $('#streakChip'),
    progress: $('#progressBar'), card: $('#quizCard'), timer: $('#timer'), timerBar: $('#timerBar'), timeLeft: $('#timeLeft'),
    qCat: $('#qCat'), question: $('#questionText'), options: $('#options'), feedback: $('#feedback'),
    fifty: $('#fiftyBtn'), plusTime: $('#timeBtn'), skip: $('#skipBtn'), next: $('#nextBtn'),
    ring: $('#resultRing'), percent: $('#percentVal'), badge: $('#rankBadge span'), resultTitle: $('#resultTitle'), resultMsg: $('#resultMsg'),
    newBest: $('#newBest'), review: $('#reviewList'), toast: $('#toast')
  };

  // ---------- helpers ----------
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const icon = (name) => `<svg class="i"><use href="#${name}"/></svg>`;
  const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function show(name) {
    Object.entries(screens).forEach(([key, node]) => node.classList.toggle('active', key === name));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  let toastTimer = 0;
  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2200);
  }

  // ---------- sound (tiny beeps made with the Web Audio API) ----------
  let audio = null;
  function beep(freq = 600, dur = 0.12, type = 'sine', vol = 0.08) {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      o.connect(g).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + dur);
    } catch { /* audio not available */ }
  }
  const sounds = {
    right: () => { beep(660, 0.1, 'triangle'); setTimeout(() => beep(990, 0.16, 'triangle'), 90); },
    wrong: () => beep(180, 0.3, 'sawtooth', 0.05),
    tick: () => beep(1200, 0.04, 'square', 0.03),
    click: () => beep(500, 0.05, 'triangle', 0.04)
  };

  // ---------- start screen ----------
  function renderCategories() {
    el.categoryGroup.innerHTML = CATEGORIES.map((c) => `
      <button class="choice ${c.id === settings.category ? 'on' : ''}" data-value="${c.id}" role="radio"
        aria-checked="${c.id === settings.category}" style="--cc:${c.color}">
        <span class="choice-icon">${icon(c.icon)}</span>
        <span class="choice-name">${c.name}</span>
        <small>${QUESTIONS[c.id].length} questions</small>
      </button>`).join('');
  }

  function bindSegment(group, key, cast = (v) => v) {
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-value]');
      if (!btn) return;
      sounds.click();
      settings[key] = cast(btn.dataset.value);
      group.querySelectorAll('[data-value]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on);
      });
      updateBestLine();
    });
  }

  const bestKey = () => `pq.best.${settings.category}.${settings.level}`;
  function updateBestLine() {
    const best = store.get(bestKey(), null);
    const cat = CATEGORIES.find((c) => c.id === settings.category).name;
    el.bestLine.innerHTML = best
      ? `${icon('i-trophy')} Best in ${cat} (${settings.level}): <b>${best.score}</b> pts by ${escapeHTML(best.name)}`
      : `${icon('i-trophy')} No best score yet for ${cat} (${settings.level}). Be the first!`;
  }

  // ---------- quiz ----------
  function startQuiz() {
    settings.name = el.name.value.trim() || 'Player';
    store.set('pq.name', settings.name);
    const pool = shuffle(QUESTIONS[settings.category]).slice(0, settings.count);
    quiz = {
      questions: pool.map((item) => {
        // shuffle the options but remember which one is right
        const order = shuffle([0, 1, 2, 3]);
        return { q: item.q, options: order.map((i) => item.options[i]), answer: order.indexOf(item.answer) };
      }),
      index: 0, score: 0, streak: 0, bestStreak: 0,
      results: [], // {status: 'right'|'wrong'|'skipped'|'timeout', chosen, time}
      limit: TIME[settings.level],
      lifelines: { fifty: true, time: true, skip: true },
      timer: 0, left: 0, started: 0, locked: false
    };
    el.score.textContent = '0';
    el.streak.textContent = '0';
    [el.fifty, el.plusTime, el.skip].forEach((b) => { b.disabled = false; b.classList.remove('used'); });
    show('quiz');
    renderQuestion();
  }

  function renderQuestion() {
    const q = quiz.questions[quiz.index];
    const total = quiz.questions.length;
    quiz.locked = false;
    el.qCounter.textContent = `${quiz.index + 1} / ${total}`;
    el.progress.style.width = `${(quiz.index / total) * 100}%`;
    el.qCat.innerHTML = `${icon(CATEGORIES.find((c) => c.id === settings.category).icon)} ${CATEGORIES.find((c) => c.id === settings.category).name} · Question ${quiz.index + 1}`;
    el.question.textContent = q.q;
    el.options.innerHTML = q.options.map((opt, i) => `
      <button class="option" data-index="${i}" style="--delay:${i * 70}ms">
        <span class="letter">${LETTERS[i]}</span>
        <span class="opt-text">${escapeHTML(opt)}</span>
        <span class="mark"></span>
      </button>`).join('');
    el.next.disabled = true;
    el.next.innerHTML = quiz.index === total - 1 ? `See result ${icon('i-trophy')}` : `Next ${icon('i-arrow')}`;
    el.feedback.textContent = '';
    el.feedback.className = 'feedback';
    el.fifty.disabled = !quiz.lifelines.fifty;
    el.plusTime.disabled = !quiz.lifelines.time;
    el.skip.disabled = !quiz.lifelines.skip;

    // re-trigger the card entrance animation
    el.card.classList.remove('enter');
    void el.card.offsetWidth;
    el.card.classList.add('enter');

    startTimer(quiz.limit);
  }

  function startTimer(seconds) {
    clearInterval(quiz.timer);
    quiz.left = seconds;
    quiz.max = seconds;
    quiz.started = performance.now();
    drawTimer();
    quiz.timer = setInterval(() => {
      quiz.left -= 1;
      drawTimer();
      if (quiz.left <= 3 && quiz.left > 0) sounds.tick();
      if (quiz.left <= 0) {
        clearInterval(quiz.timer);
        finishQuestion(null, 'timeout');
      }
    }, 1000);
  }

  function drawTimer() {
    const ratio = Math.max(0, quiz.left / quiz.max);
    const s = Math.max(0, quiz.left);
    el.timeLeft.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    el.timerBar.style.strokeDasharray = RING_LEN;
    el.timerBar.style.strokeDashoffset = RING_LEN * (1 - ratio);
    el.timer.classList.toggle('warn', quiz.left <= 5 && quiz.left > 3);
    el.timer.classList.toggle('danger', quiz.left <= 3);
  }

  function choose(index) {
    if (!quiz || quiz.locked) return;
    const q = quiz.questions[quiz.index];
    finishQuestion(index, index === q.answer ? 'right' : 'wrong');
  }

  function finishQuestion(chosen, status) {
    if (quiz.locked) return;
    quiz.locked = true;
    clearInterval(quiz.timer);
    const q = quiz.questions[quiz.index];
    const time = Math.min(quiz.limit, (performance.now() - quiz.started) / 1000);
    let gained = 0;

    if (status === 'right') {
      quiz.streak += 1;
      quiz.bestStreak = Math.max(quiz.bestStreak, quiz.streak);
      const timeBonus = Math.round((Math.max(0, quiz.left) / quiz.max) * 10);
      const streakBonus = quiz.streak >= 3 ? 5 : 0;
      gained = 10 + timeBonus + streakBonus;
      quiz.score += gained;
      sounds.right();
    } else {
      quiz.streak = 0;
      if (status === 'wrong') sounds.wrong();
    }
    quiz.results.push({ status, chosen, time, gained });

    // paint the options
    el.options.querySelectorAll('.option').forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.answer) { btn.classList.add('correct'); btn.querySelector('.mark').innerHTML = icon('i-check'); }
      if (i === chosen && status === 'wrong') { btn.classList.add('wrong'); btn.querySelector('.mark').innerHTML = icon('i-x'); }
    });

    const msg = {
      right: `Correct! +${gained} points${quiz.streak >= 3 ? ` · ${quiz.streak} in a row 🔥` : ''}`,
      wrong: `Not quite. The answer is ${LETTERS[q.answer]}: ${q.options[q.answer]}`,
      timeout: `Time's up! The answer is ${LETTERS[q.answer]}: ${q.options[q.answer]}`,
      skipped: `Skipped. The answer was ${LETTERS[q.answer]}: ${q.options[q.answer]}`
    }[status];
    el.feedback.textContent = msg;
    el.feedback.className = `feedback show ${status}`;
    if (status === 'wrong' || status === 'timeout') {
      el.card.classList.remove('shake');
      void el.card.offsetWidth;
      el.card.classList.add('shake');
    }

    el.score.textContent = quiz.score;
    el.score.parentElement.classList.remove('pop');
    void el.score.offsetWidth;
    if (gained) el.score.parentElement.classList.add('pop');
    el.streak.textContent = quiz.streak;
    el.streakChip.classList.toggle('hot', quiz.streak >= 3);
    el.progress.style.width = `${((quiz.index + 1) / quiz.questions.length) * 100}%`;
    [el.fifty, el.plusTime, el.skip].forEach((b) => (b.disabled = true));
    el.next.disabled = false;
    el.next.focus({ preventScroll: true });
  }

  function nextQuestion() {
    if (!quiz || !quiz.locked) return;
    sounds.click();
    if (quiz.index < quiz.questions.length - 1) {
      quiz.index += 1;
      renderQuestion();
    } else {
      showResult();
    }
  }

  // ---------- lifelines ----------
  function useFifty() {
    if (!quiz.lifelines.fifty || quiz.locked) return;
    quiz.lifelines.fifty = false;
    el.fifty.disabled = true;
    el.fifty.classList.add('used');
    const q = quiz.questions[quiz.index];
    const wrong = shuffle([0, 1, 2, 3].filter((i) => i !== q.answer)).slice(0, 2);
    wrong.forEach((i) => {
      const btn = el.options.querySelector(`[data-index="${i}"]`);
      btn.disabled = true;
      btn.classList.add('removed');
    });
    sounds.click();
    toast('Two wrong answers removed');
  }
  function useTime() {
    if (!quiz.lifelines.time || quiz.locked) return;
    quiz.lifelines.time = false;
    el.plusTime.disabled = true;
    el.plusTime.classList.add('used');
    quiz.left += 10;
    quiz.max = Math.max(quiz.max, quiz.left);
    drawTimer();
    sounds.click();
    toast('+10 seconds');
  }
  function useSkip() {
    if (!quiz.lifelines.skip || quiz.locked) return;
    quiz.lifelines.skip = false;
    el.skip.classList.add('used');
    finishQuestion(null, 'skipped');
  }

  // ---------- result ----------
  function showResult() {
    const total = quiz.questions.length;
    const count = (s) => quiz.results.filter((r) => r.status === s).length;
    const right = count('right');
    const wrong = count('wrong');
    const missed = count('skipped') + count('timeout');
    const percent = Math.round((right / total) * 100);
    const avg = quiz.results.reduce((s, r) => s + r.time, 0) / total;

    let rank, title, msg;
    if (percent === 100) [rank, title, msg] = ['Quiz Legend', 'Perfect score!', 'Every single answer right. Try a harder level next.'];
    else if (percent >= 80) [rank, title, msg] = ['Quiz Master', 'Brilliant!', 'You really know this topic.'];
    else if (percent >= 60) [rank, title, msg] = ['Sharp Mind', 'Nice work!', 'A solid score. A couple more and you are a master.'];
    else if (percent >= 40) [rank, title, msg] = ['Rising Star', 'Good effort!', 'Review the answers below and try again.'];
    else [rank, title, msg] = ['Explorer', 'Keep going!', 'Every quiz teaches something. Check the review and play again.'];

    el.badge.textContent = rank;
    el.resultTitle.textContent = `${title}`;
    el.resultMsg.textContent = `${settings.name}, ${msg.charAt(0).toLowerCase()}${msg.slice(1)}`;
    $('#stScore').textContent = quiz.score;
    $('#stRight').textContent = right;
    $('#stWrong').textContent = wrong;
    $('#stSkip').textContent = missed;
    $('#stAvg').textContent = `${avg.toFixed(1)}s`;
    $('#stStreak').textContent = quiz.bestStreak;

    // best score per category + level
    const best = store.get(bestKey(), null);
    const isBest = !best || quiz.score > best.score;
    if (isBest && quiz.score > 0) store.set(bestKey(), { score: quiz.score, name: settings.name });
    el.newBest.hidden = !(isBest && quiz.score > 0);

    // review list
    el.review.innerHTML = quiz.questions.map((q, i) => {
      const r = quiz.results[i];
      const label = { right: 'Correct', wrong: 'Wrong', skipped: 'Skipped', timeout: 'Timed out' }[r.status];
      const yours = r.chosen === null ? '—' : `${LETTERS[r.chosen]}. ${escapeHTML(q.options[r.chosen])}`;
      return `<li class="rv ${r.status}">
        <span class="rv-icon">${icon(r.status === 'right' ? 'i-check' : r.status === 'wrong' ? 'i-x' : 'i-skip')}</span>
        <div><p class="rv-q">${escapeHTML(q.q)}</p>
        <p class="rv-a"><b>Answer:</b> ${LETTERS[q.answer]}. ${escapeHTML(q.options[q.answer])}
        ${r.status === 'wrong' ? `<span class="rv-yours">· Yours: ${yours}</span>` : ''}</p></div>
        <span class="rv-tag">${label}${r.gained ? ` · +${r.gained}` : ''}</span>
      </li>`;
    }).join('');

    show('result');
    // animate the percentage ring
    el.ring.style.setProperty('--p', 0);
    el.percent.textContent = '0%';
    let p = 0;
    const step = () => {
      p = Math.min(percent, p + Math.max(1, Math.round(percent / 30)));
      el.ring.style.setProperty('--p', p);
      el.percent.textContent = `${p}%`;
      if (p < percent) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    if (percent >= 60) confetti();
    updateBestLine();
  }

  function shareResult() {
    const right = quiz.results.filter((r) => r.status === 'right').length;
    const cat = CATEGORIES.find((c) => c.id === settings.category).name;
    const text = `💡 PopQuiz!: ${settings.name} scored ${quiz.score} pts (${right}/${quiz.questions.length}) in ${cat} on ${settings.level}!`;
    const done = () => toast('Result copied to clipboard');
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => toast(text));
    else toast(text);
  }

  // ---------- confetti (small canvas animation) ----------
  function confetti() {
    const canvas = $('#confetti');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    const W = (canvas.width = innerWidth);
    const H = (canvas.height = innerHeight);
    const colors = ['#ffc83d', '#4fd1ff', '#8be04e', '#ff6f61', '#ffffff', '#ff4f9a'];
    const bits = Array.from({ length: 140 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * 200, y: H * 0.35,
      vx: (Math.random() - 0.5) * 14, vy: Math.random() * -14 - 4,
      s: 6 + Math.random() * 6, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      c: colors[(Math.random() * colors.length) | 0]
    }));
    let frames = 0;
    (function frame() {
      ctx.clearRect(0, 0, W, H);
      bits.forEach((b) => {
        b.vy += 0.4; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
        ctx.restore();
      });
      if (++frames < 150) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, W, H);
    })();
  }

  // ---------- theme + sound buttons ----------
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $('#themeBtn use').setAttribute('href', theme === 'night' ? '#i-sun' : '#i-moon');
    $('#themeBtn').setAttribute('aria-label', theme === 'night' ? 'Purple theme' : 'Night theme');
    store.set('pq.theme', theme);
  }
  function applySound() {
    $('#soundBtn use').setAttribute('href', soundOn ? '#i-sound' : '#i-mute');
    $('#soundBtn').setAttribute('aria-label', soundOn ? 'Mute sound' : 'Turn sound on');
    store.set('pq.sound', soundOn);
  }

  function goHome() {
    if (quiz) clearInterval(quiz.timer);
    quiz = null;
    show('start');
    updateBestLine();
  }

  // ---------- events ----------
  el.categoryGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-value]');
    if (!btn) return;
    sounds.click();
    settings.category = btn.dataset.value;
    renderCategories();
    updateBestLine();
  });
  bindSegment(el.levelGroup, 'level');
  bindSegment(el.countGroup, 'count', Number);
  el.startBtn.addEventListener('click', startQuiz);
  el.options.addEventListener('click', (e) => {
    const btn = e.target.closest('.option');
    if (btn && !btn.disabled) choose(Number(btn.dataset.index));
  });
  el.next.addEventListener('click', nextQuestion);
  el.fifty.addEventListener('click', useFifty);
  el.plusTime.addEventListener('click', useTime);
  el.skip.addEventListener('click', useSkip);
  $('#retryBtn').addEventListener('click', startQuiz);
  $('#homeBtn').addEventListener('click', goHome);
  $('#brandHome').addEventListener('click', (e) => { e.preventDefault(); goHome(); });
  $('#shareBtn').addEventListener('click', shareResult);
  $('#themeBtn').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'night' ? 'purple' : 'night'));
  $('#soundBtn').addEventListener('click', () => { soundOn = !soundOn; applySound(); });

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') {
      if (e.key === 'Enter') startQuiz();
      return;
    }
    if (screens.quiz.classList.contains('active') && quiz) {
      const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
      const k = e.key.toLowerCase();
      if (k in map) {
        const btn = el.options.querySelector(`[data-index="${map[k]}"]`);
        if (btn && !btn.disabled) choose(map[k]);
      } else if (e.key === 'Enter' && quiz.locked) {
        e.preventDefault();
        nextQuestion();
      }
    }
  });

  // ---------- init ----------
  el.name.value = store.get('pq.name', '');
  applyTheme(store.get('pq.theme', 'purple'));
  applySound();
  renderCategories();
  updateBestLine();
})();
