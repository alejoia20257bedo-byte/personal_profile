// Minimalist Top Navbar: Mobile Menu Toggle & Auto-Close
(() => {
  const navbar = document.querySelector('.site-navbar');
  const toggleBtn = document.getElementById('siteNavToggle');
  const navLinks = document.getElementById('siteNavLinks');
  if (!navbar || !toggleBtn || !navLinks) return;

  const mobileQuery = window.matchMedia('(max-width: 768px)');

  function setMenuOpen(open) {
    navLinks.classList.toggle('is-open', open);
    toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  toggleBtn.addEventListener('click', () => {
    const isOpen = navLinks.classList.contains('is-open');
    setMenuOpen(!isOpen);
  });

  navbar.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (navLinks.classList.contains('is-open')) {
        setMenuOpen(false);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
      setMenuOpen(false);
      toggleBtn.focus();
    }
  });

  document.addEventListener('pointerdown', (e) => {
    if (navLinks.classList.contains('is-open') && !navbar.contains(e.target)) {
      setMenuOpen(false);
    }
  });

  mobileQuery.addEventListener('change', (e) => {
    if (!e.matches) {
      setMenuOpen(false);
    }
  });
})();

// Selected Projects: Scroll-Driven 3D Cards Cascade
(() => {
  const wrapper = document.getElementById('projects');
  if (!wrapper) return;

  const cards = Array.from(wrapper.querySelectorAll('.cascade-card'));
  if (!cards.length) return;

  const activeNumEl = document.getElementById('cascadeActiveNum');
  const totalNumEl = document.getElementById('cascadeTotalNum');
  const trackHitEl = document.getElementById('cascadeTrackHit');
  const trackEl = document.getElementById('cascadeTrack');
  const trackFillEl = document.getElementById('cascadeTrackFill');
  const trackDotEl = document.getElementById('cascadeTrackDot');
  const railLabelEl = document.getElementById('cascadeRailLabel');

  const totalCountStr = String(cards.length).padStart(2, '0');
  if (totalNumEl) totalNumEl.textContent = `/ ${totalCountStr}`;
  if (trackHitEl) trackHitEl.setAttribute('aria-valuemax', String(cards.length));

  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
  const cardTitles = cards.map(
    (card) => card.querySelector('.cascade-card-title')?.textContent?.trim() || ''
  );

  const stackedQuery = window.matchMedia('(max-width: 768px), (prefers-reduced-motion: reduce)');
  const mobileMotionQuery = window.matchMedia(
    '(max-width: 768px) and (prefers-reduced-motion: no-preference)'
  );
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let isNearViewport = true;
  let rafId = 0;
  let lastProgress = -1;
  let lastActiveIndex = -1;
  let currentActiveFloat = 0;
  let revealObserver = null;
  const cardWasHidden = new Array(cards.length).fill(false);

  function clearInlineCardTransforms() {
    cards.forEach((card, i) => {
      card.style.transform = '';
      card.style.opacity = '';
      card.style.zIndex = '';
      card.style.pointerEvents = '';
      card.style.visibility = '';
      card.style.willChange = '';
      cardWasHidden[i] = false;
    });
  }

  function teardownMobileReveal() {
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }
    cards.forEach((card) => {
      card.classList.remove('reveal-pending', 'reveal-ready', 'is-revealed');
    });
  }

  function setupMobileReveal() {
    teardownMobileReveal();
    if (!mobileMotionQuery.matches || typeof IntersectionObserver === 'undefined') return;

    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        card.classList.add('is-revealed');
      } else {
        card.classList.add('reveal-pending');
      }
    });

    requestAnimationFrame(() => {
      cards.forEach((card) => card.classList.add('reveal-ready'));
    });

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('reveal-pending');
            entry.target.classList.add('is-revealed');
            revealObserver?.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    cards.forEach((card) => {
      if (card.classList.contains('reveal-pending')) {
        revealObserver.observe(card);
      }
    });
  }

  function updateCascade(force = false) {
    if (stackedQuery.matches) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    const scrollable = Math.max(1, wrapperRect.height - window.innerHeight);
    const rawProgress = clamp(-wrapperRect.top / scrollable, 0, 1);

    if (!force && Math.abs(rawProgress - lastProgress) < 0.0001) return;
    lastProgress = rawProgress;

    const activeFloat = rawProgress * (cards.length - 1);
    currentActiveFloat = activeFloat;

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const offset = i - activeFloat;

      let translateY = 0;
      let translateZ = 0;
      let rotateX = 0;
      let scale = 1;
      let opacity = 1;
      let zIndex = 20;
      let pointerEvents = 'auto';

      if (Math.abs(offset) < 0.0005) {
        // Active Crest (offset === 0)
        translateY = 0;
        translateZ = 0;
        rotateX = 0;
        scale = 1;
        opacity = 1;
        zIndex = 20;
        pointerEvents = 'auto';
      } else if (offset > 0) {
        // Upcoming Stack Behind/Above (offset > 0)
        const depth = Math.min(offset, 4);
        translateY = -depth * 32;
        translateZ = -depth * 55;
        rotateX = Math.min(offset * 14, 48);
        scale = Math.max(0.82, 1 - offset * 0.045);
        opacity = offset > 3.5 ? Math.max(0, 1 - (offset - 3.5) * 2) : 1;
        zIndex = Math.max(1, 20 - Math.round(offset));
        pointerEvents = opacity > 0.05 ? 'auto' : 'none';
      } else {
        // Passed Cards Cascading Down into the Pit (offset < 0)
        const out = Math.min(Math.abs(offset), 1.5);
        translateY = out * 480;
        translateZ = out * 35;
        rotateX = -out * 26;
        scale = 1 + out * 0.03;
        opacity = Math.max(0, 1 - Math.max(0, out - 0.35) * 1.5);
        zIndex = 20 + Math.round(Math.abs(offset));
        pointerEvents = out > 0.4 ? 'none' : 'auto';
      }

      const isHidden = opacity <= 0.001;
      if (isHidden && cardWasHidden[i] && !force) {
        continue;
      }
      cardWasHidden[i] = isHidden;

      card.style.willChange = isHidden ? 'auto' : 'transform, opacity';
      card.style.transform = isHidden
        ? 'none'
        : `translate3d(0, ${translateY.toFixed(2)}px, ${translateZ.toFixed(2)}px) rotateX(${rotateX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      card.style.opacity = isHidden ? '0' : opacity.toFixed(3);
      card.style.zIndex = String(zIndex);
      card.style.pointerEvents = isHidden ? 'none' : pointerEvents;
      card.style.visibility = isHidden ? 'hidden' : 'visible';
    }

    // Scrubber dot & progress line (240px track)
    const trackHeight = trackEl ? trackEl.clientHeight || 240 : 240;
    if (trackDotEl) {
      trackDotEl.style.setProperty('--dot-y', `${(rawProgress * trackHeight).toFixed(2)}px`);
    }
    if (trackFillEl) {
      trackFillEl.style.height = `${(rawProgress * 100).toFixed(2)}%`;
    }

    const activeIndex = clamp(Math.round(activeFloat), 0, cards.length - 1);
    if (activeIndex !== lastActiveIndex) {
      lastActiveIndex = activeIndex;
      const numStr = String(activeIndex + 1).padStart(2, '0');
      const totalStr = String(cards.length).padStart(2, '0');
      if (activeNumEl) activeNumEl.textContent = numStr;
      if (railLabelEl) {
        railLabelEl.textContent = cards[activeIndex].dataset.shortLabel || '';
      }
      if (trackHitEl) {
        trackHitEl.setAttribute('aria-valuenow', String(activeIndex + 1));
        trackHitEl.setAttribute(
          'aria-valuetext',
          `${numStr} of ${totalStr}: ${cardTitles[activeIndex]}`
        );
      }
    }
  }

  function scheduleCascadeUpdate(force = false) {
    if (stackedQuery.matches || !isNearViewport) return;
    if (force) {
      updateCascade(true);
      return;
    }
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (!stackedQuery.matches && isNearViewport) {
        updateCascade(false);
      }
    });
  }

  window.addEventListener('scroll', () => scheduleCascadeUpdate(false), { passive: true });

  function scrollToCardIndex(targetIndex, smooth = true) {
    if (stackedQuery.matches) return;
    const clampedIndex = clamp(targetIndex, 0, cards.length - 1);
    const targetProgress = clampedIndex / Math.max(1, cards.length - 1);
    const rect = wrapper.getBoundingClientRect();
    const wrapperTop = window.scrollY + rect.top;
    const scrollable = Math.max(0, rect.height - window.innerHeight);
    const targetY = wrapperTop + targetProgress * scrollable;

    window.scrollTo({
      top: targetY,
      behavior: smooth && !reducedMotionQuery.matches ? 'smooth' : 'auto'
    });
  }

  // Clicking fanned background cards scrolls smoothly to that card's crest position
  cards.forEach((card, index) => {
    card.addEventListener('click', (e) => {
      if (stackedQuery.matches) return;
      const offset = index - currentActiveFloat;
      if (offset > 0.4) {
        e.preventDefault();
        scrollToCardIndex(index, true);
      }
    });

    card.addEventListener('focus', () => {
      if (stackedQuery.matches) return;
      if (Math.abs(index - currentActiveFloat) > 0.45) {
        scrollToCardIndex(index, true);
      }
    });
  });

  // Clicking or dragging along the 240px vertical scrubber track
  if (trackHitEl && trackEl) {
    let dragging = false;

    const scrubFromClientY = (clientY, smooth) => {
      const rect = trackEl.getBoundingClientRect();
      const ratio = clamp((clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      if (smooth) {
        const nearestIndex = Math.round(ratio * (cards.length - 1));
        scrollToCardIndex(nearestIndex, true);
      } else {
        const wRect = wrapper.getBoundingClientRect();
        const wrapperTop = window.scrollY + wRect.top;
        const scrollable = Math.max(0, wRect.height - window.innerHeight);
        window.scrollTo({ top: wrapperTop + ratio * scrollable, behavior: 'auto' });
      }
    };

    trackHitEl.addEventListener('pointerdown', (e) => {
      if (stackedQuery.matches) return;
      dragging = true;
      trackHitEl.setPointerCapture?.(e.pointerId);
      scrubFromClientY(e.clientY, true);
    });

    trackHitEl.addEventListener('pointermove', (e) => {
      if (!dragging || stackedQuery.matches) return;
      scrubFromClientY(e.clientY, false);
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      if (trackHitEl.hasPointerCapture?.(e.pointerId)) {
        trackHitEl.releasePointerCapture(e.pointerId);
      }
    };
    trackHitEl.addEventListener('pointerup', endDrag);
    trackHitEl.addEventListener('pointercancel', endDrag);

    trackHitEl.addEventListener('keydown', (e) => {
      if (stackedQuery.matches) return;
      const current = clamp(Math.round(currentActiveFloat), 0, cards.length - 1);
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        scrollToCardIndex(current + 1, true);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollToCardIndex(current - 1, true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToCardIndex(0, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToCardIndex(cards.length - 1, true);
      }
    });
  }

  // Viewport proximity observer for `#projects`
  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver(
      (entries) => {
        isNearViewport = entries[0].isIntersecting;
        if (isNearViewport) {
          scheduleCascadeUpdate(true);
        }
      },
      { rootMargin: '200px 0px 200px 0px', threshold: 0 }
    ).observe(wrapper);
  }

  function applyLayoutMode() {
    lastProgress = -1;
    lastActiveIndex = -1;
    if (stackedQuery.matches) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      clearInlineCardTransforms();
      setupMobileReveal();
    } else {
      teardownMobileReveal();
      updateCascade(true);
    }
  }

  stackedQuery.addEventListener('change', applyLayoutMode);
  mobileMotionQuery.addEventListener('change', applyLayoutMode);
  window.addEventListener(
    'resize',
    () => {
      if (!stackedQuery.matches) scheduleCascadeUpdate(true);
    },
    { passive: true }
  );

  applyLayoutMode();
})();

