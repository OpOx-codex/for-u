/* A Little Surprise ♡ — vanilla JS, no dependencies */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const welcome = $('pageWelcome');
  const letterPage = $('pageLetter');
  const gift = $('gift');
  const heartsLayer = $('hearts');
  const musicBtn = $('musicBtn');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Floating hearts ---------- */
  const HEARTS = ['♡', '♥', '❀', '✦'];

  function spawnHeart(x, burst = false) {
    const el = document.createElement('span');
    el.className = 'float-heart';
    el.textContent = HEARTS[Math.floor(Math.random() * HEARTS.length)];
    el.style.left = (x ?? Math.random() * 100) + '%';
    el.style.fontSize = (burst ? 16 + Math.random() * 26 : 12 + Math.random() * 22) + 'px';
    el.style.setProperty('--drift', (Math.random() * 120 - 60) + 'px');
    el.style.animationDuration = (burst ? 3 + Math.random() * 2 : 8 + Math.random() * 8) + 's';
    heartsLayer.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }

  if (!reduceMotion) {
    setInterval(() => { if (!document.hidden) spawnHeart(); }, 900);
    for (let i = 0; i < 8; i++) setTimeout(() => spawnHeart(), i * 250);
  }

  /* ---------- Page transitions ---------- */
  let busy = false;

  function showPage(from, to) {
    if (busy) return;
    busy = true;
    from.classList.remove('is-visible');
    from.setAttribute('aria-hidden', 'true');

    setTimeout(() => {
      from.classList.remove('is-active');
      to.classList.add('is-active');
      to.scrollTop = 0;
      void to.offsetWidth;                       // restart transition
      to.classList.add('is-visible');
      to.removeAttribute('aria-hidden');
      busy = false;
    }, reduceMotion ? 0 : 650);
  }

  // Welcome page starts visible
  requestAnimationFrame(() => welcome.classList.add('is-visible'));

  $('openBtn').addEventListener('click', () => {
    if (busy) return;
    gift.classList.add('is-opening');
    if (!reduceMotion) for (let i = 0; i < 18; i++) setTimeout(() => spawnHeart(30 + Math.random() * 40, true), i * 40);
    setTimeout(() => showPage(welcome, letterPage), reduceMotion ? 0 : 1300);
  });

  $('backBtn').addEventListener('click', () => {
    gift.classList.remove('is-opening');
    showPage(letterPage, welcome);
  });

  /* ---------- Page 3 · Birthday cake ---------- */
  const cakePage = $('pageCake');
  const cake = $('cake');
  const loveMsg = $('loveMsg');
  const blowBtn = $('blowBtn');
  let lit = true;

  function relight() {
    lit = true;
    cake.classList.remove('is-out');
    loveMsg.classList.remove('is-shown');
    blowBtn.textContent = 'Blow';
  }

  function blow() {
    if (lit) {
      lit = false;
      cake.classList.remove('is-wobbling');
      void cake.offsetWidth;
      cake.classList.add('is-wobbling', 'is-out');
      blowBtn.textContent = 'Light them again ♡';
      setTimeout(() => loveMsg.classList.add('is-shown'), reduceMotion ? 0 : 900);
      if (!reduceMotion) for (let i = 0; i < 26; i++) setTimeout(() => spawnHeart(Math.random() * 100, true), 900 + i * 50);
    } else {
      relight();
    }
  }

  $('cakeBtn').addEventListener('click', () => { relight(); showPage(letterPage, cakePage); });
  $('cakeBackBtn').addEventListener('click', () => showPage(cakePage, letterPage));
  blowBtn.addEventListener('click', blow);

  /* ---------- Music: a soft music-box lullaby made with the Web Audio API ---------- */
  // No audio files needed, so it works offline. Never autoplays.
  let ctx = null, timer = null, step = 0, nextTime = 0, playing = false;

  const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, F4: 349.23, B3: 246.94, G3: 196.0, C3: 130.81, F3: 174.61 };
  // [melody, bass] per beat
  const SONG = [
    ['E5', 'C3'], ['G5', null], ['E5', null], ['C5', 'G3'],
    ['D5', null], ['E5', null], ['D5', 'C3'], [null, null],
    ['C5', 'F3'], ['E5', null], ['C5', null], ['A4', 'F3'],
    ['G4', 'G3'], ['A4', null], ['G4', null], [null, null],
    ['E5', 'C3'], ['G5', null], ['E5', null], ['D5', 'G3'],
    ['C5', null], ['D5', null], ['E5', 'F3'], ['D5', null],
    ['C5', 'G3'], ['G4', null], ['A4', null], ['C5', 'C3'],
    [null, null], [null, null], [null, null], [null, null],
  ];
  const BEAT = 0.46;

  function chime(freq, when, vol = 0.12, dur = 1.6) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    o2.type = 'triangle'; o2.frequency.value = freq * 2;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); o2.connect(g); g.connect(ctx.destination);
    o.start(when); o2.start(when); o.stop(when + dur); o2.stop(when + dur);
  }

  function schedule() {
    while (nextTime < ctx.currentTime + 0.6) {
      const [mel, bass] = SONG[step % SONG.length];
      if (mel) chime(NOTE[mel], nextTime);
      if (bass) chime(NOTE[bass], nextTime, 0.09, 2.2);
      nextTime += BEAT; step++;
    }
  }

  function setMusic(on) {
    if (on) {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume();
      nextTime = ctx.currentTime + 0.1;
      timer = setInterval(schedule, 150);
    } else {
      clearInterval(timer);
      if (ctx) ctx.suspend();
    }
    playing = on;
    musicBtn.classList.toggle('is-playing', on);
    musicBtn.setAttribute('aria-pressed', String(on));
    const label = on ? 'Pause music' : 'Play music';
    musicBtn.setAttribute('aria-label', label);
    musicBtn.title = label;
  }

  musicBtn.addEventListener('click', () => {
    try { setMusic(!playing); } catch (e) { console.warn('Audio unavailable', e); }
  });
})();
