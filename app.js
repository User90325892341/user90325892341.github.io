/**
 * Dhilan Saluja — Personal Monograph Interactions
 * Zero dependencies, clean progressive enhancement.
 */

(function () {
  'use strict';

  /* 1. Survey / Observatory Theme Switcher */
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');

  function syncThemeAria() {
    if (!themeBtn) return;
    const isObservatory = root.getAttribute('data-theme') === 'observatory';
    themeBtn.setAttribute('aria-pressed', String(isObservatory));
  }

  if (themeBtn) {
    syncThemeAria();
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'observatory' ? 'survey' : 'observatory';
      root.setAttribute('data-theme', next);
      syncThemeAria();
      try {
        localStorage.setItem('ds-theme', next);
      } catch (e) {}
    });
  }

  /* 2. Live Dallas Local Time Readout */
  const clockEl = document.getElementById('dallas-clock');
  function updateClock() {
    if (!clockEl) return;
    try {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Chicago',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZoneName: 'short'
      }).format(now);
      clockEl.textContent = `DALLAS · ${formatted}`;
    } catch (e) {
      clockEl.textContent = 'DALLAS, TX';
    }
  }
  updateClock();
  setInterval(updateClock, 30000);

  /* 3. Interactive Earth-to-Orbit Altitude Instrument */
  const scaleNodes = Array.from(document.querySelectorAll('.scale-node'));
  const diagrams = Array.from(document.querySelectorAll('.schematic-svg'));
  const codeEl = document.getElementById('diagram-code');
  const captionEl = document.getElementById('diagram-caption');
  const jumpEl = document.getElementById('diagram-jump');

  function activateStratum(node) {
    const target = node.dataset.target;
    scaleNodes.forEach((btn) => {
      const active = btn === node;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    diagrams.forEach((svg) => {
      svg.classList.toggle('is-active', svg.dataset.diagram === target);
    });

    if (codeEl && node.dataset.code) codeEl.textContent = node.dataset.code;
    if (captionEl && node.dataset.caption) captionEl.textContent = node.dataset.caption;
    if (jumpEl && node.dataset.href) jumpEl.setAttribute('href', node.dataset.href);
  }

  scaleNodes.forEach((node, index) => {
    node.addEventListener('click', () => activateStratum(node));
    node.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        const next = scaleNodes[(index + 1) % scaleNodes.length];
        next.focus();
        activateStratum(next);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = scaleNodes[(index - 1 + scaleNodes.length) % scaleNodes.length];
        prev.focus();
        activateStratum(prev);
      }
    });
  });

  /* 4. Dossier Category Filter */
  const filterChips = Array.from(document.querySelectorAll('.filter-chip'));
  const dossierCards = Array.from(document.querySelectorAll('.dossier-card'));

  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const category = chip.dataset.filter;
      filterChips.forEach((c) => c.classList.toggle('is-active', c === chip));
      dossierCards.forEach((card) => {
        const show = category === 'all' || card.dataset.category === category;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  /* 5. Expandable Field Notes inside Dossiers */
  const noteToggles = Array.from(document.querySelectorAll('.notes-toggle'));
  noteToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const panelId = toggle.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;

      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      const nextExpanded = !expanded;
      toggle.setAttribute('aria-expanded', String(nextExpanded));
      panel.hidden = !nextExpanded;

      const span = toggle.querySelector('span');
      if (span) {
        span.textContent = nextExpanded
          ? span.textContent.replace(/^\+/, '−')
          : span.textContent.replace(/^−/, '+');
      }
    });
  });

  /* 6. Copy Email Button */
  const copyBtn = document.getElementById('copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || '';
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        copyBtn.textContent = 'Copied';
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1800);
      } catch (e) {
        window.location.href = `mailto:${email}`;
      }
    });
  }

  /* 7. Scroll-Spy Navigation + Entrance Reveals */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  const navLinks = Array.from(document.querySelectorAll('.site-nav a[data-nav]'));
  const observedSections = navLinks
    .map((link) => document.getElementById(link.dataset.nav))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-current', link.dataset.nav === id);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    observedSections.forEach((sec) => navObs.observe(sec));
  }

  /* 8. Footer Year */
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
