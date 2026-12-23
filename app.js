/**
 * Dhilan Saluja
 * Real-Time 3D Interactive Planet Engine (Exoplanet / Earth Aquifers / Rocket Launch)
 * + Ambient Starfield + Cursor Specular Lighting + Activities Filter
 */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ========================================================================
     1. SUBTLE AMBIENT STARFIELD (Background Parallax)
     ======================================================================== */
  const starCanvas = document.getElementById('bg-stars');
  if (starCanvas) {
    const sctx = starCanvas.getContext('2d');
    let sw = 0;
    let sh = 0;
    let stars = [];

    function initStars() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sw = window.innerWidth;
      sh = window.innerHeight;
      starCanvas.width = Math.floor(sw * dpr);
      starCanvas.height = Math.floor(sh * dpr);
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(130, Math.floor((sw * sh) / 14000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * sw,
        y: Math.random() * sh,
        r: Math.random() * 1.15 + 0.35,
        a: Math.random() * 0.45 + 0.12,
        tw: Math.random() * 0.002 + 0.0005,
        ph: Math.random() * Math.PI * 2
      }));
    }

    function drawStars(t) {
      sctx.clearRect(0, 0, sw, sh);
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const alpha = reducedMotion ? s.a : s.a * (0.65 + 0.35 * Math.sin(t * s.tw + s.ph));
        sctx.fillStyle = `rgba(245, 246, 248, ${alpha.toFixed(3)})`;
        sctx.beginPath();
        sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        sctx.fill();
      }
      if (!reducedMotion) requestAnimationFrame(drawStars);
    }

    window.addEventListener('resize', initStars);
    initStars();
    drawStars(0);
  }

  /* ========================================================================
     2. REAL 3D INTERACTIVE PLANET & ORBIT ENGINE
     ======================================================================== */
  const planetCanvas = document.getElementById('planet-canvas');
  const planetFrame = planetCanvas ? planetCanvas.closest('.planet-frame') : null;
  const captionText = document.getElementById('planet-caption-text');
  const captionDot = document.getElementById('planet-dot');
  const modeBtns = Array.from(document.querySelectorAll('.mode-btn'));

  if (planetCanvas) {
    const ctx = planetCanvas.getContext('2d');
    let w = 0;
    let h = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const MODES = {
      exoplanet: {
        label: 'Exoplanet Thermal Interior · Drag to spin',
        dot: '#ff7a33',
        coreRGB: [255, 118, 46],
        rimRGB: [255, 178, 88],
        accentRGB: [255, 214, 150],
        ringRGB: [255, 138, 70]
      },
      aquifer: {
        label: 'Earth & Subsurface Aquifers · Drag to spin',
        dot: '#22d38a',
        coreRGB: [28, 198, 136],
        rimRGB: [64, 218, 224],
        accentRGB: [170, 255, 216],
        ringRGB: [46, 214, 162]
      },
      launch: {
        label: 'Sustainable Rocketry Trajectories · Drag to spin',
        dot: '#ffb547',
        coreRGB: [255, 181, 71],
        rimRGB: [255, 122, 51],
        accentRGB: [255, 240, 200],
        ringRGB: [255, 196, 102]
      }
    };

    let activeMode = 'exoplanet';

    // Pre-generate 1,250 evenly distributed Fibonacci sphere surface points
    const POINT_COUNT = 1250;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const spherePoints = [];

    for (let i = 0; i < POINT_COUNT; i++) {
      const y = 1 - (i / (POINT_COUNT - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      // Deterministic multi-frequency surface pattern for continents / thermal bands
      const band = Math.sin(y * 7.5 + Math.cos(theta * 2.0) * 0.9);
      const land =
        Math.sin(x * 3.1 + z * 2.4) * Math.cos(y * 3.6 - x * 1.9) +
        0.45 * Math.sin(z * 6.2 - y * 4.8);
      const isHotspot = (i % 73 === 0);

      spherePoints.push({ x, y, z, band, land, isHotspot });
    }

    // Launch trajectory arcs for 'launch' mode
    const launchArcs = [
      { lat: 0.35, lon: 0.5, dLat: 0.55, dLon: 1.35, speed: 0.00055, phase: 0.0 },
      { lat: -0.25, lon: 2.1, dLat: 0.72, dLon: 1.15, speed: 0.00048, phase: 0.33 },
      { lat: 0.15, lon: 3.9, dLat: -0.58, dLon: 1.45, speed: 0.00062, phase: 0.66 },
      { lat: -0.4, lon: 5.1, dLat: 0.65, dLon: 1.25, speed: 0.00051, phase: 0.18 }
    ];

    // Rotation & drag physics
    let rotY = 0.6;
    let rotX = 0.24;
    let velY = 0.0038;
    let velX = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    function resizePlanet() {
      const rect = planetCanvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      planetCanvas.width = Math.floor(w * dpr);
      planetCanvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function project(x, y, z, radius, cx, cy) {
      // Rotate Y then X
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      const persp = 3.2 / (3.2 - z2 * 0.68);
      return {
        sx: cx + x1 * radius * persp,
        sy: cy + y2 * radius * persp,
        z: z2,
        scale: persp,
        nx: x1,
        ny: y2
      };
    }

    function drawOrbitRing(cx, cy, radius, tiltX, tiltZ, backHalf, t, rgb) {
      const steps = 96;
      const rOrbit = radius * 1.44;
      ctx.beginPath();
      let started = false;

      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const ox = Math.cos(a) * 1.44;
        const oy = Math.sin(a) * Math.sin(tiltX) * 1.44;
        const oz = Math.sin(a) * Math.cos(tiltX) * 1.44;

        // Apply slight Z roll
        const rx = ox * Math.cos(tiltZ) - oy * Math.sin(tiltZ);
        const ry = ox * Math.sin(tiltZ) + oy * Math.cos(tiltZ);

        const p = project(rx / 1.44 * 1.44, ry, oz, radius, cx, cy);
        const inBack = p.z < 0;
        if (inBack === backHalf) {
          if (!started) {
            ctx.moveTo(p.sx, p.sy);
            started = true;
          } else {
            ctx.lineTo(p.sx, p.sy);
          }
        } else {
          started = false;
        }
      }

      ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${backHalf ? 0.16 : 0.45})`;
      ctx.lineWidth = backHalf ? 1 : 1.5;
      ctx.stroke();

      // Orbiting satellite beacon
      const satA = t * 0.00075;
      const sx0 = Math.cos(satA) * 1.44;
      const sy0 = Math.sin(satA) * Math.sin(tiltX) * 1.44;
      const sz0 = Math.sin(satA) * Math.cos(tiltX) * 1.44;
      const srx = sx0 * Math.cos(tiltZ) - sy0 * Math.sin(tiltZ);
      const sry = sx0 * Math.sin(tiltZ) + sy0 * Math.cos(tiltZ);
      const sp = project(srx, sry, sz0, radius, cx, cy);

      if ((sp.z < 0) === backHalf) {
        ctx.beginPath();
        ctx.arc(sp.sx, sp.sy, backHalf ? 2.6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = backHalf
          ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.5)`
          : '#ffffff';
        ctx.fill();

        if (!backHalf) {
          ctx.beginPath();
          ctx.arc(sp.sx, sp.sy, 9, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.28)`;
          ctx.fill();
        }
      }
    }

    function drawLaunchArcs(cx, cy, radius, t, rgb) {
      launchArcs.forEach((arc) => {
        const prog = reducedMotion ? 0.65 : ((t * arc.speed + arc.phase) % 1);
        const segs = 32;
        ctx.beginPath();
        let moved = false;

        for (let i = 0; i <= segs; i++) {
          const u = (i / segs) * prog;
          const lat = arc.lat + arc.dLat * u;
          const lon = arc.lon + arc.dLon * u;
          const alt = 1 + Math.sin(u * Math.PI) * 0.36;

          const x = Math.cos(lat) * Math.cos(lon) * alt;
          const y = Math.sin(lat) * alt;
          const z = Math.cos(lat) * Math.sin(lon) * alt;
          const p = project(x, y, z, radius, cx, cy);

          if (p.z > -0.15) {
            if (!moved) {
              ctx.moveTo(p.sx, p.sy);
              moved = true;
            } else {
              ctx.lineTo(p.sx, p.sy);
            }
          } else {
            moved = false;
          }
        }
        ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.85)`;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Rocket tip glow
        const lat = arc.lat + arc.dLat * prog;
        const lon = arc.lon + arc.dLon * prog;
        const alt = 1 + Math.sin(prog * Math.PI) * 0.36;
        const tip = project(
          Math.cos(lat) * Math.cos(lon) * alt,
          Math.sin(lat) * alt,
          Math.cos(lat) * Math.sin(lon) * alt,
          radius,
          cx,
          cy
        );
        if (tip.z > -0.1) {
          ctx.beginPath();
          ctx.arc(tip.sx, tip.sy, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      });
    }

    function renderPlanet(t) {
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.46;
      const radius = Math.min(w, h) * 0.285;
      const cfg = MODES[activeMode];

      if (!dragging && !reducedMotion) {
        rotY += velY;
        rotX += velX;
        velY += (0.0034 - velY) * 0.03;
        velX *= 0.94;
        rotX = Math.max(-0.85, Math.min(0.85, rotX));
      }

      // 1. Back half of orbital ring
      drawOrbitRing(cx, cy, radius, 1.16, -0.32, true, t, cfg.ringRGB);

      // 2. Atmospheric outer glow & deep shaded planet body
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius * 1.42);
      halo.addColorStop(0, `rgba(${cfg.coreRGB[0]}, ${cfg.coreRGB[1]}, ${cfg.coreRGB[2]}, 0.24)`);
      halo.addColorStop(0.55, `rgba(${cfg.rimRGB[0]}, ${cfg.rimRGB[1]}, ${cfg.rimRGB[2]}, 0.08)`);
      halo.addColorStop(1, 'rgba(6, 7, 9, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.42, 0, Math.PI * 2);
      ctx.fill();

      // Solid shaded sphere silhouette
      const bodyGrad = ctx.createRadialGradient(
        cx - radius * 0.36,
        cy - radius * 0.32,
        radius * 0.08,
        cx,
        cy,
        radius * 1.05
      );
      bodyGrad.addColorStop(0, `rgba(${cfg.coreRGB[0]}, ${cfg.coreRGB[1]}, ${cfg.coreRGB[2]}, 0.28)`);
      bodyGrad.addColorStop(0.55, 'rgba(13, 17, 25, 0.95)');
      bodyGrad.addColorStop(1, 'rgba(5, 6, 9, 0.99)');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Crisp Fresnel atmospheric rim
      ctx.strokeStyle = `rgba(${cfg.rimRGB[0]}, ${cfg.rimRGB[1]}, ${cfg.rimRGB[2]}, 0.35)`;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // 3. Depth-shaded 3D surface lattice points
      const lightX = -0.58;
      const lightY = -0.48;
      const lightZ = 0.65;

      for (let i = 0; i < spherePoints.length; i++) {
        const pt = spherePoints[i];
        const p = project(pt.x, pt.y, pt.z, radius, cx, cy);
        if (p.z < -0.08) continue; // Occluded behind sphere

        const diffuse = Math.max(0.08, p.nx * lightX + p.ny * lightY + p.z * lightZ);
        let alpha = 0.16 + diffuse * 0.72;
        let dotSize = (0.85 + diffuse * 1.15) * p.scale;
        let rgb = cfg.coreRGB;

        if (activeMode === 'exoplanet') {
          if (pt.band > 0.35) {
            rgb = cfg.rimRGB;
            alpha = Math.min(1, alpha + 0.18);
          }
          if (pt.isHotspot) {
            rgb = cfg.accentRGB;
            dotSize *= 1.55;
            alpha = 0.95;
          }
        } else if (activeMode === 'aquifer') {
          if (pt.land > 0.18) {
            rgb = cfg.coreRGB;
            dotSize *= 1.25;
            alpha = Math.min(1, alpha + 0.22);
          } else {
            rgb = cfg.rimRGB;
            alpha *= 0.38;
          }
          if (pt.isHotspot && pt.land > 0.1) {
            rgb = cfg.accentRGB;
            dotSize *= 1.8;
            alpha = 0.95;
          }
        } else {
          // Launch mode: crisp geodesic grid feel
          rgb = pt.band > 0.1 ? cfg.coreRGB : cfg.rimRGB;
          alpha *= 0.75;
        }

        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, dotSize, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Launch trajectory arcs when in launch mode
      if (activeMode === 'launch') {
        drawLaunchArcs(cx, cy, radius, t, cfg.accentRGB);
      }

      // 5. Front half of orbital ring + satellite
      drawOrbitRing(cx, cy, radius, 1.16, -0.32, false, t, cfg.ringRGB);

      if (!reducedMotion) {
        requestAnimationFrame(renderPlanet);
      }
    }

    // Pointer drag controls
    planetCanvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      planetCanvas.setPointerCapture(e.pointerId);
    });

    planetCanvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotY += dx * 0.0085;
      rotX = Math.max(-0.85, Math.min(0.85, rotX + dy * 0.007));
      velY = dx * 0.004;
      velX = dy * 0.003;
      if (reducedMotion) renderPlanet(0);
    });

    function endDrag() {
      dragging = false;
    }
    planetCanvas.addEventListener('pointerup', endDrag);
    planetCanvas.addEventListener('pointercancel', endDrag);

    // Mode switchers
    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.mode;
        if (!MODES[next]) return;
        activeMode = next;
        modeBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        if (planetFrame) planetFrame.setAttribute('data-mode', activeMode);
        if (captionText) captionText.textContent = MODES[activeMode].label;
        if (captionDot) captionDot.style.background = MODES[activeMode].dot;
        velY = 0.022; // Crisp spin impulse on switch
        if (reducedMotion) renderPlanet(0);
      });
    });

    window.addEventListener('resize', resizePlanet);
    resizePlanet();
    renderPlanet(0);
  }

  /* ========================================================================
     3. CURSOR-TRACKED SPECULAR SPOTLIGHT ON PANELS
     ======================================================================== */
  const spotlights = Array.from(document.querySelectorAll('.spotlight'));
  spotlights.forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      el.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  /* ========================================================================
     4. ACTIVITIES CATEGORY FILTER
     ======================================================================== */
  const actTabs = Array.from(document.querySelectorAll('.act-tab'));
  const actItems = Array.from(document.querySelectorAll('.act-item'));

  actTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const cat = tab.dataset.cat;
      actTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      actItems.forEach((item) => {
        const cats = (item.dataset.cats || '').split(/\s+/);
        const show = cat === 'all' || cats.includes(cat);
        item.classList.toggle('is-hidden', !show);
      });
    });
  });

  /* ========================================================================
     5. COPY EMAIL & YEAR
     ======================================================================== */
  const copyBtn = document.getElementById('copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || '';
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        copyBtn.textContent = 'Copied ✓';
        copyBtn.classList.add('is-copied');
        setTimeout(() => {
          copyBtn.textContent = 'Copy Email';
          copyBtn.classList.remove('is-copied');
        }, 1800);
      } catch (err) {
        window.location.href = `mailto:${email}`;
      }
    });
  }

  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
