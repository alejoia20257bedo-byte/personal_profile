// Close mobile Bootstrap navbar collapse automatically when a nav link is clicked
document.querySelectorAll('#navbarNav .nav-link').forEach((link) => {
  link.addEventListener('click', () => {
    const navbarCollapse = document.getElementById('navbarNav');
    if (navbarCollapse && navbarCollapse.classList.contains('show') && window.bootstrap) {
      const bsCollapse = window.bootstrap.Collapse.getOrCreateInstance(navbarCollapse);
      bsCollapse.hide();
    }
  });
});

// Soffit WebGL2 Header Background
(() => {
  const CONFIG = {
    bgColor: "#062334",
    colorA: "#2b7be8",
    colorB: "#2bc8e8",
    colorC: "#4fe0d8",
    colorD: "#7fe8a0",
    ambient: 0.24,
    amount: 0.2,
    bounce: 0.38,
    bounceCurve: 4.25,
    breathe: 0.29,
    contrast: 2.45,
    cursor: 1,
    curve: 3.32,
    direct: 0.97,
    dither: 0.58,
    flow: 0.475,
    glow: 0.38,
    grain: 0,
    grainAnim: 0,
    horizon: 0.36,
    lacunarity: 1.99,
    lift: 0.11,
    maxDpr: 1,
    midpoint: 0.57,
    moteScale: 7,
    motes: 0.074,
    parallax: 0.0137,
    rock: 0.12,
    roughness: 0.29,
    scale: 1,
    sink: 0.24,
    speed: 0.33,
    spillCentre: 0.3,
    spillFloor: 0.26,
    spillWidth: 2.18,
    spread: 0.41,
    steer: -0.13,
    sweep: 0.5,
    tilt: 1.87,
    vignette: 0.21,
    warp: 2.58,
    warpScale: 0.78
  };

  function hexToVec3(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [
      ((num >> 16) & 255) / 255,
      ((num >> 8) & 255) / 255,
      (num & 255) / 255
    ];
  }

  const header = document.querySelector('header');
  const canvas = document.getElementById('gl');
  const gl = canvas?.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  });

  if (header && canvas && gl) {
    try {
      const VERT = `#version 300 es
      void main() {
        vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
        gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
      }`;

      const FRAG = `#version 300 es
      precision highp float;
      out vec4 fragColor;

      uniform vec2  iResolution;
      uniform float iTime;
      uniform vec2  iMouse;
      uniform float uScale;

      uniform vec3  uBg, uColorA, uColorB, uColorC, uColorD;
      uniform float uSpeed, uTilt, uRock, uHorizon, uBreathe, uSpread, uCurve, uDirect;
      uniform float uBounce, uBounceCurve;
      uniform float uSpillCentre, uSpillWidth, uSpillFloor;
      uniform float uAmount, uWarp, uWarpScale, uFlow, uRoughness, uLacunarity, uMotes, uMoteScale;
      uniform float uAmbient, uContrast, uMidpoint, uSink, uGlow;
      uniform float uGrain, uGrainAnim, uDither, uVignette;
      uniform float uSteer, uLift, uSweep, uParallax;

      #define OCTAVES 4

      vec2 hash2(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
      }

      float snoise(vec2 p) {
        const float K1 = 0.366025404, K2 = 0.211324865;
        vec2 i = floor(p + (p.x + p.y) * K1);
        vec2 a = p - i + (i.x + i.y) * K2;
        float m = step(a.y, a.x);
        vec2 o = vec2(m, 1.0 - m);
        vec2 b = a - o + K2;
        vec2 c = a - 1.0 + 2.0 * K2;
        vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
        vec3 n = h * h * h * h * vec3(dot(a, hash2(i)), dot(b, hash2(i + o)), dot(c, hash2(i + 1.0)));
        return dot(n, vec3(70.0));
      }

      float fbm(vec2 p) {
        float v = 0.0, amp = 0.5;
        for (int i = 0; i < OCTAVES; i++) {
          v += amp * snoise(p);
          p *= uLacunarity;
          amp *= uRoughness;
        }
        return v;
      }

      vec3 ramp4(float t) {
        vec3 c = mix(uColorA, uColorB, smoothstep(0.00, 0.36, t));
        c = mix(c, uColorC, smoothstep(0.32, 0.70, t));
        c = mix(c, uColorD, smoothstep(0.66, 1.00, t));
        return c;
      }

      float triDither(vec2 fc) {
        float a = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);
        float b = fract(sin(dot(fc + 17.0, vec2(12.9898, 78.233))) * 43758.5453);
        return (a + b - 1.0) / 255.0;
      }

      float houseGrain(vec2 fc) {
        uvec2 q = uvec2(fc) * uvec2(1597334677u, 3812015801u)
                + uint(floor(iTime * 24.0 * uGrainAnim)) * 2654435769u;
        uint n = q.x ^ q.y; n = n * 1664525u + 1013904223u; n ^= n >> 16u; n *= 2246822519u; n ^= n >> 13u;
        float a = float(n & 0xffffu) / 65535.0;
        n *= 3266489917u; n ^= n >> 16u;
        float b = float(n & 0xffffu) / 65535.0;
        return a + b - 1.0;
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * iResolution) / iResolution.y;
        uv *= uScale;
        vec2 iM = iMouse * uScale;
        float t = iTime * uSpeed;

        vec2 p = uv - iM * uParallax;

        float tilt = uTilt + sin(t * 0.13) * uRock + iM.x * uSteer;
        vec2 dir = vec2(cos(tilt), sin(tilt));
        float axis = dot(p, dir);
        float across = dot(p, vec2(-dir.y, dir.x));

        vec2 q = vec2(fbm(p * uWarpScale + vec2(0.0, t * uFlow)),
                      fbm(p * uWarpScale + vec2(5.2, 1.3) - t * uFlow * 0.7));
        float air = fbm(p + uWarp * q + vec2(t * 0.12, -t * 0.09)) * 0.5 + 0.5;

        float horizon = uHorizon + sin(t * 0.09 + 2.1) * uBreathe - iM.y * uLift;
        float alt = clamp(0.5 + (axis - horizon) * uSpread + (air - 0.5) * uAmount, 0.0, 1.0);

        float ac = (across - uSpillCentre - iM.x * uSweep) / max(0.05, uSpillWidth);
        float spill = mix(uSpillFloor, 1.0, exp(-ac * ac));

        float direct = pow(alt, max(0.05, uCurve)) * uDirect * spill;
        float bounce = uBounce * pow(1.0 - alt, max(0.05, uBounceCurve));

        float f = uAmbient + direct + bounce;
        f += uMotes * snoise(p * uMoteScale + vec2(-t * 0.5, t * 0.35)) * 0.5 * alt;
        f = clamp((f - uMidpoint) * uContrast + 0.5, 0.0, 1.0);

        vec3 col = ramp4(f);
        col += uColorD * uGlow * pow(f, 4.0);
        col = mix(uBg, col, smoothstep(0.0, max(0.01, uSink), f) * 0.90 + 0.10);

        col *= 1.0 - uVignette * dot(uv, uv);
        {
          float hgL = clamp(dot(col, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
          col += houseGrain(gl_FragCoord.xy) * uGrain * mix(1.0, 4.0 * hgL * (1.0 - hgL), 0.6);
        }
        col += triDither(gl_FragCoord.xy) * uDither;

        fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }`;

      function compile(type, src) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        return sh;
      }

      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.bindVertexArray(gl.createVertexArray());

      const LOC = {};
      const loc = n => (n in LOC ? LOC[n] : (LOC[n] = gl.getUniformLocation(program, n)));
      const u1f = (n, v) => gl.uniform1f(loc(n), v);
      const u2f = (n, x, y) => gl.uniform2f(loc(n), x, y);
      const u3c = (n, hex) => { const c = hexToVec3(hex); gl.uniform3f(loc(n), c[0], c[1], c[2]); };

      function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);
        const rect = header.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.useProgram(program);
        u2f('iResolution', w, h);
      }

      function applyConfig() {
        gl.useProgram(program);
        u3c('uBg', CONFIG.bgColor);
        u3c('uColorA', CONFIG.colorA);
        u3c('uColorB', CONFIG.colorB);
        u3c('uColorC', CONFIG.colorC);
        u3c('uColorD', CONFIG.colorD);
        u1f('uScale', CONFIG.scale);
        u1f('uSpeed', CONFIG.speed);
        u1f('uTilt', CONFIG.tilt);
        u1f('uRock', CONFIG.rock);
        u1f('uHorizon', CONFIG.horizon);
        u1f('uBreathe', CONFIG.breathe);
        u1f('uSpread', CONFIG.spread);
        u1f('uCurve', CONFIG.curve);
        u1f('uDirect', CONFIG.direct);
        u1f('uBounce', CONFIG.bounce);
        u1f('uBounceCurve', CONFIG.bounceCurve);
        u1f('uSpillCentre', CONFIG.spillCentre);
        u1f('uSpillWidth', CONFIG.spillWidth);
        u1f('uSpillFloor', CONFIG.spillFloor);
        u1f('uAmount', CONFIG.amount);
        u1f('uWarp', CONFIG.warp);
        u1f('uWarpScale', CONFIG.warpScale);
        u1f('uFlow', CONFIG.flow);
        u1f('uRoughness', CONFIG.roughness);
        u1f('uLacunarity', CONFIG.lacunarity);
        u1f('uMotes', CONFIG.motes);
        u1f('uMoteScale', CONFIG.moteScale);
        u1f('uAmbient', CONFIG.ambient);
        u1f('uContrast', CONFIG.contrast);
        u1f('uMidpoint', CONFIG.midpoint);
        u1f('uSink', CONFIG.sink);
        u1f('uGlow', CONFIG.glow);
        u1f('uGrain', CONFIG.grain);
        u1f('uGrainAnim', CONFIG.grainAnim);
        u1f('uDither', CONFIG.dither);
        u1f('uVignette', CONFIG.vignette);
        u1f('uSteer', CONFIG.steer);
        u1f('uLift', CONFIG.lift);
        u1f('uSweep', CONFIG.sweep);
        u1f('uParallax', CONFIG.parallax);
        resize();
      }

      let resizeQueued = false;
      const queueResize = () => {
        if (resizeQueued) return;
        resizeQueued = true;
        requestAnimationFrame(() => { resizeQueued = false; resize(); });
      };
      window.addEventListener('resize', queueResize, { passive: true });
      if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(queueResize).observe(header);
      }

      const mouse = { x: 0, y: 0, ax: 0, ay: 0, tx: 0, ty: 0 };
      let visible = true;
      let glRafId = 0;
      let prevT = performance.now();
      let clock = 0;

      const aim = e => {
        if (!visible) return;
        const rect = header.getBoundingClientRect();
        const w = Math.max(1, rect.width);
        const h = Math.max(1, rect.height);
        const a = w / h;
        mouse.tx = ((e.clientX - rect.left) / w - 0.5) * a;
        mouse.ty = (0.5 - (e.clientY - rect.top) / h);
      };
      window.addEventListener('pointermove', aim, { passive: true });
      window.addEventListener('pointerdown', aim, { passive: true });

      function frame(now) {
        if (!visible || document.hidden) {
          glRafId = 0;
          return;
        }
        glRafId = requestAnimationFrame(frame);
        const raw = now - prevT;
        prevT = now;
        const ms = raw > 50 ? 50 : raw < 4.167 ? 4.167 : raw;
        const s = ms > 36.7 ? 2.2 : ms * 0.06;
        clock += ms * 0.001;

        const kLead = 0.105 * s, kBody = 0.043 * s;
        mouse.ax += (mouse.tx - mouse.ax) * kLead;
        mouse.ay += (mouse.ty - mouse.ay) * kLead;
        mouse.x  += (mouse.ax - mouse.x)  * kBody;
        mouse.y  += (mouse.ay - mouse.y)  * kBody;

        u1f('iTime', clock);
        if (mouse.rest === undefined) mouse.rest = { x: mouse.tx, y: mouse.ty };
        if (!CONFIG.cursor) { mouse.tx = mouse.rest.x; mouse.ty = mouse.rest.y; }
        u2f('iMouse', mouse.x, mouse.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function ensureGlLoop() {
        if (visible && !document.hidden && !glRafId) {
          prevT = performance.now();
          glRafId = requestAnimationFrame(frame);
        }
      }

      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (visible) ensureGlLoop();
      }, { threshold: 0 }).observe(canvas);

      document.addEventListener('visibilitychange', ensureGlLoop);

      applyConfig();
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ensureGlLoop();
    } catch {
      // Fail silently and fall back to the #062334 CSS background on <header>
      canvas.style.opacity = '0';
    }
  }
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

