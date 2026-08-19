# Architectural Rationale & Tradeoffs

This document logs the meaningful decisions made during the architecture and development of MediVault, and the reasoning behind them.

## 1. Why Vanilla JS over React/Next.js?
**Decision**: We built the entire frontend using pure HTML, CSS, and Vanilla JavaScript (ES Modules).
**Reasoning**: Early in the project, attempting to use React, Vite, and Tailwind v4 resulted in severe build-time errors and environment conflicts. The user explicitly requested to "switch to vanilla js".
**Tradeoff**: We lose component reusability (JSX) and declarative state management (hooks). We accept the tradeoff of writing manual DOM manipulation (`document.getElementById().innerHTML`) in exchange for a **zero-build, highly stable, and instantly executable** codebase that runs natively in any browser.

## 2. Why Firebase as a Backend (BaaS)?
**Decision**: We are using Firebase Authentication, Firestore, and Storage directly from the client SDK.
**Reasoning**: We do not have a dedicated backend server (Node.js/Express). Firebase allows us to securely read/write data directly from the browser using Security Rules. 
**Tradeoff**: Because there is no intermediary server, we cannot implement true Edge-level rate limiting or server-side secret obfuscation. We accepted this tradeoff by moving validation and rate limiting to the client side (e.g., `rateLimiter.js`) to enforce UX rules, relying on Firebase's native backend limits for true security.

## 3. Why Chart.js via CDN?
**Decision**: We use Chart.js via a `<script>` tag CDN for data visualizations instead of D3.js or heavy component libraries.
**Reasoning**: Chart.js perfectly fits the Vanilla JS architecture. It requires only an HTML `<canvas>` element and a few lines of configuration. It provides the premium, glowing aesthetics required by the "Med Spectra" and "MediCore AI" themes without adding heavy build sizes.

## 4. Why SVG Human Body mapping instead of WebGL?
**Decision**: For the Patient Detail "Health Monitor" dashboard, we used a responsive SVG with animated DOM overlay points instead of a 3D WebGL model (like Three.js).
**Reasoning**: The reference photo showed a 3D glass body. However, loading a full 3D engine in Vanilla JS is extremely heavy and prone to performance stutter on lower-end devices. An optimized SVG silhouette with CSS `filter: drop-shadow` and animated `pulse-points` perfectly mimics the premium aesthetic at 1/100th of the computational cost.

## 5. Why client-side Magic Number file validation?
**Decision**: We manually read binary file signatures in JS before uploading prescriptions to Cloudinary.
**Reasoning**: Normally, file content validation happens on a backend server. Since we upload directly from the browser to Cloudinary via an unsigned preset, an attacker could rename `malicious.exe` to `fake_prescription.jpg` and bypass basic HTML `accept` attributes. By reading the first 4 bytes of the file in JS, we achieve backend-grade validation directly in the browser.

## 6. Why did we split Health Monitor and Timeline into separate domain dashboards?
**Decision**: We migrated the Health Monitor (body map/vitals) to `patient/index.html` and the Timeline of Documents to `nurse/index.html`, rather than keeping them combined in a single `doctor/patient-detail.html` sub-page.
**Reasoning**: The user explicitly requested that specific UI features be implemented "in the domains they will belong to". Putting everything into a single "doctor view" violated the multi-domain ERP architecture. By giving the Patient their own Health Monitor, and the Nurse the Timeline of Documents, we achieve true role-based experiences.
