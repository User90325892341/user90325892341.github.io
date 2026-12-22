/**
 * Dhilan Saluja
 * Interactive Orbital Gravity & Live Topographic Contour Field + Page Controls
 */

(function () {
  'use strict';

  /* ========================================================================
     1. LIVE INTERACTIVE PHYSICS CANVAS (Keplerian Orbits + Warped Contours)
     ======================================================================== */
  const canvas = document.getElementById('field-canvas');
  const hero = document.getElementById('top');
  const countEl = document.getElementById('orbit-count');
  const resetBtn = document.getElementById('reset-sim');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (canvas && hero) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = { x: -9999, y: -9999, active: false };
    let bodies = [];
    const G = 4200;

    function centerPoint() {
      return { x: width * 0.68, y: height * 0.42 };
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

      if (bodies.length > 20) {
        bodies.shift();
      }
      syncCount();
    }

    function syncCount() {
      if (countEl) {
        countEl.textContent = `ORBITS: ${bodies.length}`;
      }
    }

    function resize() {
      const rect = hero.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (bodies.length === 0) {
        spawnDefaultOrbits();
      }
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
              const pull = (1 - dp / 220);
              dy += ((baseY - pointer.y) * 0.24) * pull * pull;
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
      const ringRadii = [28, 62, 110];
      ringRadii.forEach((rad, idx) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, rad, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 0 ? 'rgba(200, 255, 0, 0.7)' : 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = idx === 0 ? 1.5 : 1;
        ctx.stroke();
      });

      // Crosshair at core
      ctx.strokeStyle = 'rgba(200, 255, 0, 0.8)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(c.x - 10, c.y);
      ctx.lineTo(c.x + 10, c.y);
      ctx.moveTo(c.x, c.y - 10);
      ctx.lineTo(c.x, c.y + 10);
      ctx.stroke();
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
      if (!reducedMotion) {
        stepOrbits();
      }
      drawOrbits();
      if (!reducedMotion) {
        requestAnimationFrame(render);
      }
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
      launchOrbitAt(e.clientX - rect.left, e.clientY - rect.top);
      if (reducedMotion) render(0);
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
     2. FULL-WIDTH INDEX ROW TOGGLES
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
     3. COPY EMAIL BUTTON & YEAR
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
