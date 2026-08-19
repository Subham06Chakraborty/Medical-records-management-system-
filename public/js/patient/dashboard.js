import { initRouteGuard } from '../router.js';
import { initAnimations } from '../animations.js';
import { queryCollection } from '../api.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'patient' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  // Populate patient profile
  document.getElementById('profile-name').textContent = userData.name || 'Patient';
  document.getElementById('profile-meta').textContent = `${userData.email || ''}`;
  document.getElementById('profile-id').textContent = currentUser.uid.substring(0, 8);
  document.getElementById('patient-id').textContent = `ID: ${currentUser.uid.substring(0, 8)}`;
  
  // Set random blood type for demo
  const bloodTypes = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];
  document.getElementById('profile-blood').textContent = bloodTypes[Math.floor(Math.random() * bloodTypes.length)];

  if (window.Chart) {
    loadRealVitals().then(renderVitalsCharts).catch(e => console.error(e));
  } else {
    setTimeout(() => loadRealVitals().then(renderVitalsCharts).catch(e => console.error(e)), 500);
  }

  // Initialize interactive pulse points
  setupBodyMapInteractions();

  initAnimations('patient');
}

async function loadRealVitals() {
  const vitals = await queryCollection('vitals', {
    filters: [{ field: 'patientId', op: '==', value: 'mock-patient-1' }], // Use mock for demo
    orderField: 'recordedAt',
    orderDir: 'desc',
    limitCount: 7
  });
  return vitals.reverse();
}

function renderVitalsCharts(vitalsData = []) {
  Chart.defaults.color = 'rgba(255, 255, 255, 0.5)';
  Chart.defaults.font.family = "'Inter', sans-serif";

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    scales: { x: { display: false }, y: { display: false, min: 0 } },
    elements: { point: { radius: 0 }, line: { tension: 0.4, borderWidth: 2 } }
  };

  const hasData = vitalsData && vitalsData.length > 0;
  const latest = hasData ? vitalsData[vitalsData.length - 1] : { weight: 165, temp: 98.4, hr: 85, bp: '123/83', o2: 98 };

  const weightData = hasData ? vitalsData.map(v => v.weight || 0) : [160, 162, 161, 164, 163, 165, 165];
  const tempData = hasData ? vitalsData.map(v => v.temp || 0) : [98.6, 98.4, 99.1, 98.5, 98.4, 98.2, 98.4];
  const hrData = hasData ? vitalsData.map(v => v.hr || 0) : [75, 78, 82, 85, 90, 88, 85];
  const o2Data = hasData ? vitalsData.map(v => v.o2 || 0) : [99, 99, 98, 97, 98, 99, 98];
  const labels = [1,2,3,4,5,6,7].slice(0, Math.max(7, weightData.length));

  // Weight Chart
  new Chart(document.getElementById('chart-weight').getContext('2d'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{ data: weightData, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2 }]
    },
    options: { ...commonOptions, scales: { x: { display: false }, y: { display: false, min: 100 } } }
  });
  document.getElementById('val-weight').innerHTML = `${latest.weight} <span class="vital-unit">lbs</span>`;

  // Temp Chart
  new Chart(document.getElementById('chart-temp').getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [{ data: tempData, borderColor: '#10b981' }]
    },
    options: { ...commonOptions, scales: { x: { display: false }, y: { display: false, min: 95 } } }
  });
  document.getElementById('val-temp').innerHTML = `${latest.temp} <span class="vital-unit">°F</span>`;

  // Heart Rate
  new Chart(document.getElementById('chart-hr').getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [{ data: hrData, borderColor: '#ef4444' }]
    },
    options: { ...commonOptions, scales: { x: { display: false }, y: { display: false, min: 50 } } }
  });
  document.getElementById('val-hr').innerHTML = `${latest.hr} <span class="vital-unit">bpm</span>`;

  // BP
  new Chart(document.getElementById('chart-bp').getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [{ data: [110, 115, 118, 120, 125, 122, 123], borderColor: '#3b82f6' }]
    },
    options: { ...commonOptions, scales: { x: { display: false }, y: { display: false, min: 80 } } }
  });
  document.getElementById('val-bp').innerHTML = `${latest.bp} <span class="vital-unit">mmHg</span>`;

  // O2
  new Chart(document.getElementById('chart-o2').getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [{ data: o2Data, borderColor: '#10b981' }]
    },
    options: { ...commonOptions, scales: { x: { display: false }, y: { display: false, min: 85 } } }
  });
  document.getElementById('val-o2').innerHTML = `${latest.o2} <span class="vital-unit">%</span>`;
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

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