// Skills & Competencies: Constant Viewport Icon Tide + Instant Category Filtering
(() => {
  const section = document.getElementById('skills');
  if (!section) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 1. Keep Icon Tide moving constantly whenever near/in viewport; sleep only when far offscreen
  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver(
      (entries) => {
        const inRange = entries[0].isIntersecting;
        section.classList.toggle('is-offscreen', !inRange);
      },
      { rootMargin: '600px 0px 600px 0px', threshold: 0 }
    ).observe(section);
  }

  // 2. Interactive Category Filter Pills
  const filterButtons = Array.from(section.querySelectorAll('.skills-filter-pill'));
  const cards = Array.from(section.querySelectorAll('.skill-card'));
  const statusEl = document.getElementById('skillsFilterStatus');

  if (!filterButtons.length || !cards.length) return;

  // Synchronize pill counts with DOM cards
  filterButtons.forEach((btn) => {
    const filterKey = btn.dataset.filter || 'all';
    const countEl = btn.querySelector('.skills-filter-count');
    if (!countEl) return;
    const count =
      filterKey === 'all'
        ? cards.length
        : cards.filter((card) => card.dataset.category === filterKey).length;
    countEl.textContent = String(count);
  });

  let activeFilter = 'all';
  const activeAnimations = new WeakMap();

  function applyFilter(nextFilter, announce = true) {
    if (nextFilter === activeFilter) return;
    activeFilter = nextFilter;

    let activeLabel = 'All';
    filterButtons.forEach((btn) => {
      const isMatch = (btn.dataset.filter || 'all') === nextFilter;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      if (isMatch) {
        const labelSpan = btn.querySelector('span:first-child');
        if (labelSpan) activeLabel = labelSpan.textContent.trim();
      }
    });

    const canAnimate =
      !reducedMotionQuery.matches && typeof Element.prototype.animate === 'function';

    let visibleCount = 0;
    const newlyShown = [];

    cards.forEach((card) => {
      const running = activeAnimations.get(card);
      if (running) {
        running.cancel();
        activeAnimations.delete(card);
      }
      const matches = nextFilter === 'all' || card.dataset.category === nextFilter;
      const wasHidden = card.hidden;
      card.hidden = !matches;
      if (matches) {
        visibleCount++;
        if (wasHidden) newlyShown.push(card);
      }
    });

    if (canAnimate && newlyShown.length) {
      newlyShown.forEach((card, idx) => {
        const anim = card.animate(
          [
            { opacity: 0, transform: 'translateY(6px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ],
          {
            duration: 170,
            delay: Math.min(idx * 15, 75),
            easing: 'ease-out',
            fill: 'backwards'
          }
        );
        activeAnimations.set(card, anim);
      });
    }

    if (announce && statusEl) {
      const noun = visibleCount === 1 ? 'competency' : 'competencies';
      statusEl.textContent =
        nextFilter === 'all'
          ? `Showing all ${visibleCount} ${noun}.`
          : `Showing ${visibleCount} ${noun} in ${activeLabel}.`;
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.filter || 'all', true);
    });
  });
})();
