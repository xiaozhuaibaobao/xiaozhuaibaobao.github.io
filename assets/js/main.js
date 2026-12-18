/* ==========================================================================
   小猪爱宝宝 · 噜噜和噜妹的小宇宙
   Vanilla JS. No dependencies. Everything below is optional delight:
   the page reads perfectly without it.
   ========================================================================== */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const $ = (selector, scope = doc) => scope.querySelector(selector);
  const $$ = (selector, scope = doc) => Array.from(scope.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const pad2 = (n) => String(n).padStart(2, '0');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* ------------------------------------------------------------------------
     Header, scroll progress, active nav, timeline thread
     ------------------------------------------------------------------------ */
  const header = $('#siteHeader');
  const progressBar = $('#scrollProgress');
  const timeline = $('#timeline');
  const threadFill = $('#threadFill');
  const navLinks = $$('[data-nav]');
  const navSections = ['about', 'worlds', 'diary', 'letter']
    .map((id) => doc.getElementById(id))
    .filter(Boolean);
  const pulseSection = $('#pulse');

  let scrollQueued = false;

  function updateTimelineThread() {
    if (!timeline || !threadFill) return;
    const rect = timeline.getBoundingClientRect();
    const viewport = window.innerHeight;
    const distance = rect.height + viewport * 0.25;
    const travelled = viewport * 0.62 - rect.top;
    const ratio = clamp(travelled / distance, 0, 1);
    threadFill.style.height = `${(ratio * 100).toFixed(1)}%`;
  }

  function updateActiveNav() {
    if (!navLinks.length) return;
    const marker = window.scrollY + window.innerHeight * 0.42;
    let activeId = '';

    if (!pulseSection || marker < pulseSection.offsetTop) {
      navSections.forEach((section) => {
        if (section.offsetTop <= marker) activeId = section.id;
      });
    }

    navLinks.forEach((link) => {
      const isActive = link.getAttribute('href') === `#${activeId}`;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function updateOnScroll() {
    const y = window.scrollY || root.scrollTop;
    const max = root.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? clamp(y / max, 0, 1) : 0;

    if (header) header.classList.toggle('is-scrolled', y > 26);
    if (progressBar) progressBar.style.transform = `scaleX(${ratio})`;
    updateActiveNav();
    updateTimelineThread();
  }

  function requestScrollUpdate() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(() => {
      updateOnScroll();
      scrollQueued = false;
    });
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  updateOnScroll();

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */
  const revealItems = $$('.reveal');

  // Small stagger for groups that read best one after another.
  $$('.people .reveal').forEach((el, index) => el.style.setProperty('--reveal-delay', `${index * 90}ms`));
  $$('.timeline-item.reveal').forEach((el, index) => el.style.setProperty('--reveal-delay', `${index * 90}ms`));

  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });

    revealItems.forEach((el) => revealObserver.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     Stats count-up
     ------------------------------------------------------------------------ */
  const statsBlock = $('.stats');
  if (statsBlock) {
    const statNumbers = $$('[data-count]', statsBlock);

    const runCounters = () => {
      if (reduceMotion.matches) return;
      statNumbers.forEach((el) => {
        const target = parseInt(el.dataset.count, 10);
        const pad = parseInt(el.dataset.pad, 10) || 0;
        const duration = 1200;
        const start = performance.now();
        const step = (now) => {
          const progress = clamp((now - start) / duration, 0, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = String(Math.round(target * eased)).padStart(pad, '0');
          if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    };

    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      const statsObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          runCounters();
          observer.disconnect();
        });
      }, { threshold: 0.45 });
      statsObserver.observe(statsBlock);
    }
  }

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  const menuToggle = $('#menuToggle');
  const mobileMenu = $('#mobileMenu');
  const main = $('#main');
  const footer = $('.site-footer');

  if (menuToggle && mobileMenu) {
    const setInert = (value) => {
      if (main) main.inert = value;
      if (footer) footer.inert = value;
    };

    function setMenu(open, returnFocus = true) {
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
      mobileMenu.hidden = !open;
      header.classList.toggle('is-menu-open', open);
      doc.body.classList.toggle('is-locked', open);
      setInert(open);

      if (open) {
        const firstLink = $('a', mobileMenu);
        if (firstLink) window.setTimeout(() => firstLink.focus(), 80);
      } else if (returnFocus) {
        menuToggle.focus();
      }
    }

    menuToggle.addEventListener('click', () => {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });

    mobileMenu.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false, false);
    });

    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1180 && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false, false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Seven what-ifs
     ------------------------------------------------------------------------ */
  const worlds = [
    {
      label: '世界末日',
      title: '如果明天就是世界末日？',
      answer: '那就先吃完最后一块蛋糕，再一起逃。',
      note: '末日的最后一秒，也要和你挨在一起。',
      caption: '最后一秒，也要挨在一起。'
    },
    {
      label: '超级大雨',
      title: '如果下起超大的雨？',
      answer: '就共撑一把小伞，永远站向你这一边。',
      note: '雨再大，伞可以小，我们不可以散。',
      caption: '伞往你那边歪一点，没关系。'
    },
    {
      label: '冷到不行',
      title: '如果冬天冷到不行？',
      answer: '那就把围巾解开一半，分你一半。',
      note: '一条围巾，两个人，刚刚好够暖。',
      caption: '一条围巾，两个人，刚好够暖。'
    },
    {
      label: '隔着很远',
      title: '如果我们隔着很远很远？',
      answer: '红线从屏幕这头，一直牵到那一头。',
      note: '距离只能挡住拥抱，挡不住想你。',
      caption: '红线这头是你，那头也是你。'
    },
    {
      label: '去了太空',
      title: '如果我们去了太空？',
      answer: '那就在月亮上，也要挤在一起坐。',
      note: '宇宙很大，我的旁边只留给你。',
      caption: '宇宙很大，我只挨着你坐。'
    },
    {
      label: '一起变老',
      title: '如果有一天，我们老了？',
      answer: '围巾补了好多补丁，还是这一条。',
      note: '你变成老宝宝，我变成老小猪。',
      caption: '补了好多补丁，还是这一条。'
    },
    {
      label: '一切重来',
      title: '如果一切重来一次？',
      answer: '我还是会在那棵橘子树下，等你。',
      note: '重来一万次，也会喜欢你一万次。',
      caption: '重来一万次，还是在树下等你。'
    }
  ];

  const worldSlides = $$('.world-slide');
  const worldTabs = $$('.world-tab');
  const worldStage = $('#worldStage');
  const worldCopy = $('#worldCopy');
  const worldTitle = $('#worldTitle');
  const worldAnswer = $('#worldAnswer');
  const worldNote = $('#worldNote');
  const worldKicker = $('#worldKicker');
  const worldBadge = $('#worldBadge');
  const worldLabel = $('#worldLabel');
  const worldCaption = $('#worldCaption');
  const worldPrev = $('#worldPrev');
  const worldNext = $('#worldNext');
  const worldAutoButton = $('#worldAuto');
  const worldAutoText = $('#worldAutoText');

  if (worldStage && worldTabs.length && worldSlides.length) {
    let currentWorld = 0;
    let autoOn = !reduceMotion.matches;
    let autoTimer = null;
    let stageVisible = false;
    let pointerInside = false;
    let focusInside = false;

    function setAuto(on) {
      autoOn = on;
      if (worldAutoButton) worldAutoButton.setAttribute('aria-pressed', String(on));
      if (worldAutoText) worldAutoText.textContent = on ? '自动播放中' : '自动播放已暂停';
      if (on) startAuto();
      else stopAuto();
    }

    function startAuto() {
      stopAuto();
      if (!autoOn || !stageVisible || reduceMotion.matches) return;
      autoTimer = window.setInterval(() => selectWorld(currentWorld + 1), 6500);
    }

    function stopAuto() {
      if (autoTimer) {
        window.clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    function selectWorld(index, { user = false, focusTab = false } = {}) {
      const next = (index + worlds.length) % worlds.length;
      const world = worlds[next];
      currentWorld = next;

      worldSlides.forEach((slide, i) => {
        const active = i === next;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
      });

      worldTabs.forEach((tab, i) => {
        const active = i === next;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        tab.setAttribute('aria-controls', 'worldCopy');
        if (active) {
          worldCopy.setAttribute('aria-labelledby', tab.id);
          worldCopy.setAttribute('role', 'tabpanel');
          if (focusTab) tab.focus({ preventScroll: true });
        }
      });

      const number = pad2(next + 1);
      worldKicker.textContent = `IF NO. ${number}`;
      worldTitle.textContent = world.title;
      worldAnswer.textContent = world.answer;
      worldNote.textContent = world.note;
      worldBadge.textContent = `IF · ${number}`;
      worldLabel.textContent = world.label;
      worldCaption.textContent = world.caption;

      if (!reduceMotion.matches && worldCopy) {
        worldCopy.animate(
          [
            { opacity: 0, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ],
          { duration: 520, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
        );
      }

      if (user) setAuto(false);
    }

    worldTabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectWorld(index, { user: true }));

      tab.addEventListener('keydown', (event) => {
        const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();

        let next = index;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % worldTabs.length;
        if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + worldTabs.length) % worldTabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = worldTabs.length - 1;

        selectWorld(next, { user: true, focusTab: true });
      });
    });

    if (worldPrev) worldPrev.addEventListener('click', () => selectWorld(currentWorld - 1, { user: true }));
    if (worldNext) worldNext.addEventListener('click', () => selectWorld(currentWorld + 1, { user: true }));

    if (worldAutoButton) {
      worldAutoButton.addEventListener('click', () => {
        setAuto(!autoOn);
        if (autoOn) {
          pointerInside = false;
          focusInside = false;
        }
      });
    }

    worldStage.addEventListener('mouseenter', () => {
      pointerInside = true;
      stopAuto();
    });
    worldStage.addEventListener('mouseleave', () => {
      pointerInside = false;
      startAuto();
    });
    worldStage.addEventListener('focusin', () => {
      focusInside = true;
      stopAuto();
    });
    worldStage.addEventListener('focusout', (event) => {
      if (!worldStage.contains(event.relatedTarget)) {
        focusInside = false;
        startAuto();
      }
    });

    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      const stageObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          stageVisible = entry.isIntersecting;
          if (stageVisible) startAuto();
          else stopAuto();
        });
      }, { threshold: 0.22 });
      stageObserver.observe(worldStage);
    } else {
      stageVisible = true;
      startAuto();
    }

    if (reduceMotion.matches) {
      autoOn = false;
      if (worldAutoButton) worldAutoButton.setAttribute('aria-pressed', 'false');
      if (worldAutoText) worldAutoText.textContent = '自动播放已暂停';
    }

    selectWorld(0);
  }

  /* ------------------------------------------------------------------------
     Letter dialog
     ------------------------------------------------------------------------ */
  const letterDialog = $('#letterDialog');
  const envelopeBtn = $('#envelopeBtn');
  const openLetterBtn = $('#openLetterBtn');
  const letterClose = $('#letterClose');
  const letterCloseBtn = $('#letterCloseBtn');

  if (letterDialog && envelopeBtn) {
    const supportsDialog = typeof letterDialog.showModal === 'function';

    function openLetter() {
      if (!supportsDialog) {
        letterDialog.setAttribute('open', '');
      } else if (!letterDialog.open) {
        letterDialog.showModal();
      }
      doc.body.classList.add('is-locked');
      celebrateLetter();
    }

    function closeLetter() {
      if (supportsDialog) {
        if (letterDialog.open) letterDialog.close();
      } else {
        letterDialog.removeAttribute('open');
        doc.body.classList.remove('is-locked');
      }
    }

    [envelopeBtn, openLetterBtn].forEach((button) => {
      if (button) button.addEventListener('click', openLetter);
    });

    if (letterClose) letterClose.addEventListener('click', closeLetter);
    if (letterCloseBtn) letterCloseBtn.addEventListener('click', closeLetter);

    letterDialog.addEventListener('click', (event) => {
      if (event.target === letterDialog) closeLetter();
    });

    letterDialog.addEventListener('close', () => {
      doc.body.classList.remove('is-locked');
    });

    letterDialog.addEventListener('cancel', () => {
      doc.body.classList.remove('is-locked');
    });
  }

  function celebrateLetter() {
    if (reduceMotion.matches) return;
    const layer = doc.createElement('div');
    layer.className = 'letter-confetti';
    layer.setAttribute('aria-hidden', 'true');

    const glyphs = ['♥', '♥', '✦', '♡'];
    const colors = ['#ff788e', '#ffd5a8', '#fff3df', '#ffb199', '#f7c98f'];
    const count = window.innerWidth < 600 ? 12 : 28;

    for (let i = 0; i < count; i += 1) {
      const bit = doc.createElement('span');
      bit.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      bit.style.left = `${Math.random() * 100}vw`;
      bit.style.color = colors[Math.floor(Math.random() * colors.length)];
      bit.style.fontSize = `${14 + Math.random() * 22}px`;
      bit.style.setProperty('--delay', `${Math.random() * 0.5}s`);
      bit.style.setProperty('--duration', `${2.6 + Math.random() * 1.8}s`);
      bit.style.setProperty('--spin', `${(Math.random() - 0.5) * 240}deg`);
      bit.style.setProperty('--drift', `${(Math.random() - 0.5) * 160}px`);
      layer.appendChild(bit);
    }

    const host = letterDialog || doc.body;
    host.appendChild(layer);
    window.setTimeout(() => layer.remove(), 4600);
  }

  /* ------------------------------------------------------------------------
     Heart button
     ------------------------------------------------------------------------ */
  const heartButton = $('#heartButton');
  const heartCountEl = $('#heartCount');
  const heartParticles = $('#heartParticles');
  const heartWhisper = $('#heartWhisper');
  const HEART_KEY = 'xiaozhu-love-count';
  const whispers = [
    '因为是你，所以永远有理由。',
    '你一笑，世界就自动调成了暖色。',
    '你在我身边的时候，连发呆都很浪漫。',
    '你总是记得我随口说过的小事。',
    '你会把好吃的第一口留给我。',
    '你让我觉得，明天是值得期待的。',
    '你的拥抱，是我最熟的回家路。',
    '喜欢你这件事，我从来没有输过。'
  ];
  let whisperIndex = 0;

  if (heartButton && heartCountEl) {
    let heartCount = 520;
    try {
      const stored = parseInt(window.localStorage.getItem(HEART_KEY), 10);
      if (Number.isFinite(stored) && stored >= 520 && stored < 10000000) heartCount = stored;
    } catch (error) {
      /* localStorage can be blocked by privacy settings — the heart still works. */
    }

    const renderHeartCount = (value, bump = false) => {
      heartCountEl.textContent = String(value);
      if (bump) {
        heartCountEl.classList.remove('is-bump');
        // restart the little bump animation
        void heartCountEl.offsetWidth;
        heartCountEl.classList.add('is-bump');
      }
    };

    renderHeartCount(heartCount);

    const spawnHearts = () => {
      if (!heartParticles || reduceMotion.matches) return;
      const tones = ['#fff3df', '#ffe0c2', '#fff7ec', '#ffc9cf', '#ffdc9d'];
      const glyphs = ['♥', '♥', '♡', '✦'];
      const total = window.innerWidth < 600 ? 10 : 15;

      for (let i = 0; i < total; i += 1) {
        const particle = doc.createElement('span');
        particle.className = 'heart-particle';
        particle.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
        particle.style.setProperty('--size', `${14 + Math.random() * 20}px`);
        particle.style.setProperty('--drift', `${(Math.random() - 0.5) * 240}px`);
        particle.style.setProperty('--rise', `${-(150 + Math.random() * 190)}px`);
        particle.style.setProperty('--scale', `${0.75 + Math.random() * 0.7}`);
        particle.style.setProperty('--rot', `${(Math.random() - 0.5) * 80}deg`);
        particle.style.setProperty('--tone', tones[Math.floor(Math.random() * tones.length)]);
        particle.style.left = `${38 + Math.random() * 24}%`;
        particle.style.animationDelay = `${Math.random() * 0.12}s`;
        heartParticles.appendChild(particle);
        particle.addEventListener('animationend', () => particle.remove(), { once: true });
      }
    };

    const showNextWhisper = () => {
      if (!heartWhisper) return;
      whisperIndex = (whisperIndex + 1) % whispers.length;
      const text = whispers[whisperIndex];
      if (reduceMotion.matches) {
        heartWhisper.textContent = `“${text}”`;
        return;
      }
      heartWhisper.classList.add('is-swapping');
      window.setTimeout(() => {
        heartWhisper.textContent = `“${text}”`;
        heartWhisper.classList.remove('is-swapping');
      }, 180);
    };

    heartButton.addEventListener('click', () => {
      heartCount += 1;
      renderHeartCount(heartCount, true);
      spawnHearts();
      showNextWhisper();
      try {
        window.localStorage.setItem(HEART_KEY, String(heartCount));
      } catch (error) {
        /* no problem: the count just lives for this visit */
      }
    });
  }

  /* ------------------------------------------------------------------------
     Little music box (Web Audio, synthesized on the spot)
     A soft 4-bar loop: Cmaj7 – Am7 – Fmaj7 – G6, 72 bpm, no audio files.
     ------------------------------------------------------------------------ */
  const musicToggle = $('#musicToggle');
  const heroMusic = $('#heroMusic');
  const musicToggleText = $('.music-toggle-text', musicToggle || doc);
  const heroMusicLabel = $('.hero-music-label', heroMusic || doc);

  const MusicBox = (() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const BEAT = 60 / 74;
    const BAR = BEAT * 4;
    const LOOP = BAR * 4;
    const chords = [
      { bass: 48, notes: [60, 64, 67, 71] }, // Cmaj7
      { bass: 45, notes: [57, 60, 64, 67] }, // Am7
      { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj7
      { bass: 43, notes: [55, 59, 62, 64] }  // G6
    ];
    const melody = [
      [0, 76, 1], [1, 79, 1], [2, 84, 2], [3.5, 83, 0.5],
      [4, 81, 1], [5, 76, 1], [6, 72, 2], [7.5, 76, 0.5],
      [8, 77, 1], [9, 81, 1], [10, 84, 2], [11.5, 81, 0.5],
      [12, 79, 1], [13, 83, 1], [14, 86, 2], [15.5, 83, 0.5]
    ];
    const arpPattern = [0, 1, 2, 3, 2, 1, 2, 3];

    let ctx = null;
    let bus = null;
    let timer = null;
    let nextLoopStart = 0;
    let playing = false;

    const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

    function ensureContext() {
      if (ctx || !AudioCtx) return ctx;
      ctx = new AudioCtx();
      return ctx;
    }

    function makeBus() {
      const input = ctx.createGain();
      input.gain.value = 1;

      const output = ctx.createGain();
      output.gain.value = 0.0001;
      output.connect(ctx.destination);

      const dry = ctx.createGain();
      dry.gain.value = 0.85;
      input.connect(dry);
      dry.connect(output);

      const delay = ctx.createDelay(1.4);
      delay.delayTime.value = 0.36;

      const feedback = ctx.createGain();
      feedback.gain.value = 0.26;

      const wet = ctx.createGain();
      wet.gain.value = 0.32;

      input.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(output);

      const now = ctx.currentTime;
      output.gain.setValueAtTime(0.0001, now);
      output.gain.exponentialRampToValueAtTime(0.9, now + 1.4);

      return { input, output, delay, dry, wet, feedback };
    }

    function playNote(targetBus, time, midi, duration, velocity, type = 'sine', detune = 0) {
      if (!targetBus) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq(midi);
      osc.detune.value = detune;

      const peak = Math.max(0.0002, velocity);
      const end = time + Math.max(0.18, duration);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(peak, time + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(targetBus.input);
      osc.start(time);
      osc.stop(end + 0.08);
    }

    function scheduleLoop(start, targetBus) {
      // Warm bass + pad + music-box arpeggio.
      chords.forEach((chord, bar) => {
        const t = start + bar * BAR;
        playNote(targetBus, t, chord.bass, BEAT * 3.7, 0.05, 'sine');
        playNote(targetBus, t, chord.bass + 12, BEAT * 3.7, 0.018, 'sine');
        chord.notes.forEach((note) => playNote(targetBus, t, note, BEAT * 3.9, 0.017, 'sine'));

        arpPattern.forEach((noteIndex, step) => {
          playNote(
            targetBus,
            t + step * BEAT * 0.5,
            chord.notes[noteIndex] + 12,
            BEAT * 0.9,
            0.022,
            'triangle'
          );
        });
      });

      // A very simple, very sincere melody.
      melody.forEach(([beat, midi, length]) => {
        const t = start + beat * BEAT;
        playNote(targetBus, t, midi, length * BEAT * 1.15, 0.06, 'triangle');
        playNote(targetBus, t, midi + 12, length * BEAT * 0.75, 0.011, 'sine');
      });
    }

    function pump() {
      if (!ctx || !bus) return;
      while (nextLoopStart < ctx.currentTime + 1.9) {
        scheduleLoop(nextLoopStart, bus);
        nextLoopStart += LOOP;
      }
    }

    async function start() {
      if (playing) return;
      if (!ensureContext()) throw new Error('Web Audio is not supported in this browser.');
      await ctx.resume();
      playing = true;
      bus = makeBus();
      nextLoopStart = ctx.currentTime + 0.16;
      pump();
      if (timer) window.clearInterval(timer);
      timer = window.setInterval(pump, 180);
    }

    function stop() {
      if (!playing) return;
      playing = false;
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }

      const oldBus = bus;
      bus = null;
      if (oldBus && ctx) {
        const now = ctx.currentTime;
        oldBus.output.gain.cancelScheduledValues(now);
        oldBus.output.gain.setTargetAtTime(0.0001, now, 0.1);
        window.setTimeout(() => {
          try {
            oldBus.input.disconnect();
            oldBus.delay.disconnect();
            oldBus.dry.disconnect();
            oldBus.wet.disconnect();
            oldBus.feedback.disconnect();
            oldBus.output.disconnect();
          } catch (error) {
            /* already disconnected */
          }
        }, 700);
      }
    }

    return {
      toggle() {
        if (playing) {
          stop();
          return false;
        }
        return start().then(() => true);
      },
      isPlaying() { return playing; }
    };
  })();

  function syncMusicUI(playing) {
    [musicToggle, heroMusic].forEach((button) => {
      if (!button) return;
      button.setAttribute('aria-pressed', String(playing));
      button.setAttribute('aria-label', playing ? '暂停小情歌' : '播放小情歌');
    });
    if (musicToggleText) musicToggleText.textContent = playing ? '暂停' : '小情歌';
    if (heroMusicLabel) heroMusicLabel.textContent = playing ? '正在播放…' : '听首小情歌';
  }

  async function toggleMusic() {
    try {
      const playing = await MusicBox.toggle();
      syncMusicUI(playing);
    } catch (error) {
      syncMusicUI(false);
      // The page should still feel finished when audio is unavailable.
      console.warn('Music box unavailable:', error);
    }
  }

  [musicToggle, heroMusic].forEach((button) => {
    if (button) button.addEventListener('click', toggleMusic);
  });

  /* ------------------------------------------------------------------------
     Tiny heart trail for mouse users
     ------------------------------------------------------------------------ */
  const trailCanvas = $('#heartTrail');
  if (trailCanvas && finePointer.matches && !reduceMotion.matches) {
    const context = trailCanvas.getContext('2d');
    if (context) {
      let width = window.innerWidth;
      let height = window.innerHeight;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      let particles = [];
      let raf = null;
      let lastSpawn = 0;

      const resizeCanvas = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        trailCanvas.width = Math.round(width * dpr);
        trailCanvas.height = Math.round(height * dpr);
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const drawHeart = (x, y, size, rotation, color, alpha) => {
        context.save();
        context.translate(x, y);
        context.rotate(rotation);
        context.scale(size / 16, size / 16);
        context.globalAlpha = alpha;
        context.fillStyle = color;
        context.beginPath();
        context.moveTo(0, 5);
        context.bezierCurveTo(-9, -2, -7, -12, 0, -6);
        context.bezierCurveTo(7, -12, 9, -2, 0, 5);
        context.fill();
        context.restore();
      };

      function tick() {
        context.clearRect(0, 0, width, height);
        particles.forEach((particle) => {
          particle.x += particle.vx;
          particle.y += particle.vy;
          particle.vy += 0.01;
          particle.rotation += 0.008;
          particle.life -= 0.019;
          if (particle.life > 0) {
            drawHeart(particle.x, particle.y, particle.size, particle.rotation, particle.color, particle.life * 0.8);
          }
        });
        particles = particles.filter((particle) => particle.life > 0);

        if (particles.length) {
          raf = window.requestAnimationFrame(tick);
        } else {
          context.clearRect(0, 0, width, height);
          raf = null;
        }
      }

      const spawnTrail = (event) => {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        trailCanvas.classList.add('is-on');
        const now = performance.now();
        if (now - lastSpawn < 42) return;
        lastSpawn = now;
        if (particles.length > 24) particles.shift();

        const colors = ['#ff788e', '#ff9d88', '#f7a23c'];
        particles.push({
          x: event.clientX + (Math.random() - 0.5) * 12,
          y: event.clientY + (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * 0.55,
          vy: -0.25 - Math.random() * 0.6,
          size: 4 + Math.random() * 7,
          rotation: (Math.random() - 0.5) * 0.7,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1
        });

        if (!raf) raf = window.requestAnimationFrame(tick);
      };

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
      window.addEventListener('pointermove', spawnTrail, { passive: true });
      doc.addEventListener('mouseleave', () => trailCanvas.classList.remove('is-on'));
    }
  }

  /* ------------------------------------------------------------------------
     Small niceties
     ------------------------------------------------------------------------ */
  // If the visitor changes reduced motion while the page is open, don't leave
  // auto-playing content running.
  if (typeof reduceMotion.addEventListener === 'function') {
    reduceMotion.addEventListener('change', (event) => {
      if (event.matches) {
        const auto = $('#worldAuto');
        if (auto && auto.getAttribute('aria-pressed') === 'true') auto.click();
        revealItems.forEach((el) => el.classList.add('is-visible'));
      }
    });
  }

  // Mark the page as ready (handy for CSS hooks and debugging).
  root.classList.add('is-ready');
})();
