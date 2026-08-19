import { initAnimations } from '../animations.js';
/**
 * nurse/dashboard.js — Nurse Dashboard Logic (Timeline of Documents)
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { queryCollection } from '../api.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'nurse' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  document.getElementById('sidebar-username').textContent = userData?.displayName || 'Nurse';
  
  document.getElementById('logout-btn').addEventListener('click', async () => { 
    await logout(); 
    window.location.replace('/index.html'); 
  });

  // Initialize interactive pulse points for the small body map
  setupBodyMapInteractions();

  await loadPatientVitals();

  // Initialize animations & role theme
  initAnimations('nurse');
}

function setupBodyMapInteractions() {
  const points = document.querySelectorAll('.pulse-point');
  points.forEach(pt => {
    pt.addEventListener('mouseenter', () => {
      const label = pt.querySelector('.problem-label');
      if (label) {
        label.style.opacity = '1';
        label.style.zIndex = '10';
        pt.style.transform = 'translate(-50%, -50%) scale(1.5)';
      }
    });
    pt.addEventListener('mouseleave', () => {
      const label = pt.querySelector('.problem-label');
      if (label) {
        label.style.opacity = '0.8';
        label.style.zIndex = '1';
        pt.style.transform = 'translate(-50%, -50%) scale(1)';
      }
    });
  });
}

async function loadPatientVitals() {
  try {
    const vitals = await queryCollection('vitals', {
      filters: [{ field: 'patientId', op: '==', value: 'mock-patient-1' }],
      orderField: 'recordedAt',
      orderDir: 'desc',
      limitCount: 1
    });
    
    if (vitals.length > 0) {
      const v = vitals[0];
      const hrEl = document.getElementById('nurse-hr');
      const bpEl = document.getElementById('nurse-bp');
      const o2El = document.getElementById('nurse-o2');
      
      if (hrEl) hrEl.innerHTML = `${v.hr} <span style="font-size:0.8rem; font-weight:normal;">bpm</span>`;
      if (bpEl) bpEl.innerHTML = `${v.bp} <span style="font-size:0.8rem; font-weight:normal;">mmHg</span>`;
      if (o2El) o2El.innerHTML = `${v.o2} <span style="font-size:0.8rem; font-weight:normal;">%</span>`;
    }
  } catch (err) {
    console.error('Failed to load vitals:', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