// Tools & Competence: Interactive Panoramic 3D Concave Curve Reel
(() => {
  const section = document.getElementById('skills');
  const stage = document.getElementById('curveReelStage');
  if (!section || !stage) return;

  const cards = Array.from(stage.querySelectorAll('.reel-card'));
  if (!cards.length) return;

  const cursorBadge = document.getElementById('reelCursorBadge');
  const detailWrap = document.getElementById('reelDetailWrap');
  const detailTag = document.getElementById('reelDetailTag');
  const detailTitle = document.getElementById('reelDetailTitle');
  const detailDesc = document.getElementById('reelDetailDesc');
  const detailMethods = document.getElementById('reelDetailMethods');
  const detailProjects = document.getElementById('reelDetailProjects');
  const detailClose = document.getElementById('reelDetailClose');
  const pillarButtons = Array.from(section.querySelectorAll('.reel-pillar'));

  const TOOLS_DATA = [
    {
      title: 'Python',
      tag: 'DATA & ML',
      pillarCard: 0,
      description:
        'Primary engineering language for reproducible ETL pipelines, feature engineering, algorithmic benchmarking, and end-to-end machine learning workflows.',
      methods: ['Python 3.11+', 'ETL Pipelines', 'OOP & Typing', 'Algorithmic Complexity'],
      projects: [
        'E-Commerce Customer Segmentation',
        'Telecom Customer Churn Predictor',
        'Algoritmia Exercises'
      ]
    },
    {
      title: 'pandas & NumPy',
      tag: 'DATA',
      pillarCard: 0,
      description:
        'Vectorized tabular wrangling for cleaning multi-year transaction logs, resolving missingness, and aggregating behavioral cohort metrics.',
      methods: ['DataFrames', 'Vectorized Arrays', 'GroupBy & Pivot', 'Cohort Wrangling'],
      projects: [
        'E-Commerce Customer Segmentation',
        'Stack Overflow Survey Trends',
        'Cafe Origen Analitica'
      ]
    },
    {
      title: 'SQL & SQLite',
      tag: 'DATA',
      pillarCard: 0,
      description:
        'Relational schema modeling and analytical SQL queries leveraging multi-table joins, CTEs, and aggregations to extract business KPIs.',
      methods: ['SQLite', 'Joins & CTEs', 'KPI Aggregations', 'Schema Design'],
      projects: [
        'Exploratory Data Analysis Dashboard',
        'Cafe Origen Analitica',
        'Personal Finance Smart Categorizer'
      ]
    },
    {
      title: 'Scikit-Learn',
      tag: 'AI / ML',
      pillarCard: 3,
      description:
        'Supervised classification and regression pipelines combining preprocessing transformers, cross-validation, imbalance mitigation, and model explainability.',
      methods: ['Pipeline & Scaling', 'Random Forest / GBM', 'Cross-Validation', 'ROC-AUC & Recall'],
      projects: [
        'Telecom Customer Churn Predictor',
        'Car Price Predictor',
        'TMDB Movie Recommender Engine'
      ]
    },
    {
      title: 'EDA & Seaborn',
      tag: 'ANALYTICS',
      pillarCard: 0,
      description:
        'Statistical distribution profiling, outlier diagnostics, and clear visual narratives that guide feature selection and stakeholder decisions.',
      methods: ['Seaborn', 'Matplotlib', 'Distribution Profiling', 'Correlation Diagnostics'],
      projects: [
        'Stack Overflow Survey Trends',
        'Exploratory Data Analysis Dashboard',
        'Car Price Predictor'
      ]
    },
    {
      title: 'RFM & NLP',
      tag: 'AI / ML',
      pillarCard: 3,
      description:
        'Applied customer segmentation via Recency-Frequency-Monetary scoring paired with TF-IDF and cosine-similarity NLP text classification.',
      methods: ['RFM Quartile Modeling', 'TF-IDF Vectorization', 'Cosine Similarity', 'Text Pipelines'],
      projects: [
        'E-Commerce Customer Segmentation',
        'Personal Finance Smart Categorizer',
        'TMDB Movie Recommender Engine',
        'Training Athletic Club ChatBot'
      ]
    },
    {
      title: 'JavaScript ES6+',
      tag: 'FRONTEND',
      pillarCard: 6,
      description:
        'Zero-dependency client architecture driving 60fps 3D interaction loops, asynchronous state management, and responsive application logic.',
      methods: ['ES6+ Modules', 'requestAnimationFrame', 'IntersectionObserver', 'DOM State'],
      projects: ['Personal Profile Website', 'Rueda Libre', 'Libro Abierto', 'Patitas Motor']
    },
    {
      title: 'HTML5 & CSS3',
      tag: 'FRONTEND',
      pillarCard: 6,
      description:
        'Semantic, accessible markup paired with modern CSS Grid, sticky editorial splits, and GPU-composited 3D perspective stages.',
      methods: ['CSS Grid & Flexbox', '3D Perspective', 'WCAG Accessibility', 'Fluid Responsive UI'],
      projects: ['Personal Profile Website', 'Proyecto Modular', 'Rueda Libre', 'Patitas Motor']
    },
    {
      title: 'WebGL2 & GLSL',
      tag: 'INTERACTIVE',
      pillarCard: 6,
      description:
        'Custom fragment shaders, procedural FBM noise fields, and pointer-driven GPU uniform loops engineered for high-FPS canvas rendering.',
      methods: ['WebGL2 Context', 'GLSL ES 3.00', 'Procedural Shaders', 'Uniform Interpolation'],
      projects: ['Personal Profile Website', 'Generative IA']
    },
    {
      title: 'Git & AI Workflows',
      tag: 'WORKFLOW',
      pillarCard: 9,
      description:
        'Parallel branch isolation with Git worktrees, reproducible Conda environments, and structured prompt engineering for rapid prototyping.',
      methods: ['Git Worktrees', 'Conda Environments', 'Prompt Engineering', 'AI Prototyping'],
      projects: ['Generative IA', 'Training Athletic Club ChatBot', 'Personal Profile Website']
    }
  ];

  const mobileQuery = window.matchMedia('(max-width: 768px)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

  const BASE_SPEED = 0.036; // px per ms (~36px/s)
  let cardStep = mobileQuery.matches ? 204 : 248;
  let totalWidth = cards.length * cardStep;
  let halfTrack = totalWidth * 0.5;
  let stageWidth = Math.max(320, stage.clientWidth || window.innerWidth);

  let scrollX = 0;
  let targetScrollX = null;
  let speedMult = reducedMotionQuery.matches ? 0 : 1;

  let hoveredIndex = -1;
  let selectedIndex = -1;
  let lastTriggerEl = null;
  const hoverProgress = new Float32Array(cards.length);

  // Floating "View" cursor state
  let cursorVisible = false;
  let cursorX = -100;
  let cursorY = -100;
  let cursorTargetX = -100;
  let cursorTargetY = -100;
  let cursorScale = 0.7;

  // Drag state
  let pointerDown = false;
  let isDragging = false;
  let activePointerId = -1;
  let dragStartX = 0;
  let dragStartScrollX = 0;
  let suppressNextClick = false;

  let isNearViewport = true;
  let rafId = 0;
  let prevTime = performance.now();

  function syncStageMetrics() {
    const nextStep = mobileQuery.matches ? 204 : 248;
    if (nextStep !== cardStep) {
      const ratio = nextStep / cardStep;
      scrollX *= ratio;
      if (targetScrollX !== null) targetScrollX *= ratio;
      cardStep = nextStep;
      totalWidth = cards.length * cardStep;
      halfTrack = totalWidth * 0.5;
    }
    stageWidth = Math.max(320, stage.clientWidth || window.innerWidth);
  }

  function shortestCardOffset(index) {
    const raw = index * cardStep - scrollX;
    return ((((raw + halfTrack) % totalWidth) + totalWidth) % totalWidth) - halfTrack;
  }

  function centerOnCard(index, instant = false) {
    const delta = shortestCardOffset(index);
    if (instant || reducedMotionQuery.matches) {
      scrollX = (((scrollX + delta) % totalWidth) + totalWidth) % totalWidth;
      targetScrollX = null;
      renderReel(16);
    } else {
      targetScrollX = scrollX + delta;
      ensureLoop();
    }
  }

  function updateSelectionClasses() {
    cards.forEach((card, i) => {
      card.classList.toggle('is-selected', i === selectedIndex);
      card.setAttribute('aria-expanded', i === selectedIndex ? 'true' : 'false');
    });
    const activePillarCard =
      selectedIndex >= 0 ? TOOLS_DATA[selectedIndex]?.pillarCard : -1;
    pillarButtons.forEach((btn) => {
      const pIdx = Number(btn.dataset.pillarCard);
      btn.classList.toggle('is-active', selectedIndex >= 0 && pIdx === activePillarCard);
    });
  }

  function populateDetail(index) {
    const data = TOOLS_DATA[index];
    if (!data || !detailWrap) return;

    if (detailTag) detailTag.textContent = data.tag;
    if (detailTitle) detailTitle.textContent = data.title;
    if (detailDesc) detailDesc.textContent = data.description;

    if (detailMethods) {
      detailMethods.textContent = '';
      data.methods.forEach((m) => {
        const li = document.createElement('li');
        li.textContent = m;
        detailMethods.appendChild(li);
      });
    }

    if (detailProjects) {
      detailProjects.textContent = '';
      data.projects.forEach((proj) => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = '#projects';
        link.textContent = `${proj} \u2197`;
        li.appendChild(link);
        detailProjects.appendChild(li);
      });
    }

    detailWrap.hidden = false;
  }

  function inspectTool(index, triggerEl = null) {
    if (index < 0 || index >= TOOLS_DATA.length) return;
    lastTriggerEl = triggerEl;
    selectedIndex = index;
    updateSelectionClasses();
    populateDetail(index);
    centerOnCard(index, false);
    ensureLoop();
  }

  function closeDetail(restoreFocus = false) {
    if (!detailWrap || detailWrap.hidden) return;
    detailWrap.hidden = true;
    selectedIndex = -1;
    targetScrollX = null;
    updateSelectionClasses();
    ensureLoop();
    if (restoreFocus && lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  function renderReel(dt) {
    const isMob = mobileQuery.matches;
    const maxRot = isMob ? 16 : 26;
    const curveZ = isMob ? 52 : 95;
    const curveScale = isMob ? 0.08 : 0.13;
    const hoverZ = isMob ? 24 : 48;
    const hoverScale = isMob ? 0.03 : 0.05;

    const lerpAlpha = 1 - Math.exp(-0.014 * dt);

    let desiredSpeedMult = 1;
    if (
      reducedMotionQuery.matches ||
      isDragging ||
      targetScrollX !== null ||
      selectedIndex !== -1
    ) {
      desiredSpeedMult = 0;
    } else if (hoveredIndex !== -1) {
      desiredSpeedMult = 0.15;
    }

    speedMult += (desiredSpeedMult - speedMult) * lerpAlpha;
    if (Math.abs(desiredSpeedMult - speedMult) < 0.001) {
      speedMult = desiredSpeedMult;
    }

    if (targetScrollX !== null && !isDragging) {
      const diff = targetScrollX - scrollX;
      if (Math.abs(diff) < 0.35) {
        scrollX = ((targetScrollX % totalWidth) + totalWidth) % totalWidth;
        targetScrollX = null;
      } else {
        scrollX += diff * (1 - Math.exp(-0.011 * dt));
      }
    } else if (!isDragging && speedMult > 0) {
      scrollX = (((scrollX + BASE_SPEED * speedMult * dt) % totalWidth) + totalWidth) % totalWidth;
    }

    const normDenom = Math.max(180, stageWidth * 0.52);
    let anyHoverAnimating = false;

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const targetHp = i === hoveredIndex || i === selectedIndex ? 1 : 0;
      const prevHp = hoverProgress[i];
      const nextHp =
        Math.abs(targetHp - prevHp) < 0.002
          ? targetHp
          : prevHp + (targetHp - prevHp) * lerpAlpha;
      hoverProgress[i] = nextHp;
      if (nextHp !== targetHp) anyHoverAnimating = true;

      const rawDx = i * cardStep - scrollX;
      const dx = ((((rawDx + halfTrack) % totalWidth) + totalWidth) % totalWidth) - halfTrack;
      const normX = clamp(dx / normDenom, -1.25, 1.25);
      const curve = Math.pow(Math.abs(normX), 1.65);

      const ry = isMob ? clamp(-normX * maxRot, -16, 16) : -normX * maxRot;
      const tz = curve * curveZ + nextHp * hoverZ;
      const sc = 1 + curve * curveScale + nextHp * hoverScale;

      card.style.transform = `translate3d(${dx.toFixed(2)}px, 0px, ${tz.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      card.style.zIndex = String(
        Math.round(10 + tz + (i === selectedIndex ? 60 : 0) + (i === hoveredIndex ? 40 : 0))
      );
    }

    let cursorAnimating = false;
    if (cursorBadge && finePointerQuery.matches && !isMob) {
      const cAlpha = 1 - Math.exp(-0.022 * dt);
      cursorX += (cursorTargetX - cursorX) * cAlpha;
      cursorY += (cursorTargetY - cursorY) * cAlpha;
      const targetScale = cursorVisible ? 1 : 0.7;
      cursorScale += (targetScale - cursorScale) * cAlpha;
      if (
        Math.abs(cursorTargetX - cursorX) > 0.2 ||
        Math.abs(cursorTargetY - cursorY) > 0.2 ||
        Math.abs(targetScale - cursorScale) > 0.005
      ) {
        cursorAnimating = true;
      }
      cursorBadge.style.transform = `translate3d(${(cursorX - 28).toFixed(1)}px, ${(cursorY - 28).toFixed(1)}px, 0) scale(${cursorScale.toFixed(3)})`;
    }

    return (
      speedMult > 0 ||
      targetScrollX !== null ||
      anyHoverAnimating ||
      cursorAnimating ||
      isDragging
    );
  }

  function tick(now) {
    if (!isNearViewport || document.hidden) {
      rafId = 0;
      return;
    }
    const rawDt = now - prevTime;
    prevTime = now;
    const dt = clamp(rawDt, 4, 48);

    const keepRunning = renderReel(dt);
    if (keepRunning) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function ensureLoop() {
    if (!rafId && isNearViewport && !document.hidden) {
      prevTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  // Card hover & click interactions
  cards.forEach((card, index) => {
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      hoveredIndex = index;
      card.classList.add('is-hovered');
      if (cursorBadge && finePointerQuery.matches && !mobileQuery.matches) {
        const rect = stage.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        if (!cursorVisible) {
          cursorX = x;
          cursorY = y;
        }
        cursorTargetX = x;
        cursorTargetY = y;
        cursorVisible = true;
        cursorBadge.classList.add('is-visible');
      }
      ensureLoop();
    });

    card.addEventListener('pointerleave', () => {
      if (hoveredIndex === index) hoveredIndex = -1;
      card.classList.remove('is-hovered');
      if (cursorBadge && hoveredIndex === -1) {
        cursorVisible = false;
        cursorBadge.classList.remove('is-visible');
      }
      ensureLoop();
    });

    card.addEventListener('click', () => {
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      inspectTool(index, card);
    });
  });

  // Cursor tracking & manual drag scrolling across the stage
  stage.addEventListener('pointermove', (e) => {
    if (cursorBadge && finePointerQuery.matches && !mobileQuery.matches) {
      const rect = stage.getBoundingClientRect();
      cursorTargetX = e.clientX - rect.left;
      cursorTargetY = e.clientY - rect.top;
      const overCard = e.target instanceof Element ? e.target.closest('.reel-card') : null;
      const shouldShow = Boolean(overCard) && !isDragging;
      if (shouldShow !== cursorVisible) {
        if (shouldShow) {
          cursorX = cursorTargetX;
          cursorY = cursorTargetY;
        }
        cursorVisible = shouldShow;
        cursorBadge.classList.toggle('is-visible', shouldShow);
      }
      ensureLoop();
    }

    if (!pointerDown || e.pointerId !== activePointerId) return;
    const deltaX = e.clientX - dragStartX;
    if (!isDragging && Math.abs(deltaX) > 6) {
      isDragging = true;
      suppressNextClick = true;
      targetScrollX = null;
      if (cursorBadge) {
        cursorVisible = false;
        cursorBadge.classList.remove('is-visible');
      }
    }
    if (isDragging) {
      scrollX = (((dragStartScrollX - deltaX) % totalWidth) + totalWidth) % totalWidth;
      renderReel(16);
      ensureLoop();
    }
  });

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerDown = true;
    isDragging = false;
    suppressNextClick = false;
    activePointerId = e.pointerId;
    dragStartX = e.clientX;
    dragStartScrollX = scrollX;
  });

  function endPointerDrag(e) {
    if (!pointerDown || (e && e.pointerId !== activePointerId)) return;
    pointerDown = false;
    activePointerId = -1;
    if (isDragging) {
      isDragging = false;
      setTimeout(() => {
        suppressNextClick = false;
      }, 0);
      ensureLoop();
    }
  }

  window.addEventListener('pointerup', endPointerDrag);
  window.addEventListener('pointercancel', endPointerDrag);

  stage.addEventListener('pointerleave', () => {
    hoveredIndex = -1;
    cards.forEach((c) => c.classList.remove('is-hovered'));
    if (cursorBadge) {
      cursorVisible = false;
      cursorBadge.classList.remove('is-visible');
    }
    ensureLoop();
  });

  // Horizontal trackpad/wheel scrolling on the reel
  stage.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1) {
        e.preventDefault();
        targetScrollX = null;
        scrollX = (((scrollX + e.deltaX) % totalWidth) + totalWidth) % totalWidth;
        renderReel(16);
        ensureLoop();
      }
    },
    { passive: false }
  );

  // Bottom 4-column domain pillars -> center flagship card & open quick-detail
  pillarButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetIdx = Number(btn.dataset.pillarCard);
      if (!Number.isNaN(targetIdx)) {
        inspectTool(targetIdx, btn);
      }
    });
  });

  if (detailClose) {
    detailClose.addEventListener('click', () => closeDetail(false));
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && detailWrap && !detailWrap.hidden) {
      closeDetail(true);
    }
  });

  // Pause offscreen via IntersectionObserver
  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver(
      (entries) => {
        isNearViewport = entries[0].isIntersecting;
        if (isNearViewport) {
          ensureLoop();
        }
      },
      { rootMargin: '300px 0px 300px 0px', threshold: 0 }
    ).observe(section);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isNearViewport) ensureLoop();
  });

  const onResizeOrMedia = () => {
    syncStageMetrics();
    renderReel(16);
    ensureLoop();
  };

  window.addEventListener('resize', onResizeOrMedia, { passive: true });
  mobileQuery.addEventListener('change', onResizeOrMedia);
  reducedMotionQuery.addEventListener('change', onResizeOrMedia);

  syncStageMetrics();
  updateSelectionClasses();
  renderReel(16);
  ensureLoop();
})();

// About Me: Scroll-Driven Rising Numerals (01–06)
(() => {
  const section = document.getElementById('about');
  if (!section) return;

  const items = Array.from(section.querySelectorAll('.numeral-row'))
    .map((row) => ({
      row,
      numeral: row.querySelector('.numeral-value')
    }))
    .filter((item) => item.numeral);

  if (!items.length) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
  const lastProgress = new Array(items.length).fill(-1);

  let isNearViewport = true;
  let rafId = 0;

  function clearInlineStyles() {
    items.forEach((item, i) => {
      item.numeral.style.transform = '';
      item.numeral.style.opacity = '';
      lastProgress[i] = -1;
    });
  }

  function updateNumerals(force = false) {
    if (reducedMotionQuery.matches) return;

    const vh = Math.max(1, window.innerHeight);
    const startY = vh * 0.96;
    const endY = vh * 0.58;
    const range = Math.max(1, startY - endY);

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    const remainingScroll = Math.max(0, maxScroll - window.scrollY);
    const bottomBoost = maxScroll > 0 ? clamp(1 - remainingScroll / 120, 0, 1) : 1;

    for (let i = 0; i < items.length; i++) {
      const { row, numeral } = items[i];
      const rect = row.getBoundingClientRect();

      const linear = clamp((startY - rect.top) / range, 0, 1);
      const t = rect.top < vh * 0.92 ? Math.max(linear, bottomBoost) : linear;
      const eased = 1 - Math.pow(1 - t, 2.2);

      if (!force && Math.abs(eased - lastProgress[i]) < 0.0005) {
        continue;
      }
      lastProgress[i] = eased;

      const yPct = (1 - eased) * 68;
      const opacity = 0.25 + eased * 0.75;

      numeral.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`;
      numeral.style.opacity = opacity.toFixed(3);
    }
  }

  function scheduleUpdate(force = false) {
    if (reducedMotionQuery.matches || !isNearViewport) return;
    if (force) {
      updateNumerals(true);
      return;
    }
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (!reducedMotionQuery.matches && isNearViewport) {
        updateNumerals(false);
      }
    });
  }

  window.addEventListener('scroll', () => scheduleUpdate(false), { passive: true });
  window.addEventListener('resize', () => scheduleUpdate(true), { passive: true });

  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver(
      (entries) => {
        isNearViewport = entries[0].isIntersecting;
        if (isNearViewport) {
          scheduleUpdate(true);
        }
      },
      { rootMargin: '250px 0px 250px 0px', threshold: 0 }
    ).observe(section);
  }

  function applyMotionPreference() {
    if (reducedMotionQuery.matches) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      clearInlineStyles();
    } else {
      updateNumerals(true);
    }
  }

  reducedMotionQuery.addEventListener('change', applyMotionPreference);
  applyMotionPreference();
})();
