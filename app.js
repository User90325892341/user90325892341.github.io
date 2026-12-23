/**
 * Dhilan Saluja
 * Dual-Mode Interactive Canvas (Keplerian Orbits + Aquifer Sonar Pings)
 * + Rabbit Holes Notebook + dhilan.talks Topic Pitcher
 */

(function () {
  'use strict';

  /* ========================================================================
     1. LIVE INTERACTIVE PHYSICS CANVAS (Orbit Launcher + Aquifer Sonar Ping)
     ======================================================================== */
  const canvas = document.getElementById('field-canvas');
  const hero = document.getElementById('top');
  const countEl = document.getElementById('orbit-count');
  const hintEl = document.getElementById('hud-hint');
  const resetBtn = document.getElementById('reset-sim');
  const modeBtns = Array.from(document.querySelectorAll('[data-canvas-mode]'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (canvas && hero) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = { x: -9999, y: -9999, active: false };
    let canvasMode = 'orbit';
    let bodies = [];
    let pings = [];
    const G = 4200;

    function centerPoint() {
      return { x: width * 0.68, y: height * 0.42 };
    }

    function syncCount() {
      if (!countEl) return;
      countEl.textContent = canvasMode === 'orbit'
        ? `ORBITS: ${bodies.length}`
        : `PINGS: ${pings.length}`;
    }

    function spawnDefaultOrbits() {
      const c = centerPoint();
      const base = Math.min(width, height);
      const radii = [base * 0.16, base * 0.25, base * 0.35, base * 0.45];
      bodies = radii.map((r, i) => {
        const angle = i * 1.45 + 0.4;
        const speed = Math.sqrt(G / Math.max(r, 40)) * (i % 2 === 0 ? 1 : 0.92);
        return {
          x: c.x + Math.cos(angle) * r,
          y: c.y + Math.sin(angle) * r,
          vx: -Math.sin(angle) * speed,
          vy: Math.cos(angle) * speed,
          size: i === 1 ? 5.5 : 4,
          lime: i % 2 === 1,
          trail: []
        };
      });
      pings = [];
      syncCount();
    }

    function launchOrbitAt(x, y) {
      const c = centerPoint();
      const dx = x - c.x;
      const dy = y - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 28) return;

      const speed = Math.sqrt(G / dist) * (0.88 + Math.random() * 0.2);
      const tx = -dy / dist;
      const ty = dx / dist;

      bodies.push({
        x,
        y,
        vx: tx * speed,
        vy: ty * speed,
        size: 4.5,
        lime: bodies.length % 2 === 0,
        trail: []
      });

      if (bodies.length > 20) bodies.shift();
      syncCount();
    }

    function dropPingAt(x, y) {
      pings.push({
        x,
        y,
        r: 6,
        maxR: Math.max(width, height) * 0.48,
        alpha: 0.95
      });
      if (pings.length > 10) pings.shift();
      syncCount();
    }

    function resize() {
      const rect = hero.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (bodies.length === 0) spawnDefaultOrbits();
    }

    function drawContourField(t) {
      const c = centerPoint();
      const rows = 14;
      const cols = 42;
      const stepX = width / (cols - 1);
      const stepY = height / (rows + 1);

      ctx.lineWidth = 1;
      for (let r = 1; r <= rows; r++) {
        const baseY = r * stepY;
        ctx.beginPath();
        for (let k = 0; k < cols; k++) {
          const x = k * stepX;
          const dc = Math.hypot(x - c.x, baseY - c.y);
          let dy = Math.sin(x * 0.008 + t * 0.0005 + r * 0.45) * 9;
          dy += Math.exp(-(dc * dc) / 36000) * Math.sin(dc * 0.045 - t * 0.0012) * 18;

          if (pointer.active) {
            const dp = Math.hypot(x - pointer.x, baseY - pointer.y);
            if (dp < 220) {
              const pull = 1 - dp / 220;
              dy += (baseY - pointer.y) * 0.24 * pull * pull;
            }
          }

          for (let pIdx = 0; pIdx < pings.length; pIdx++) {
            const ping = pings[pIdx];
            const distP = Math.hypot(x - ping.x, baseY - ping.y);
            const ringDiff = Math.abs(distP - ping.r);
            if (ringDiff < 38) {
              const amp = (1 - ringDiff / 38) * ping.alpha * 16;
              dy += Math.sin((distP - ping.r) * 0.14) * amp;
            }
          }

          const y = baseY + dy;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = r % 4 === 0 ? 'rgba(200, 255, 0, 0.24)' : 'rgba(255, 255, 255, 0.14)';
        ctx.stroke();
      }
    }

    function drawGravityWell() {
      const c = centerPoint();
      [28, 62, 110].forEach((rad, idx) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, rad, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 0 ? 'rgba(200, 255, 0, 0.72)' : 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = idx === 0 ? 1.5 : 1;
        ctx.stroke();
      });

      ctx.strokeStyle = 'rgba(200, 255, 0, 0.85)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(c.x - 10, c.y);
      ctx.lineTo(c.x + 10, c.y);
      ctx.moveTo(c.x, c.y - 10);
      ctx.lineTo(c.x, c.y + 10);
      ctx.stroke();
    }

    function stepAndDrawPings() {
      let removed = false;
      for (let i = pings.length - 1; i >= 0; i--) {
        const p = pings[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(200, 255, 0, ${(p.alpha * 0.9).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        if (p.r > 24) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r - 18, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(p.alpha * 0.35).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        if (!reducedMotion) {
          p.r += 3.2;
          p.alpha = Math.max(0, 1 - p.r / p.maxR);
          if (p.alpha <= 0.01) {
            pings.splice(i, 1);
            removed = true;
          }
        }
      }
      if (removed && canvasMode === 'ping') syncCount();
    }

    function stepOrbits() {
      const c = centerPoint();
      const dt = 0.28;

      bodies.forEach((b) => {
        const dx = c.x - b.x;
        const dy = c.y - b.y;
        const distSq = Math.max(dx * dx + dy * dy, 900);
        const dist = Math.sqrt(distSq);
        const accel = G / distSq;

        b.vx += (dx / dist) * accel * dt;
        b.vy += (dy / dist) * accel * dt;

        if (pointer.active) {
          const pdx = pointer.x - b.x;
          const pdy = pointer.y - b.y;
          const pDistSq = Math.max(pdx * pdx + pdy * pdy, 2500);
          if (pDistSq < 55000) {
            const pDist = Math.sqrt(pDistSq);
            const pAccel = 700 / pDistSq;
            b.vx += (pdx / pDist) * pAccel * dt;
            b.vy += (pdy / pDist) * pAccel * dt;
          }
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 46) b.trail.shift();
      });
    }

    function drawOrbits() {
      bodies.forEach((b) => {
        if (b.trail.length > 1) {
          ctx.beginPath();
          b.trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.strokeStyle = b.lime ? 'rgba(200, 255, 0, 0.72)' : 'rgba(255, 255, 255, 0.58)';
          ctx.lineWidth = b.lime ? 1.8 : 1.3;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
        ctx.fillStyle = b.lime ? '#C8FF00' : '#FFFFFF';
        ctx.fill();
      });
    }

    function render(t) {
      ctx.clearRect(0, 0, width, height);
      drawContourField(t);
      drawGravityWell();
      if (!reducedMotion) stepOrbits();
      drawOrbits();
      stepAndDrawPings();
      if (!reducedMotion) requestAnimationFrame(render);
    }

    hero.addEventListener('pointermove', (e) => {
      const rect = hero.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    });

    hero.addEventListener('pointerleave', () => {
      pointer.active = false;
    });

    canvas.addEventListener('click', (e) => {
      const rect = hero.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (canvasMode === 'orbit') launchOrbitAt(x, y);
      else dropPingAt(x, y);
      if (reducedMotion) render(0);
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        canvasMode = btn.dataset.canvasMode || 'orbit';
        modeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        if (hintEl) {
          hintEl.textContent = canvasMode === 'orbit'
            ? 'Move cursor to warp contours. Click anywhere to launch an orbit.'
            : 'Aquifer Ping mode: click anywhere on the field to send a sonar pulse through the strata.';
        }
        if (canvasMode === 'ping') {
          const c = centerPoint();
          dropPingAt(c.x, c.y);
        }
        syncCount();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        spawnDefaultOrbits();
        if (reducedMotion) render(0);
      });
    }

    window.addEventListener('resize', resize);
    resize();
    render(0);
  }

  /* ========================================================================
     2. FULL-WIDTH WORK ROW TOGGLES
     ======================================================================== */
  const items = Array.from(document.querySelectorAll('.work-item'));
  items.forEach((item) => {
    const btn = item.querySelector('.work-trigger');
    const panelId = btn ? btn.getAttribute('aria-controls') : null;
    const panel = panelId ? document.getElementById(panelId) : null;
    const sign = btn ? btn.querySelector('.work-sign') : null;
    if (!btn || !panel) return;

    btn.addEventListener('click', () => {
      const open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      if (sign) sign.textContent = open ? '−' : '+';
    });
  });

  /* ========================================================================
     3. RABBIT HOLES INTERACTIVE NOTEBOOK
     ======================================================================== */
  const qNotes = [
    {
      label: 'NOTE 01 · EXOPLANETS',
      text: "Internal heat drives everything from magnetic fields to outgassing. Digging into mantle cooling models at the CfA shows how small differences in core fraction or composition completely rewrite a planet's long-term evolution."
    },
    {
      label: 'NOTE 02 · GROUNDWATER',
      text: "A lot of small and community-serving farms still gamble on blind well drilling. Screening farms for Well Water Finders' Water for Earth program made me realize how huge the gap is between existing subsurface sensing tech and the people who actually need it."
    },
    {
      label: 'NOTE 03 · ROCKETS',
      text: 'Competition rockets have tight altitude and duration windows. Swapping standard components for greener materials forces you to rethink mass budgets, structural stiffness, and recovery tolerances from the start.'
    },
    {
      label: 'NOTE 04 · CLIMATE MEDIA',
      text: 'Running dhilan.talks taught me that pacing matters just as much as accuracy. If you can hook someone in the first 3 seconds with a real physical mechanism instead of vague climate slogans, they actually stick around for the engineering.'
    }
  ];

  const qCells = Array.from(document.querySelectorAll('.q-cell'));
  const qLabel = document.getElementById('q-readout-label');
  const qText = document.getElementById('q-readout-text');

  qCells.forEach((cell) => {
    cell.addEventListener('click', () => {
      const idx = Number(cell.dataset.q || 0);
      const entry = qNotes[idx];
      if (!entry) return;
      qCells.forEach((c) => c.classList.toggle('is-selected', c === cell));
      if (qLabel) qLabel.textContent = entry.label;
      if (qText) qText.textContent = entry.text;
    });
  });

  /* ========================================================================
     4. DHILAN.TALKS TOPIC PITCHER
     ======================================================================== */
  const sampleTopics = [
    'Enhanced geothermal drilling in Texas',
    'Sand and thermal brick grid batteries',
    'Non-invasive groundwater sensing for farms',
    'Agrivoltaics under solar panels',
    'Bio-composite airframes for student rockets',
    'Iron-air multi-day energy storage',
    'Direct lithium extraction from brines'
  ];

  const pitchForm = document.getElementById('pitch-form');
  const pitchInput = document.getElementById('pitch-input');
  const pitchRandomBtn = document.getElementById('pitch-random');
  const pitchStatus = document.getElementById('pitch-status');
  let lastTopicIdx = -1;

  if (pitchRandomBtn && pitchInput) {
    pitchRandomBtn.addEventListener('click', () => {
      let next = Math.floor(Math.random() * sampleTopics.length);
      if (next === lastTopicIdx) next = (next + 1) % sampleTopics.length;
      lastTopicIdx = next;
      pitchInput.value = sampleTopics[next];
      pitchInput.focus();
    });
  }

  if (pitchForm && pitchInput) {
    pitchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const topic = pitchInput.value.trim();
      if (!topic) {
        if (pitchStatus) pitchStatus.textContent = 'Type a topic first.';
        pitchInput.focus();
        return;
      }
      const subject = encodeURIComponent(`dhilan.talks video idea: ${topic}`);
      const body = encodeURIComponent(`Hey Dhilan,\n\nVideo topic idea for dhilan.talks:\n${topic}\n`);
      if (pitchStatus) pitchStatus.textContent = 'Opening email draft...';
      window.location.href = `mailto:dhilan.saluja@gmail.com?subject=${subject}&body=${body}`;
    });
  }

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
        copyBtn.textContent = 'COPIED';
        setTimeout(() => {
          copyBtn.textContent = 'COPY EMAIL';
        }, 1600);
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
