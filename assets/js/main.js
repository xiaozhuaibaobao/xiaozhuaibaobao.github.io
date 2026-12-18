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
     Tiny storage helper (collecting progress lives in this browser only)
     ------------------------------------------------------------------------ */
  const store = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem('xzb2:' + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem('xzb2:' + key, JSON.stringify(value));
      } catch (error) {
        /* private mode: progress simply lives for this visit */
      }
    }
  };

  /* ------------------------------------------------------------------------
     Little helpers: toasts, confetti, local heart pops
     ------------------------------------------------------------------------ */
  const toastStack = $('#toastStack');

  function showToast({ icon, thumb, title, kicker = '收集到新徽章' }) {
    let host = toastStack;
    const openDialog = doc.querySelector('dialog[open]');
    if (openDialog) {
      host = openDialog.querySelector('.toast-stack--local');
      if (!host) {
        host = doc.createElement('div');
        host.className = 'toast-stack toast-stack--local';
        host.setAttribute('aria-live', 'polite');
        openDialog.appendChild(host);
      }
    }
    if (!host) return;

    const toast = doc.createElement('div');
    toast.className = 'toast';
    const medal = thumb
      ? `<img src="${thumb}" alt="">`
      : `<span aria-hidden="true">${icon || '✦'}</span>`;
    toast.innerHTML = `<span class="toast-medal">${medal}</span><span class="toast-copy"><small>${kicker}</small><strong>${title}</strong></span>`;
    host.appendChild(toast);
    while (host.children.length > 3) host.firstElementChild.remove();
    window.requestAnimationFrame(() => toast.classList.add('is-in'));
    window.setTimeout(() => {
      toast.classList.remove('is-in');
      window.setTimeout(() => toast.remove(), 420);
    }, 3200);
  }

  function spawnConfetti({
    count = 26,
    host = doc.body,
    colors = ['#ff7a8e', '#ffc34e', '#ffd7a8', '#fff3df', '#ffb199', '#ffd76e'],
    glyphs = ['♥', '♥', '✦', '♡', '★', '✧']
  } = {}) {
    if (reduceMotion.matches) return;
    const layer = doc.createElement('div');
    layer.className = 'confetti-layer';
    layer.setAttribute('aria-hidden', 'true');
    const small = window.innerWidth < 600;
    const total = small ? Math.round(count * 0.66) : count;
    for (let i = 0; i < total; i += 1) {
      const bit = doc.createElement('span');
      bit.className = 'confetti-bit';
      bit.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      bit.style.left = `${Math.random() * 100}vw`;
      bit.style.color = colors[Math.floor(Math.random() * colors.length)];
      bit.style.setProperty('--size', `${13 + Math.random() * 20}px`);
      bit.style.setProperty('--delay', `${Math.random() * 0.5}s`);
      bit.style.setProperty('--dur', `${2.6 + Math.random() * 1.8}s`);
      bit.style.setProperty('--spin', `${(Math.random() - 0.5) * 480}deg`);
      bit.style.setProperty('--drift', `${(Math.random() - 0.5) * 180}px`);
      layer.appendChild(bit);
    }
    host.appendChild(layer);
    window.setTimeout(() => layer.remove(), 5200);
  }

  function popFromElement(el, glyphs = ['♥', '♡', '✦'], count = 6) {
    if (!el || reduceMotion.matches || typeof el.animate !== 'function') return;
    const rect = el.getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const tones = ['#ff7a8e', '#ffb347', '#ffd76e', '#ff9a8a', '#fff3df', '#ff86a2'];
    const layer = doc.createElement('div');
    layer.className = 'confetti-layer';
    layer.style.zIndex = '640';
    const openDialog = doc.querySelector('dialog[open]');
    for (let i = 0; i < count; i += 1) {
      const bit = doc.createElement('span');
      bit.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      const size = 11 + Math.random() * 12;
      bit.style.cssText = `position:absolute;left:${cx + (Math.random() - 0.5) * Math.min(rect.width, 120) * 0.7}px;top:${cy + (Math.random() - 0.5) * Math.min(rect.height, 100) * 0.6}px;font-size:${size}px;line-height:1;color:${tones[Math.floor(Math.random() * tones.length)]};pointer-events:none;`;
      layer.appendChild(bit);
      if (typeof bit.animate === 'function') {
        const dx = (Math.random() - 0.5) * 130;
        const dy = -(60 + Math.random() * 90);
        const rot = (Math.random() - 0.5) * 90;
        bit.animate(
          [
            { opacity: 0, transform: 'translate(-50%, -50%) scale(.4) rotate(0deg)' },
            { opacity: 1, offset: 0.15, transform: 'translate(-50%, -50%) scale(1) rotate(0deg)' },
            { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.1) rotate(${rot}deg)` }
          ],
          { duration: 760 + Math.random() * 420, delay: Math.random() * 90, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }
        );
      }
    }
    (openDialog || doc.body).appendChild(layer);
    window.setTimeout(() => layer.remove(), 1600);
  }

  /* ------------------------------------------------------------------------
     Dialogs & body scroll lock
     ------------------------------------------------------------------------ */
  const albumDrawer = $('#albumDrawer');
  const albumOverlay = $('#albumOverlay');

  function syncBodyLock() {
    const anyDialog = $$('dialog[open]').length > 0;
    const drawerOpen = !!(albumDrawer && albumDrawer.classList.contains('is-open'));
    const menuOpen = !!($('#mobileMenu') && !$('#mobileMenu').hidden);
    doc.body.classList.toggle('is-locked', anyDialog || drawerOpen || menuOpen);
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
      dialog.classList.add('is-fallback');
    }
    syncBodyLock();
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
      dialog.classList.remove('is-fallback');
      dialog.dispatchEvent(new Event('close'));
      syncBodyLock();
    }
  }

  doc.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const fallback = $('dialog.is-fallback[open]');
    if (fallback) closeDialog(fallback);
    if (albumDrawer && albumDrawer.classList.contains('is-open')) closeAlbum();
  });

  /* ------------------------------------------------------------------------
     Intro gift curtain
     ------------------------------------------------------------------------ */
  const intro = $('#intro');
  const introBtn = $('#introBtn');
  if (intro && root.classList.contains('no-intro')) intro.hidden = true;
  if (introBtn) {
    introBtn.addEventListener('click', () => {
      if (!intro) return;
      try { sessionStorage.setItem('xzb2:intro', '1'); } catch (error) { /* ignore */ }
      root.classList.add('no-intro');
      intro.classList.add('is-leaving');
      spawnConfetti({ count: 26, glyphs: ['♥', '✦', '♡', '🍊', '🎀'] });
      window.setTimeout(() => { intro.hidden = true; }, 760);
    });
  }

  /* ------------------------------------------------------------------------
     Collection badges
     ------------------------------------------------------------------------ */
  const WORLDS = [
    { card: '世界末日', title: '如果明天就是世界末日？', answer: '那就先把最后一块草莓蛋糕一起吃完，再一起逃。', note: '天塌下来，也要先让你吃饱。', caption: '最后一勺，留给满满。' },
    { card: '超级大雨', title: '如果突然下起超级大的雨？', answer: '伞往你那边歪，我淋湿半个肩膀也没关系。', note: '雨再大，伞可以小，我们不可以散。', caption: '我淋点雨，没关系。' },
    { card: '冷到不行', title: '如果冬天冷到不行？', answer: '围巾匀你一半，再把手塞进我的口袋里。', note: '一条围巾，两个人，刚刚好够暖。', caption: '围巾匀你一半。' },
    { card: '隔着很远', title: '如果我们隔着很远很远？', answer: '那就把想你折成纸飞机，红线这头牵到你那头。', note: '距离只能挡住拥抱，挡不住我奔向你。', caption: '红线这头是你，那头是我。' },
    { card: '去了太空', title: '如果我们不小心去了太空？', answer: '那就在月亮上挤一挤，地球很大，我只挨着你。', note: '宇宙很大，我旁边的位置只留给你。', caption: '月亮不大，挤一挤刚好。' },
    { card: '一起变老', title: '如果有一天，我们慢慢变老了？', answer: '围巾补了几个补丁，你笑起来，还是当年那只小猫。', note: '你变成老宝宝，我就变成老小猪，还是我牵你。', caption: '补了补丁，还是这一条。' },
    { card: '一切重来', title: '如果一切重来一次？', answer: '我还是会抱着一束橘子花，站在那棵树下等你。', note: '重来一万次，我还是会一眼认出你。', caption: '重来一万次，还是等你。' }
  ];

  const BADGES = [
    { id: 'piggy', name: '小猪', tag: '角色卡', thumb: './assets/img/thumbs/piggy.webp?v=7', hint: '把「小猪」的卡片翻个面', toast: '小猪 · 角色卡' },
    { id: 'lumei', name: 'Kitty 满满', tag: '角色卡', thumb: './assets/img/thumbs/lumei.webp?v=7', hint: '把「Kitty 宝宝」的卡片翻个面', toast: 'Kitty 满满 · 角色卡' },
    ...WORLDS.map((world, index) => ({
      id: `world-${index}`,
      name: `如果卡 · ${world.card}`,
      tag: '如果卡',
      thumb: `./assets/img/thumbs/world-0${index + 1}.webp?v=7`,
      hint: `去第 ${index + 1} 个「如果」看看`,
      toast: `如果卡 · ${world.card}`
    })),
    { id: 'letter', name: '情书火漆印', tag: '情书', icon: '💌', hint: '拆开小猪写的那封情书', toast: '情书火漆印' },
    { id: 'heart', name: '心动满格', tag: '心动', icon: '❤️', hint: '按一下那颗大红心', toast: '心动满格' },
    { id: 'orange', name: '隐藏款 · 橘子熟啦', lockedName: '??? 隐藏款', tag: '隐藏', icon: '🍊', hint: '小猪头顶的橘子，好像有点特别…（点它试试）', hidden: true, toast: '隐藏款 · 橘子熟啦' }
  ];
  const BONUS_BADGE = { id: 'birthday', name: '12.28 生日限定', tag: '生日限定', icon: '🎂', hint: '在生日惊喜里吹灭蜡烛', toast: '12.28 生日限定章' };
  const badgeById = new Map(BADGES.map((badge) => [badge.id, badge]));
  badgeById.set(BONUS_BADGE.id, BONUS_BADGE);

  let badgeState = store.get('badges', {});
  if (!badgeState || typeof badgeState !== 'object' || Array.isArray(badgeState)) badgeState = {};
  if (badgeState.lulu && !badgeState.piggy) {
    badgeState.piggy = badgeState.lulu;
    delete badgeState.lulu;
    store.set('badges', badgeState);
  }

  const normalCount = () => BADGES.reduce((total, badge) => total + (badgeState[badge.id] ? 1 : 0), 0);
  let hasCelebratedComplete = false;

  function updateHUD() {
    const text = `${normalCount()}/${BADGES.length}`;
    ['#albumCount', '#albumCount2'].forEach((selector) => {
      const el = $(selector);
      if (el) el.textContent = text;
    });
  }

  function renderAlbum(newId) {
    const grid = $('#albumGrid');
    if (!grid) return;
    grid.innerHTML = BADGES.map((badge, index) => {
      const got = !!badgeState[badge.id];
      const name = got ? badge.name : (badge.lockedName || badge.name);
      const medal = got
        ? (badge.thumb ? `<img src="${badge.thumb}" alt="" loading="lazy">` : `<span aria-hidden="true">${badge.icon}</span>`)
        : '<span class="album-q" aria-hidden="true">?</span>';
      const hint = got ? '' : `<span class="album-hint">${badge.hint || ''}</span>`;
      return `<button class="album-cell${got ? ' is-got' : ''}${newId === badge.id ? ' is-new' : ''}" type="button" data-badge="${badge.id}" aria-label="NO.${pad2(index + 1)} ${name}，${got ? '已收集' : '还没收集到'}">
        <span class="album-medal">${medal}</span>
        <span class="album-no">NO.${pad2(index + 1)}</span>
        <strong class="album-name">${name}</strong>
        <span class="album-tag">${badge.tag}</span>
        ${hint}
      </button>`;
    }).join('');

    const bonusHost = $('#albumBonus');
    if (bonusHost) {
      const badge = BONUS_BADGE;
      const got = !!badgeState[badge.id];
      bonusHost.innerHTML = `<button class="album-cell album-cell--bonus${got ? ' is-got' : ''}${newId === badge.id ? ' is-new' : ''}" type="button" data-badge="${badge.id}" aria-label="${badge.name}，${got ? '已收集' : '还没收集到'}">
        <span class="album-medal">${got ? `<span aria-hidden="true">${badge.icon}</span>` : '<span aria-hidden="true">?</span>'}</span>
        <span class="album-cell-body">
          <span class="album-no">BONUS · 12.28</span>
          <strong class="album-name">${badge.name}</strong>
          <span class="album-hint">${got ? '已点亮，生日快乐！' : badge.hint}</span>
        </span>
      </button>`;
    }

    const count = normalCount();
    const fill = $('#albumProgressFill');
    if (fill) fill.style.width = `${(count / BADGES.length) * 100}%`;
    const progressText = $('#albumProgressText');
    if (progressText) {
      progressText.textContent = count === BADGES.length ? '十二枚全部集齐啦！' : `已收集 ${count} / ${BADGES.length} · 还差 ${BADGES.length - count} 枚`;
    }
    const secret = $('#albumSecret');
    if (secret) secret.classList.toggle('is-on', count === BADGES.length);
  }

  function unlockBadge(id, options = {}) {
    const badge = badgeById.get(id);
    if (!badge || badgeState[id]) return false;
    badgeState[id] = Date.now();
    store.set('badges', badgeState);
    if (!options.silent) {
      showToast({
        icon: badge.icon,
        thumb: badge.thumb,
        title: badge.toast || badge.name,
        kicker: id === 'birthday' ? '获得限定徽章' : '收集到新徽章'
      });
      const albumBtn = $('#albumOpen');
      if (albumBtn) {
        albumBtn.classList.remove('is-pulse');
        void albumBtn.offsetWidth;
        albumBtn.classList.add('is-pulse');
      }
      spawnConfetti({ count: 14 });
    }
    if (id.indexOf('world-') === 0) {
      const index = Number(id.split('-')[1]);
      const tab = $(`.world-tab[data-world="${index}"]`);
      if (tab) tab.classList.add('is-collected');
    }
    renderAlbum(id);
    updateHUD();
    updateWorldDots();
    updateWorldStamp();
    updateBirthdaySeal();
    const count = normalCount();
    if (count === BADGES.length && !hasCelebratedComplete) {
      hasCelebratedComplete = true;
      if (!options.silent) {
        window.setTimeout(() => {
          spawnConfetti({ count: 46, glyphs: ['♥', '✦', '★', '🎀', '🍊', '♡', '✉️'] });
          showToast({ icon: '🏆', kicker: '十二枚全部集齐', title: '隐藏告白已解锁，去收集册里看看' });
        }, 420);
      }
    }
    return true;
  }

  renderAlbum();
  updateHUD();

  /* ------------------------------------------------------------------------
     Album drawer
     ------------------------------------------------------------------------ */
  let lastFocusAlbum = null;

  function openAlbum() {
    if (!albumDrawer || !albumOverlay) return;
    lastFocusAlbum = doc.activeElement;
    albumOverlay.hidden = false;
    void albumOverlay.offsetWidth;
    albumOverlay.classList.add('is-open');
    albumDrawer.classList.add('is-open');
    albumDrawer.setAttribute('aria-hidden', 'false');
    syncBodyLock();
    renderAlbum();
    const closeBtn = $('#albumClose');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeAlbum() {
    if (!albumDrawer || !albumOverlay) return;
    if (!albumDrawer.classList.contains('is-open')) return;
    albumOverlay.classList.remove('is-open');
    albumDrawer.classList.remove('is-open');
    albumDrawer.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      if (!albumDrawer.classList.contains('is-open')) albumOverlay.hidden = true;
    }, 380);
    syncBodyLock();
    if (lastFocusAlbum && typeof lastFocusAlbum.focus === 'function') {
      lastFocusAlbum.focus({ preventScroll: true });
    }
  }

  const albumOpenBtn = $('#albumOpen');
  const albumCloseBtn = $('#albumClose');
  if (albumOpenBtn) albumOpenBtn.addEventListener('click', openAlbum);
  if (albumCloseBtn) albumCloseBtn.addEventListener('click', closeAlbum);
  if (albumOverlay) albumOverlay.addEventListener('click', closeAlbum);

  function handleAlbumCellClick(event) {
    const cell = event.target.closest('.album-cell');
    if (!cell) return;
    const badge = badgeById.get(cell.getAttribute('data-badge'));
    if (!badge) return;
    if (!badgeState[badge.id]) {
      if (typeof cell.animate === 'function' && !reduceMotion.matches) {
        cell.animate(
          [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }],
          { duration: 280, easing: 'ease-out' }
        );
      }
      showToast({ icon: '🔒', kicker: '这枚徽章还藏着呢', title: badge.hint || `再找找看：${badge.name}` });
    }
  }
  ['#albumGrid', '#albumBonus'].forEach((selector) => {
    const host = $(selector);
    if (host) host.addEventListener('click', handleAlbumCellClick);
  });

  /* ------------------------------------------------------------------------
     Header: scroll progress, active nav, mobile menu
     ------------------------------------------------------------------------ */
  const header = $('#siteHeader');
  const progressBar = $('#scrollProgress');
  const timeline = $('#timeline');
  const threadFill = $('#threadFill');
  const navLinks = $$('[data-nav]');
  const navSections = ['about', 'worlds', 'diary', 'birthday', 'letter', 'moments', 'bond'];
  let scrollQueued = false;

  function updateTimelineThread() {
    if (!timeline || !threadFill) return;
    const rect = timeline.getBoundingClientRect();
    if (rect.height <= 0) return;
    const passed = clamp(window.innerHeight * 0.62 - rect.top, 0, rect.height);
    threadFill.style.height = `${(passed / rect.height) * 100}%`;
  }

  function updateActiveNav() {
    let current = '';
    navSections.forEach((id) => {
      const el = doc.getElementById(id);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.42 && rect.bottom > window.innerHeight * 0.42) current = id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', (link.getAttribute('href') || '') === `#${current}`);
    });
  }

  function updateOnScroll() {
    scrollQueued = false;
    const y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    const max = Math.max(1, doc.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) progressBar.style.width = `${clamp(y / max, 0, 1) * 100}%`;
    updateTimelineThread();
    updateActiveNav();
  }

  function requestScrollUpdate() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateOnScroll);
  }
  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  updateOnScroll();

  const menuToggle = $('#menuToggle');
  const mobileMenu = $('#mobileMenu');
  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    mobileMenu.hidden = !open;
    syncBodyLock();
  }
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => setMenu(mobileMenu.hidden));
    mobileMenu.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1060 && !mobileMenu.hidden) setMenu(false);
    });
    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mobileMenu.hidden) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */
  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach((el) => revealObserver.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     About: flip cards, character lines, orange easter egg
     ------------------------------------------------------------------------ */
  const CARD_LINES = {
    piggy: [
      '哼哼～今天也最喜欢满满啦。',
      '我头顶的橘子，最甜的那口留给满满。',
      '我是小猪，是满满一个人的小猪。',
      '别皱眉啦，天塌下来我先顶着。',
      '要不要吃草莓蛋糕？我去买。'
    ],
    lumei: [
      '哼，今天也最喜欢你啦。',
      '不许惹我生气哦……哄一下就好。',
      '小猪小猪，快夸你的主人可爱！',
      '主人也是要抱抱的。',
      '抱抱我，就现在。'
    ]
  };
  const bubbleTimers = new WeakMap();
  const lineIndex = { piggy: 0, lumei: 0 };

  function sayBubble(bubble, text, duration = 2800) {
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.add('is-on');
    window.clearTimeout(bubbleTimers.get(bubble));
    bubbleTimers.set(bubble, window.setTimeout(() => bubble.classList.remove('is-on'), duration));
  }

  function sayLine(card) {
    const kind = card.getAttribute('data-card');
    const bubble = $('.char-bubble', card);
    const lines = CARD_LINES[kind] || [];
    if (!bubble || !lines.length) return;
    sayBubble(bubble, lines[lineIndex[kind] % lines.length]);
    lineIndex[kind] += 1;
    popFromElement($('.char-tap', card) || bubble, ['♥', '♡', '✦'], 5);
  }

  $$('.person').forEach((card) => {
    const flip = (force) => {
      const willFlip = typeof force === 'boolean' ? force : !card.classList.contains('is-flipped');
      card.classList.toggle('is-flipped', willFlip);
      $$('.flip-btn', card).forEach((btn) => btn.setAttribute('aria-pressed', String(willFlip)));
      if (willFlip) {
        unlockBadge(card.getAttribute('data-card'));
        popFromElement(card, ['♥', '✦'], 8);
        const bubble = $('.char-bubble', card);
        if (bubble) bubble.classList.remove('is-on');
      }
    };
    $$('.flip-btn', card).forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        flip();
      });
    });
    card.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      flip();
    });
    const tap = $('.char-tap', card);
    if (tap) {
      tap.addEventListener('click', (event) => {
        event.stopPropagation();
        sayLine(card);
      });
    }
  });

  const orangeHit = $('#orangeHit');
  if (orangeHit) {
    let orangeClicks = 0;
    let orangeTimer = null;
    const orangeCard = orangeHit.closest('.person');
    orangeHit.addEventListener('click', (event) => {
      event.stopPropagation();
      orangeHit.classList.remove('is-wiggle');
      void orangeHit.offsetWidth;
      orangeHit.classList.add('is-wiggle');
      orangeClicks += 1;
      window.clearTimeout(orangeTimer);
      orangeTimer = window.setTimeout(() => { orangeClicks = 0; }, 2600);
      popFromElement(orangeHit, ['🍊', '✦', '✧'], 4);
      const bubble = orangeCard ? $('.char-bubble', orangeCard) : null;

      if (!badgeState.orange) {
        if (orangeClicks >= 5) {
          orangeClicks = 0;
          unlockBadge('orange');
          sayBubble(bubble, '橘子熟啦！第一口给满满。', 3400);
          spawnConfetti({ count: 30, glyphs: ['🍊', '✦', '★', '♥'], colors: ['#ff9a3c', '#ffc34e', '#ffd98a', '#fff1d6'] });
        } else if (orangeClicks === 3) {
          sayBubble(bubble, '咦，橘子好像在动……再点点看？');
        }
      } else {
        const quips = [
          '橘子熟了，第一口给满满。',
          '再点下去，小猪要秃啦！',
          '这颗橘子是小猪的宝贝，匀你一半。'
        ];
        sayBubble(bubble, quips[Math.floor(Math.random() * quips.length)]);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Seven what-ifs
     ------------------------------------------------------------------------ */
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
  const worldStamp = $('#worldStamp');
  const worldPrev = $('#worldPrev');
  const worldNext = $('#worldNext');
  const worldAutoButton = $('#worldAuto');
  const worldAutoText = $('#worldAutoText');
  const worldCollectedEl = $('#worldCollected');
  const worldDots = $$('#worldDots i');
  let currentWorld = 0;
  let autoOn = !reduceMotion.matches;
  let autoTimer = null;
  let stageVisible = false;
  let pointerInside = false;
  let focusInside = false;
  let worldUnlockArmed = false;

  function updateWorldDots() {
    worldDots.forEach((dot, index) => dot.classList.toggle('is-got', !!badgeState[`world-${index}`]));
    if (worldCollectedEl) {
      worldCollectedEl.textContent = String(WORLDS.reduce((total, world, index) => total + (badgeState[`world-${index}`] ? 1 : 0), 0));
    }
    worldTabs.forEach((tab, index) => tab.classList.toggle('is-collected', !!badgeState[`world-${index}`]));
  }

  function updateWorldStamp() {
    if (!worldStamp) return;
    const got = !!badgeState[`world-${currentWorld}`];
    worldStamp.classList.toggle('is-on', got);
    worldStamp.textContent = `★ 已点亮 · 如果卡 ${pad2(currentWorld + 1)}`;
  }

  function stopAuto() {
    if (autoTimer) {
      window.clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function startAuto() {
    stopAuto();
    if (!autoOn || !stageVisible || reduceMotion.matches) return;
    autoTimer = window.setInterval(() => {
      if (!pointerInside && !focusInside && !doc.hidden) selectWorld(currentWorld + 1);
    }, 6500);
  }

  function setAuto(on) {
    autoOn = on;
    if (worldAutoButton) worldAutoButton.setAttribute('aria-pressed', String(on));
    if (worldAutoText) worldAutoText.textContent = on ? '自动播放中' : '自动播放已暂停';
    if (on) startAuto();
    else stopAuto();
  }

  function selectWorld(index, { user = false, focusTab = false } = {}) {
    if (!worldSlides.length) return;
    const next = ((index % WORLDS.length) + WORLDS.length) % WORLDS.length;
    const world = WORLDS[next];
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
        if (worldCopy) {
          worldCopy.setAttribute('role', 'tabpanel');
          worldCopy.setAttribute('aria-labelledby', tab.id);
        }
        if (focusTab) tab.focus({ preventScroll: true });
      }
    });

    const number = pad2(next + 1);
    if (worldKicker) worldKicker.textContent = `IF NO. ${number}`;
    if (worldTitle) worldTitle.textContent = world.title;
    if (worldAnswer) worldAnswer.textContent = world.answer;
    if (worldNote) worldNote.textContent = world.note;
    if (worldBadge) worldBadge.textContent = `IF · ${number}`;
    if (worldLabel) worldLabel.textContent = world.card;
    if (worldCaption) worldCaption.textContent = world.caption;
    if (worldCopy) {
      worldCopy.classList.remove('is-swapping');
      void worldCopy.offsetWidth;
      worldCopy.classList.add('is-swapping');
    }

    if (stageVisible && worldUnlockArmed) unlockBadge(`world-${next}`);
    updateWorldDots();
    updateWorldStamp();
    if (user) startAuto();
  }

  if (worldStage && worldTabs.length && worldSlides.length) {
    worldTabs.forEach((tab, i) => {
      tab.addEventListener('click', () => selectWorld(i, { user: true }));
      tab.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          selectWorld(currentWorld + (event.key === 'ArrowRight' ? 1 : -1), { user: true, focusTab: true });
        }
      });
    });
    if (worldPrev) worldPrev.addEventListener('click', () => selectWorld(currentWorld - 1, { user: true }));
    if (worldNext) worldNext.addEventListener('click', () => selectWorld(currentWorld + 1, { user: true }));
    if (worldAutoButton) {
      worldAutoButton.addEventListener('click', () => {
        if (reduceMotion.matches) return;
        setAuto(!autoOn);
      });
    }
    worldStage.addEventListener('pointerenter', () => { pointerInside = true; });
    worldStage.addEventListener('pointerleave', () => { pointerInside = false; });
    worldStage.addEventListener('focusin', () => { focusInside = true; });
    worldStage.addEventListener('focusout', (event) => {
      if (!worldStage.contains(event.relatedTarget)) focusInside = false;
    });

    let touchX = null;
    let touchY = null;
    worldStage.addEventListener('touchstart', (event) => {
      const touch = event.changedTouches[0];
      touchX = touch.clientX;
      touchY = touch.clientY;
    }, { passive: true });
    worldStage.addEventListener('touchend', (event) => {
      if (touchX === null) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - touchX;
      const dy = touch.clientY - touchY;
      touchX = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        selectWorld(currentWorld + (dx < 0 ? 1 : -1), { user: true });
      }
    }, { passive: true });

    selectWorld(0);
    setAuto(!reduceMotion.matches);

    if ('IntersectionObserver' in window) {
      const worldObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            stageVisible = true;
            worldUnlockArmed = true;
            unlockBadge(`world-${currentWorld}`);
            startAuto();
          } else {
            stageVisible = false;
            stopAuto();
          }
        });
      }, { threshold: 0.32 });
      worldObserver.observe(worldStage);
    } else {
      stageVisible = true;
      worldUnlockArmed = true;
      updateWorldDots();
      updateWorldStamp();
    }

    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', (event) => {
        if (event.matches) {
          if (worldAutoButton && worldAutoButton.getAttribute('aria-pressed') === 'true') setAuto(false);
          stopAuto();
          revealItems.forEach((el) => el.classList.add('is-visible'));
        } else if (autoOn) {
          startAuto();
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     Letter dialog
     ------------------------------------------------------------------------ */
  const letterDialog = $('#letterDialog');
  const envelopeBtn = $('#envelopeBtn');
  const openLetterBtn = $('#openLetterBtn');
  const letterClose = $('#letterClose');
  const letterCloseBtn = $('#letterCloseBtn');

  function openLetter() {
    if (!letterDialog) return;
    openDialog(letterDialog);
    spawnConfetti({ count: window.innerWidth < 600 ? 16 : 28, host: letterDialog, glyphs: ['♥', '♥', '✦', '♡', '✉️'] });
    unlockBadge('letter');
  }
  if (letterDialog) {
    [envelopeBtn, openLetterBtn].forEach((button) => {
      if (button) button.addEventListener('click', openLetter);
    });
    [letterClose, letterCloseBtn].forEach((button) => {
      if (button) button.addEventListener('click', () => closeDialog(letterDialog));
    });
    letterDialog.addEventListener('click', (event) => {
      if (event.target === letterDialog) closeDialog(letterDialog);
    });
    letterDialog.addEventListener('close', syncBodyLock);
    letterDialog.addEventListener('cancel', () => window.setTimeout(syncBodyLock, 0));
  }

  /* ------------------------------------------------------------------------
     Heart button
     ------------------------------------------------------------------------ */
  const heartButton = $('#heartButton');
  const heartCountEl = $('#heartCount');
  const heartParticles = $('#heartParticles');
  const heartWhisper = $('#heartWhisper');
  const whispers = [
    '今天的风有点甜，大概是路过有你的地方。',
    '你不用很厉害，你只要做我的满满。',
    '想把「以后」两个字，慢慢写成「今天」。',
    '你一笑，我这边就晴了。',
    '想和你吃很多顿饭，走很多条没有目的地的路。',
    '看见好吃的东西，第一反应是：下次带满满来。',
    '我嘴笨，但喜欢你这件事，我从来没含糊过。',
    '你在我身边的时候，连发呆都很浪漫。',
    '只要回头能看到你，走多远都不算远。',
    '你是小猪的今天、明天，还有以后的每一天。',
    '想把你写进我所有的计划里，从今晚吃什么开始。',
    '被你惦记的感觉，比橘子还甜。',
    '不用每天都很开心，不开心的时候有我就行。',
    '喜欢你不是一时兴起，是深思熟虑后的每一天。',
    '如果想念有形状，大概是一只圆滚滚的小猪。',
    '满满，今天也比昨天更喜欢你一点。',
    '你是小猪的月亮，也是小猪的归处。',
    '想把所有的温柔都攒起来，只留给满满一个人。',
    '世界偶尔很吵，可一靠到你身边，就安静了。'
  ];
  const heartMilestones = {
    521: '521 次心动，多出来的那一次，是今天的。',
    1314: '1314 次心动，一生一世，说到做到。',
    5200: '5200 次心动，喜欢已经满到溢出来啦。'
  };
  let heartCount = 520;
  const storedHearts = parseInt(store.get('hearts', 520), 10);
  if (Number.isFinite(storedHearts) && storedHearts >= 520 && storedHearts < 100000000) heartCount = storedHearts;
  let whisperIndex = 0;

  function renderHeartCount(value, bump = false) {
    if (!heartCountEl) return;
    heartCountEl.textContent = String(value);
    if (bump) {
      heartCountEl.classList.remove('is-bump');
      void heartCountEl.offsetWidth;
      heartCountEl.classList.add('is-bump');
    }
  }

  function showWhisper(text) {
    if (!heartWhisper) return;
    if (reduceMotion.matches) {
      heartWhisper.textContent = `“${text}”`;
      return;
    }
    heartWhisper.classList.add('is-swapping');
    window.setTimeout(() => {
      heartWhisper.textContent = `“${text}”`;
      heartWhisper.classList.remove('is-swapping');
    }, 190);
  }

  function spawnFloatingHearts() {
    if (!heartParticles || reduceMotion.matches) return;
    const tones = ['#fff3df', '#ffe0c2', '#fff7ec', '#ffc9cf', '#ffdc9d'];
    const glyphs = ['♥', '♥', '♡', '✦', '✨'];
    const total = window.innerWidth < 600 ? 10 : 15;
    for (let i = 0; i < total; i += 1) {
      const particle = doc.createElement('span');
      particle.className = 'heart-particle';
      particle.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      particle.style.setProperty('--size', `${14 + Math.random() * 20}px`);
      particle.style.setProperty('--drift', `${(Math.random() - 0.5) * 260}px`);
      particle.style.setProperty('--rise', `${-(150 + Math.random() * 190)}px`);
      particle.style.setProperty('--scale', `${0.75 + Math.random() * 0.7}`);
      particle.style.setProperty('--rot', `${(Math.random() - 0.5) * 80}deg`);
      particle.style.setProperty('--tone', tones[Math.floor(Math.random() * tones.length)]);
      particle.style.setProperty('--delay', `${Math.random() * 0.12}s`);
      particle.style.left = `${(Math.random() - 0.5) * 110}px`;
      particle.style.top = `${(Math.random() - 0.5) * 60}px`;
      heartParticles.appendChild(particle);
      particle.addEventListener('animationend', () => particle.remove(), { once: true });
    }
  }

  if (heartButton && heartCountEl) {
    renderHeartCount(heartCount);
    heartButton.addEventListener('click', () => {
      heartCount += 1;
      store.set('hearts', heartCount);
      renderHeartCount(heartCount, true);
      spawnFloatingHearts();
      heartButton.classList.remove('is-beat');
      void heartButton.offsetWidth;
      heartButton.classList.add('is-beat');
      popFromElement(heartButton, ['♥', '♡', '✦'], 6);
      if (heartMilestones[heartCount]) {
        showWhisper(heartMilestones[heartCount]);
        spawnConfetti({ count: 24, glyphs: ['♥', '♡', '✦'] });
      } else {
        whisperIndex = (whisperIndex + 1) % whispers.length;
        showWhisper(whispers[whisperIndex]);
      }
      unlockBadge('heart');
    });
  }

  /* ------------------------------------------------------------------------
     Music box (Web Audio, synthesized on the spot)
     ------------------------------------------------------------------------ */
  const musicToggle = $('#musicToggle');
  const heroMusic = $('#heroMusic');
  const musicToggleText = $('.music-toggle-text', musicToggle || doc);
  const heroMusicLabel = $('.hero-music-label', heroMusic || doc);

  const MusicBox = (() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return { current: () => null, toggle: async () => null, play: async () => {}, stop() {} };
    }

    const C = { bass: 48, notes: [60, 64, 67, 72] };
    const G = { bass: 43, notes: [55, 59, 62, 67] };
    const G7 = { bass: 43, notes: [55, 59, 62, 65] };
    const Am = { bass: 45, notes: [57, 60, 64, 69] };
    const F = { bass: 41, notes: [53, 57, 60, 65] };

    const SONGS = {
      // 八音盒版《小情歌》（苏打绿演唱，吴青峰词曲）：这是一首简单的小情歌……
      love: {
        bpm: 82,
        beatsPerBar: 4,
        arpPattern: [0, 1, 2, 3, 2, 1, 2, 3],
        chords: [C, G, C, Am, C, G7, Am, C],
        melody: [
          // 这是一首简单的小情歌
          [0.5, 72, 0.25], [0.75, 71, 0.25], [1, 72, 0.5], [1.5, 71, 0.5], [2, 72, 0.5], [2.5, 71, 0.5], [3, 67, 0.5], [3.5, 64, 0.5],
          [4, 67, 1], [5, 71, 1], [6, 69, 2],
          // 唱着人们心肠的曲折
          [8.5, 72, 0.25], [8.75, 71, 0.25], [9, 72, 0.5], [9.5, 71, 0.5], [10, 72, 0.5], [10.5, 71, 0.5], [11, 72, 0.5], [11.5, 76, 3.5],
          // 我想我很快乐
          [15.25, 69, 0.25], [15.5, 72, 0.25], [15.75, 69, 0.25],
          [16, 72, 1.5], [17.5, 76, 0.5], [18, 74, 1],
          // 当有你的温热
          [19.25, 67, 0.25], [19.5, 71, 0.25], [19.75, 67, 0.25],
          [20, 71, 1], [21, 74, 0.75], [21.75, 72, 2.25],
          // 脚边的空气转了
          [24, 76, 0.75], [24.75, 74, 0.25], [25, 74, 0.5], [25.5, 76, 0.5], [26, 74, 0.75], [26.75, 72, 0.25], [27, 72, 0.5], [27.5, 69, 0.5],
          [28, 67, 1], [29, 72, 0.25], [29.25, 71, 0.25], [29.5, 69, 0.25], [29.75, 67, 0.25], [30, 67, 2]
        ],
        melodyVel: 0.068
      },
      birthday: {
        bpm: 92,
        beatsPerBar: 3,
        arpPattern: [0, 1, 2, 1, 2, 1],
        chords: [C, G7, C, G7, C, C, F, C],
        melody: [
          [0, 67, 0.75], [0.75, 67, 0.25], [1, 69, 1], [2, 67, 1], [3, 72, 1], [4, 71, 2],
          [6, 67, 0.75], [6.75, 67, 0.25], [7, 69, 1], [8, 67, 1], [9, 74, 1], [10, 72, 2],
          [12, 67, 0.75], [12.75, 67, 0.25], [13, 79, 1], [14, 76, 1], [15, 72, 1], [16, 71, 1], [17, 69, 1],
          [18, 77, 0.75], [18.75, 77, 0.25], [19, 76, 1], [20, 72, 1], [21, 74, 1], [22, 72, 2]
        ],
        melodyVel: 0.065
      }
    };

    let ctx = null;
    let bus = null;
    let timer = null;
    let nextLoopStart = 0;
    let songId = null;

    const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

    function ensureContext() {
      if (!ctx) ctx = new AudioCtx();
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

    function scheduleLoop(song, start, targetBus) {
      const beat = 60 / song.bpm;
      const barLength = beat * song.beatsPerBar;
      song.chords.forEach((chord, bar) => {
        const t = start + bar * barLength;
        playNote(targetBus, t, chord.bass, beat * (song.beatsPerBar - 0.3), 0.05, 'sine');
        playNote(targetBus, t, chord.bass + 12, beat * (song.beatsPerBar - 0.3), 0.018, 'sine');
        chord.notes.forEach((note) => playNote(targetBus, t, note, beat * (song.beatsPerBar - 0.1), 0.015, 'sine'));
        song.arpPattern.forEach((noteIndex, step) => {
          playNote(
            targetBus,
            t + step * beat * 0.5,
            chord.notes[noteIndex] + 12,
            beat * 0.9,
            0.02,
            'triangle'
          );
        });
      });
      song.melody.forEach(([beatPos, midi, length]) => {
        const t = start + beatPos * beat;
        playNote(targetBus, t, midi, length * beat * 1.15, song.melodyVel, 'triangle');
        playNote(targetBus, t, midi + 12, length * beat * 0.75, 0.011, 'sine');
      });
      return barLength * song.chords.length;
    }

    function fadeOutBus() {
      const oldBus = bus;
      bus = null;
      songId = null;
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
      if (oldBus && ctx) {
        const now = ctx.currentTime;
        try {
          oldBus.output.gain.cancelScheduledValues(now);
          oldBus.output.gain.setTargetAtTime(0.0001, now, 0.09);
        } catch (error) { /* already gone */ }
        window.setTimeout(() => {
          try {
            oldBus.input.disconnect();
            oldBus.delay.disconnect();
            oldBus.dry.disconnect();
            oldBus.wet.disconnect();
            oldBus.feedback.disconnect();
            oldBus.output.disconnect();
          } catch (error) { /* already disconnected */ }
        }, 700);
      }
    }

    function pump() {
      if (!ctx || !bus || !songId) return;
      const song = SONGS[songId];
      const beat = 60 / song.bpm;
      const loopLength = beat * song.beatsPerBar * song.chords.length;
      while (nextLoopStart < ctx.currentTime + 1.9) {
        scheduleLoop(song, nextLoopStart, bus);
        nextLoopStart += loopLength;
      }
    }

    async function play(id) {
      if (!SONGS[id]) return;
      if (songId === id && bus) return;
      if (!ensureContext()) return;
      try {
        await ctx.resume();
      } catch (error) { /* resume may need a gesture; caller provides one */ }
      fadeOutBus();
      const newBus = makeBus();
      bus = newBus;
      songId = id;
      nextLoopStart = ctx.currentTime + 0.16;
      pump();
      timer = window.setInterval(pump, 180);
    }

    async function toggle(id) {
      if (songId === id && bus) {
        fadeOutBus();
        return null;
      }
      await play(id);
      return songId;
    }

    return {
      current: () => songId,
      toggle,
      play,
      stop: fadeOutBus
    };
  })();

  function syncMusicUI(current) {
    const loveOn = current === 'love';
    [musicToggle, heroMusic].forEach((button) => {
      if (!button) return;
      button.setAttribute('aria-pressed', String(loveOn));
      button.setAttribute('aria-label', loveOn ? '暂停《小情歌》' : '播放《小情歌》');
    });
    if (musicToggleText) musicToggleText.textContent = loveOn ? '暂停' : '小情歌';
    if (heroMusicLabel) heroMusicLabel.textContent = loveOn ? '正在播放《小情歌》…' : '听首《小情歌》';
  }

  async function toggleLove() {
    try {
      await MusicBox.toggle('love');
    } catch (error) {
      console.warn('Music box unavailable:', error);
    }
    syncMusicUI(MusicBox.current());
  }
  [musicToggle, heroMusic].forEach((button) => {
    if (button) button.addEventListener('click', toggleLove);
  });

  /* ------------------------------------------------------------------------
     Birthday: countdown, life days, candles, coupons
     ------------------------------------------------------------------------ */
  const BIRTH = { month: 12, day: 28, year: 2001 };
  const forceBirthday = /[?&]birthday=1/.test(window.location.search);
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

  function isBirthdayToday(date = new Date()) {
    if (forceBirthday) return true;
    return date.getMonth() + 1 === BIRTH.month && date.getDate() === BIRTH.day;
  }

  function nextBirthdayStart(now = new Date()) {
    const year = now.getFullYear();
    const thisYear = new Date(year, BIRTH.month - 1, BIRTH.day, 0, 0, 0);
    const endOfBirthday = new Date(year, BIRTH.month - 1, BIRTH.day + 1, 0, 0, 0);
    if (now < endOfBirthday) return thisYear;
    return new Date(year + 1, BIRTH.month - 1, BIRTH.day, 0, 0, 0);
  }

  function setText(selector, text) {
    const el = $(selector);
    if (el) el.textContent = text;
  }

  function updateBirthdaySeal() {
    const on = !!badgeState.birthday;
    const seal = $('#birthdaySeal');
    if (seal) {
      seal.classList.toggle('is-on', on);
      const label = $('#birthdaySealText');
      if (label) label.textContent = on ? '生日限定章 · 已点亮' : '生日限定章 · 待点亮';
    }
    const dialogSeal = $('#bdayBadgeState');
    if (dialogSeal) {
      dialogSeal.classList.toggle('is-on', on);
      const label = dialogSeal.lastElementChild;
      if (label) label.textContent = on ? '生日限定章已点亮 ✓' : '点亮蜡烛，收集生日限定章';
    }
  }

  function updateBirthday() {
    const now = new Date();
    const today = isBirthdayToday(now);
    const age = Math.max(1, now.getFullYear() - BIRTH.year);
    doc.body.classList.toggle('is-bday-today', today);
    $$('[data-bday-age]').forEach((el) => { el.textContent = String(age); });

    const countdown = $('#birthdayCountdown');
    const todayEl = $('#birthdayToday');
    const label = $('#countdownLabel');
    const openBtnText = $('#openBirthdayBtnText');
    const hint = $('#openBirthdayHint');
    const heroText = $('#heroBirthdayText');
    const heroLink = $('#heroBirthdayLink');

    if (today) {
      if (countdown) countdown.hidden = true;
      if (todayEl) todayEl.hidden = false;
      if (label) label.hidden = true;
      if (openBtnText) openBtnText.textContent = '拆开生日惊喜';
      if (hint) hint.textContent = '今天就是满满的生日！点一下，拆开小猪准备的惊喜吧。';
      if (heroText) heroText.innerHTML = '今天就是满满的生日！<strong>🎉</strong>';
      if (heroLink) heroLink.classList.add('is-today');
    } else {
      const target = nextBirthdayStart(now);
      const diff = Math.max(0, target.getTime() - now.getTime());
      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      if (countdown) countdown.hidden = false;
      if (todayEl) todayEl.hidden = true;
      if (label) label.hidden = false;
      if (openBtnText) openBtnText.textContent = '偷偷拆开生日礼物';
      if (hint) hint.textContent = '每年 12.28 都会自动变成生日模式；等不及的话，也可以现在就拆。';
      setText('#cdDays', String(days));
      setText('#cdHours', pad2(hours));
      setText('#cdMinutes', pad2(minutes));
      setText('#cdSeconds', pad2(seconds));

      if (heroText) {
        if (days >= 1) {
          heroText.innerHTML = `距离满满的生日还有 <strong>${days}</strong> 天`;
        } else {
          heroText.innerHTML = '明天就是满满的生日啦！';
        }
      }
      if (heroLink) heroLink.classList.remove('is-today');
    }

    const lifeEl = $('#lifeDays');
    if (lifeEl) {
      const start = new Date(BIRTH.year, BIRTH.month - 1, BIRTH.day);
      const daysIn = Math.floor((startOfDay(now).getTime() - start.getTime()) / 86400000) + 1;
      if (daysIn > 0) lifeEl.textContent = String(daysIn).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
  }

  updateBirthdaySeal();
  updateBirthday();
  window.setInterval(updateBirthday, 1000);

  const birthdayDialog = $('#birthdayDialog');
  const bdayCake = $('#bdayCake');
  const candles = $$('.candle', bdayCake || doc);
  const bdayLetter = $('#bdayLetter');
  const blowBtn = $('#blowBtn');
  const bdayIntro = $('#bdayIntro');
  const openBirthdayBtn = $('#openBirthdayBtn');
  const birthdayClose = $('#birthdayClose');
  const birthdayClose2 = $('#birthdayClose2');
  const bdayReplayMusic = $('#bdayReplayMusic');

  function resetCake() {
    candles.forEach((candle) => candle.classList.remove('is-out'));
    if (bdayCake) bdayCake.classList.remove('is-blown');
    if (bdayLetter) bdayLetter.hidden = true;
    if (blowBtn) blowBtn.hidden = false;
    if (bdayIntro) bdayIntro.textContent = '先闭上眼睛许个愿吧，蜡烛已经替你点好啦。';
  }

  function onCakeBlown() {
    if (bdayCake) bdayCake.classList.add('is-blown');
    if (bdayLetter) bdayLetter.hidden = false;
    if (blowBtn) blowBtn.hidden = true;
    if (bdayIntro) bdayIntro.textContent = '愿望已经替你打包好啦，寄给以后的每一天。';
    unlockBadge('birthday');
    spawnConfetti({
      count: window.innerWidth < 600 ? 26 : 38,
      host: birthdayDialog || doc.body,
      glyphs: ['🎉', '♥', '✦', '🍓', '🎀', '♡']
    });
    popFromElement(bdayCake || doc.body, ['🎉', '♥', '✦', '🍓'], 8);
  }

  function blowCandle(candle) {
    if (!candle || candle.classList.contains('is-out')) return;
    candle.classList.add('is-out');
    popFromElement(candle, ['✦', '♡'], 3);
    if (candles.length && candles.every((item) => item.classList.contains('is-out'))) {
      window.setTimeout(onCakeBlown, 260);
    }
  }

  candles.forEach((candle) => candle.addEventListener('click', () => blowCandle(candle)));
  if (blowBtn) {
    blowBtn.addEventListener('click', () => {
      candles.forEach((candle, index) => {
        window.setTimeout(() => blowCandle(candle), index * 110);
      });
    });
  }

  function openBirthday() {
    if (!birthdayDialog) return;
    resetCake();
    openDialog(birthdayDialog);
    spawnConfetti({ count: window.innerWidth < 600 ? 18 : 30, host: birthdayDialog });
    MusicBox.play('birthday').then(() => syncMusicUI(MusicBox.current())).catch(() => {});
  }

  if (openBirthdayBtn) openBirthdayBtn.addEventListener('click', openBirthday);
  if (birthdayDialog) {
    [birthdayClose, birthdayClose2].forEach((button) => {
      if (button) button.addEventListener('click', () => closeDialog(birthdayDialog));
    });
    birthdayDialog.addEventListener('click', (event) => {
      if (event.target === birthdayDialog) closeDialog(birthdayDialog);
    });
    birthdayDialog.addEventListener('close', () => {
      if (MusicBox.current() === 'birthday') {
        MusicBox.stop();
        syncMusicUI(MusicBox.current());
      }
      syncBodyLock();
    });
    birthdayDialog.addEventListener('cancel', () => window.setTimeout(syncBodyLock, 0));
  }
  if (bdayReplayMusic) {
    bdayReplayMusic.addEventListener('click', () => {
      MusicBox.stop();
      MusicBox.play('birthday').then(() => syncMusicUI(MusicBox.current())).catch(() => {});
    });
  }

  /* Birthday privilege coupons */
  const COUPONS = [
    { icon: '🧸', name: '抱抱兑换券', desc: '凭此券，可随时兑换小猪的一个超长待机抱抱，不限时，不敷衍。' },
    { icon: '🍰', name: '最后一块券', desc: '蛋糕、西瓜、炸鸡的最后一块，永久归满满所有，小猪不许抢。' },
    { icon: '👂', name: '认真听话券', desc: '本券一经出示，小猪立刻放下手机，认认真真听满满说话，至少听完一整首歌的时间。' },
    { icon: '🙇', name: '先低头券', desc: '吵架时出示本券，小猪无条件先认错、先哄、先抱，不许嘴硬。' },
    { icon: '🍜', name: '美食代点券', desc: '不知道吃什么的时候，由小猪负责想，想到满满满意为止。' },
    { icon: '🎬', name: '电影选片券', desc: '看什么由满满定。就算是烂片，小猪也要认真看完并负责吐槽。' },
    { icon: '🫂', name: '专属怀抱券', desc: '累的时候、委屈的时候、想撒娇的时候，随时有效，立即生效。' },
    { icon: '♾️', name: '新一岁限定券', desc: '新的一岁，小猪继续把满满放在心尖上。有效期：每一天。' }
  ];
  const capsuleBtn = $('#capsuleBtn');
  let ownedCoupons = store.get('coupons', []);
  if (!Array.isArray(ownedCoupons)) ownedCoupons = [];
  ownedCoupons = ownedCoupons.filter((value) => Number.isInteger(value) && value >= 0 && value < COUPONS.length);

  function renderCoupons(popIndex = -1) {
    setText('#couponProgress', String(ownedCoupons.length));
    const chips = $('#couponChips');
    if (chips) {
      chips.innerHTML = ownedCoupons
        .map((index) => `<span class="coupon-chip"><span aria-hidden="true">${COUPONS[index].icon}</span>${COUPONS[index].name}</span>`)
        .join('');
    }
    const result = $('#couponResult');
    if (!result) return;
    const showIndex = popIndex >= 0 ? popIndex : ownedCoupons[ownedCoupons.length - 1];
    if (showIndex === undefined) {
      result.classList.remove('is-on');
      result.innerHTML = '';
      return;
    }
    const coupon = COUPONS[showIndex];
    result.innerHTML = `<span class="coupon-stub" aria-hidden="true">${coupon.icon}</span><div class="coupon-info"><strong>${coupon.name}</strong><p>${coupon.desc}</p><small>MANMAN PRIVILEGE · NO.${pad2(showIndex + 1)} / 08</small></div>`;
    result.classList.add('is-on');
    if (popIndex >= 0) {
      result.classList.remove('is-pop');
      void result.offsetWidth;
      result.classList.add('is-pop');
    }
  }

  if (capsuleBtn) {
    capsuleBtn.addEventListener('click', () => {
      const unowned = COUPONS.map((_, index) => index).filter((index) => !ownedCoupons.includes(index));
      const pool = unowned.length ? unowned : COUPONS.map((_, index) => index);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const isNew = !ownedCoupons.includes(pick);
      if (isNew) {
        ownedCoupons.push(pick);
        store.set('coupons', ownedCoupons);
      }
      renderCoupons(pick);
      popFromElement(capsuleBtn, ['🎟️', '✦', '♡'], 6);
      if (unowned.length === 1 && isNew) {
        showToast({ icon: '🎟️', kicker: '八张特权卡全部到手', title: '都是满满的，一张都跑不掉' });
        spawnConfetti({ count: 28, glyphs: ['🎟️', '♥', '✦', '🎀'], colors: ['#ff86a2', '#ffc34e', '#ffd7a8', '#fff3df'] });
      }
    });
  }
  renderCoupons();

  /* ------------------------------------------------------------------------
     Secret dialog (after all 12 badges)
     ------------------------------------------------------------------------ */
  const secretDialog = $('#secretDialog');
  const secretBtn = $('#secretBtn');
  const secretClose = $('#secretClose');
  const secretCloseBtn = $('#secretCloseBtn');
  if (secretBtn && secretDialog) {
    secretBtn.addEventListener('click', () => {
      closeAlbum();
      openDialog(secretDialog);
      spawnConfetti({ count: 36, host: secretDialog, glyphs: ['♥', '✦', '★', '🏆', '♡'] });
    });
  }
  if (secretDialog) {
    [secretClose, secretCloseBtn].forEach((button) => {
      if (button) button.addEventListener('click', () => closeDialog(secretDialog));
    });
    secretDialog.addEventListener('click', (event) => {
      if (event.target === secretDialog) closeDialog(secretDialog);
    });
    secretDialog.addEventListener('close', syncBodyLock);
    secretDialog.addEventListener('cancel', () => window.setTimeout(syncBodyLock, 0));
  }

  /* ------------------------------------------------------------------------
     Moments: kiss button
     ------------------------------------------------------------------------ */
  const kissBtn = $('#kissBtn');
  const kissCountEl = $('#kissCount');
  const kissWhisper = $('#kissWhisper');
  const kissPhoto = $('#kissPhoto');
  const kissLines = [
    '啾～今天的亲亲，已经送到满满脸上啦。',
    '啾一口不够，那就再啾一口。',
    '满满的脸颊，比草莓还甜。',
    '小猪的亲亲，专治各种不开心。',
    '闭眼，再来一下。',
    '亲亲是每天的必修课，小猪从不缺课。',
    'Love you forever，也亲你 forever。',
    '这一下，是替明天的我亲的。'
  ];
  let kissCount = 520;
  const storedKisses = parseInt(store.get('kisses', 520), 10);
  if (Number.isFinite(storedKisses) && storedKisses >= 520 && storedKisses < 100000000) kissCount = storedKisses;
  let kissIndex = 0;

  function playKissSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = playKissSound.ctx || (playKissSound.ctx = new AudioCtx());
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, t);
      osc.frequency.exponentialRampToValueAtTime(1580, t + 0.07);
      osc.frequency.exponentialRampToValueAtTime(540, t + 0.2);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.075, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    } catch (error) {
      /* the sound is just a little bonus */
    }
  }

  function showKissWhisper(text) {
    if (!kissWhisper) return;
    if (reduceMotion.matches) {
      kissWhisper.textContent = `“${text}”`;
      return;
    }
    kissWhisper.classList.add('is-swapping');
    window.setTimeout(() => {
      kissWhisper.textContent = `“${text}”`;
      kissWhisper.classList.remove('is-swapping');
    }, 190);
  }

  if (kissBtn && kissCountEl) {
    kissCountEl.textContent = String(kissCount);
    kissBtn.addEventListener('click', () => {
      kissCount += 1;
      store.set('kisses', kissCount);
      kissCountEl.textContent = String(kissCount);
      kissCountEl.classList.remove('is-bump');
      void kissCountEl.offsetWidth;
      kissCountEl.classList.add('is-bump');
      if (kissPhoto) {
        kissPhoto.classList.remove('is-kissing');
        void kissPhoto.offsetWidth;
        kissPhoto.classList.add('is-kissing');
      }
      popFromElement(kissBtn, ['💋', '💗', '♥', '♡', '✦'], 12);
      spawnConfetti({
        count: 16,
        glyphs: ['💋', '♥', '💗', '♡', '✦'],
        colors: ['#ff86a2', '#ff5a7a', '#ffb3c6', '#ffd76e', '#fff3df']
      });
      playKissSound();
      showKissWhisper(kissLines[kissIndex % kissLines.length]);
      kissIndex += 1;
    });
  }

  /* ------------------------------------------------------------------------
     Bond: tie the red thread tighter
     ------------------------------------------------------------------------ */
  const bondSection = $('#bond');
  const bondBtn = $('#bondBtn');
  const bondBtnText = $('#bondBtnText');
  const bondStatusText = $('#bondStatusText');
  const bondWhisper = $('#bondWhisper');
  const bondCert = $('#bondCert');
  const bondLines = [
    '羁绊就是——哪怕世界再大，我的线头永远在你手里。',
    '红线已经系紧啦：这一头是小猪，那一头永远是满满。',
    '不管隔多远、过多久，小猪都会顺着红线找到你。',
    '我们的羁绊，没有期限，也没有终点。',
    '牵着的手不松开，系紧的线不解开——我们永远在一起。'
  ];
  let bondBound = store.get('bond', 0) === 1;
  let bondIndex = 0;

  function renderBond() {
    if (!bondSection) return;
    bondSection.classList.toggle('is-bound', bondBound);
    if (bondBtnText) bondBtnText.textContent = bondBound ? '再系紧一次' : '把我们的红线系紧';
    if (bondStatusText) bondStatusText.textContent = bondBound ? '羁绊值：∞ · 已系紧 · 期限：永远' : '羁绊值：∞ · 我们永远在一起';
  }

  if (bondSection) {
    renderBond();
    if (bondBtn) {
      bondBtn.addEventListener('click', () => {
        const first = !bondBound;
        bondBound = true;
        store.set('bond', 1);
        renderBond();
        bondBtn.classList.remove('is-beat');
        void bondBtn.offsetWidth;
        bondBtn.classList.add('is-beat');
        popFromElement(bondBtn, ['♥', '♡', '∞', '✦'], 10);
        if (bondCert) popFromElement(bondCert, ['♥', '✦', '♡'], 6);
        spawnConfetti({
          count: 28,
          glyphs: ['♥', '✦', '∞', '♡', '💗'],
          colors: ['#ff7a8e', '#ffd76e', '#ffb3c6', '#fff3df', '#ff9a6b']
        });
        let text;
        if (first) {
          text = bondLines[0];
          bondIndex = 1;
        } else {
          text = bondLines[bondIndex % bondLines.length];
          bondIndex += 1;
        }
        if (bondWhisper) bondWhisper.textContent = `“${text}”`;
      });
    }
  }

  /* ------------------------------------------------------------------------
     Original song: 网易云音乐 official outchain player (2006 original)
     ------------------------------------------------------------------------ */
  const originalSongDialog = $('#originalSongDialog');
  const originalSongBtn = $('#originalSongBtn');
  const origClose = $('#origClose');
  const origCloseBtn = $('#origCloseBtn');
  const origPlayer = $('#origPlayer');

  const origPlayerWrap = $('#origPlayerWrap');

  function fitOrigPlayer() {
    if (!origPlayer || !origPlayerWrap) return;
    const avail = origPlayerWrap.clientWidth - 20;
    if (avail <= 0) return;
    const base = 420;
    const scale = Math.min(1, avail / base);
    if (scale < 1) {
      origPlayer.style.transformOrigin = 'top left';
      origPlayer.style.transform = `scale(${scale})`;
      origPlayerWrap.style.height = `${Math.ceil(92 * scale) + 20}px`;
    } else {
      origPlayer.style.transform = '';
      origPlayerWrap.style.height = '';
    }
  }

  function openOriginalSong() {
    if (!originalSongDialog) return;
    if (origPlayer) {
      const src = origPlayer.getAttribute('data-src');
      if (src) origPlayer.setAttribute('src', src);
    }
    openDialog(originalSongDialog);
    window.requestAnimationFrame(fitOrigPlayer);
    window.setTimeout(fitOrigPlayer, 120);
  }

  function closeOriginalSong() {
    if (originalSongDialog) closeDialog(originalSongDialog);
  }

  if (originalSongBtn) originalSongBtn.addEventListener('click', openOriginalSong);
  if (originalSongDialog) {
    [origClose, origCloseBtn].forEach((button) => {
      if (button) button.addEventListener('click', closeOriginalSong);
    });
    originalSongDialog.addEventListener('click', (event) => {
      if (event.target === originalSongDialog) closeOriginalSong();
    });
    originalSongDialog.addEventListener('close', () => {
      if (origPlayer) origPlayer.setAttribute('src', 'about:blank');
      if (origPlayerWrap) origPlayerWrap.style.height = '';
      syncBodyLock();
    });
    originalSongDialog.addEventListener('cancel', () => window.setTimeout(syncBodyLock, 0));
  }
  window.addEventListener('resize', () => {
    if (originalSongDialog && originalSongDialog.open) fitOrigPlayer();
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
     Mark ready
     ------------------------------------------------------------------------ */
  root.classList.add('is-ready');
})();
