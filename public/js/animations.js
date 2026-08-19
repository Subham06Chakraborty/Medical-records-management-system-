/**
 * ============================================================
 * animations.js — MediVault Premium Animation Engine
 * ============================================================
 * Drives: animated counters, scroll reveal, ripple effects,
 * page transitions, role theming, and more.
 *
 * Usage: import './animations.js' in any dashboard JS file.
 * ============================================================
 */

/* ── 1. Role Body Class ─────────────────────────────────── */

/**
 * Apply the role-specific CSS class to <body>.
 * This triggers the role accent color theme.
 * @param {string} role
 */
export function applyRoleTheme(role) {
  if (!role) return;
  document.body.classList.add(`role-${role}`);
}

/* ── 2. Animated Counter ────────────────────────────────── */

/**
 * Animate a number counting up from 0 to `target`.
 * @param {HTMLElement} el  - The element whose textContent to update
 * @param {number}      target - Final value
 * @param {number}      duration - ms (default 1200)
 * @param {string}      prefix - e.g. "₹" or ""
 * @param {string}      suffix - e.g. "+" or ""
 */
export function animateCounter(el, target, duration = 1200, prefix = '', suffix = '') {
  if (!el || isNaN(target)) return;
  const start     = performance.now();
  const startVal  = 0;
  const isDecimal = !Number.isInteger(target);

  const ease = t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t; // ease-in-out quad

  function update(now) {
    const elapsed  = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const current  = startVal + (target - startVal) * ease(progress);
    el.textContent = prefix + (isDecimal ? current.toFixed(1) : Math.floor(current)) + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      el.textContent = prefix + target + suffix;
      el.classList.add('counting');
      setTimeout(() => el.classList.remove('counting'), 400);
    }
  }

  requestAnimationFrame(update);
}

/**
 * Find all elements with [data-count] and animate them when visible.
 */
export function initCounters() {
  const counters = document.querySelectorAll('.stat-value[data-count]');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el     = entry.target;
      const target = parseFloat(el.dataset.count);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      animateCounter(el, target, 1200, prefix, suffix);
      observer.unobserve(el);
    });
  }, { threshold: 0.3 });

  counters.forEach(el => observer.observe(el));
}

/* ── 3. Scroll Reveal ───────────────────────────────────── */

/**
 * Add scroll-triggered reveal animation to elements with class .reveal
 */
export function initScrollReveal() {
  const reveals = document.querySelectorAll('.reveal');
  if (!reveals.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add('revealed'), i * 60);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  reveals.forEach(el => observer.observe(el));
}

/* ── 4. Ripple Effect on Buttons ────────────────────────── */

/**
 * Add ripple click effect to all .btn elements.
 */
export function initRipples() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn, .sidebar-link, .role-card');
    if (!btn) return;

    const rect   = btn.getBoundingClientRect();
    const size   = Math.max(rect.width, rect.height) * 2;
    const x      = e.clientX - rect.left - size / 2;
    const y      = e.clientY - rect.top  - size / 2;

    const ripple = document.createElement('span');
    ripple.style.cssText = `
      position: absolute;
      width: ${size}px;
      height: ${size}px;
      left: ${x}px;
      top: ${y}px;
      background: rgba(255,255,255,0.15);
      border-radius: 50%;
      transform: scale(0);
      animation: rippleAnim 0.55s ease-out forwards;
      pointer-events: none;
      z-index: 10;
    `;

    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });

  // Inject the ripple keyframe once
  if (!document.getElementById('ripple-style')) {
    const style = document.createElement('style');
    style.id = 'ripple-style';
    style.textContent = `
      @keyframes rippleAnim {
        to { transform: scale(1); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
}

/* ── 5. Page Transition ─────────────────────────────────── */

/**
 * Wrap link clicks in a smooth page fade-out transition.
 */
export function initPageTransitions() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href');
    // Skip external, anchor, JS links
    if (!href || href.startsWith('http') || href.startsWith('#') || href.startsWith('javascript')) return;
    // Skip if modifier key held (Ctrl/Cmd/Shift click for new tabs)
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    // Skip if link explicitly asks for new tab
    if (link.getAttribute('target') === '_blank') return;

    e.preventDefault();
    document.body.classList.add('transitioning');

    setTimeout(() => {
      // Use link.href (the browser-resolved absolute URL) instead of the raw attribute.
      // This prevents 404s when the current URL lacks a trailing slash (e.g. /doctor instead of /doctor/)
      window.location.href = link.href;
    }, 250);
  });
}

/* ── 6. Sidebar Toggle Animation ────────────────────────── */

export function initSidebarToggle() {
  const toggle  = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('app-sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  const shell   = document.getElementById('app-shell');

  if (!toggle || !sidebar) return;

  toggle.addEventListener('click', () => {
    shell?.classList.toggle('sidebar-open');
    sidebar.classList.toggle('mobile-open');
    overlay?.classList.toggle('visible');
  });

  overlay?.addEventListener('click', () => {
    shell?.classList.remove('sidebar-open');
    sidebar.classList.remove('mobile-open');
    overlay.classList.remove('visible');
  });
}

/* ── 7. Typing Effect for Subtitles ─────────────────────── */

/**
 * Animate a typewriter effect on an element.
 * @param {HTMLElement} el
 * @param {string}      text
 * @param {number}      speed - ms per character
 */
export function typeWriter(el, text, speed = 28) {
  if (!el) return;
  el.textContent = '';
  let i = 0;
  const interval = setInterval(() => {
    el.textContent += text[i++];
    if (i >= text.length) clearInterval(interval);
  }, speed);
}

/**
 * Inject the new global aesthetic effects into existing dashboards.
 */
export function initPremiumEffects() {
  document.querySelectorAll('.card, .stat-card, .btn').forEach(el => {
    el.classList.add('hover-lift-glow');
  });
  
  const mainContent = document.querySelector('.main-content');
  if (mainContent) {
    mainContent.classList.add('page-transition-fade');
  }
}

/* ── 8. Auto-Init Everything ─────────────────────────────── */

/**
 * Initialize all animation systems.
 * Call this at the bottom of any dashboard JS:
 *   import { initAnimations } from '../animations.js';
 *   initAnimations('admin');
 *
 * @param {string} role - e.g. 'admin', 'pharmacy', 'lab' etc.
 */
export function initAnimations(role) {
  // Apply role color theme
  applyRoleTheme(role);

  // Wait for DOM to settle
  requestAnimationFrame(() => {
    initCounters();
    initScrollReveal();
    initRipples();
    initPageTransitions();
    initSidebarToggle();
    initPremiumEffects();
  });
}
