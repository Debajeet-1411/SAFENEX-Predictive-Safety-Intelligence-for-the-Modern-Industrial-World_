import { FactoryViewer } from './viewer/FactoryViewer.js';
import { FactoryLoader } from './loaders/FactoryLoader.js';

// Expose globally for browser console inspection & extensibility
window.FactoryViewer = FactoryViewer;
window.FactoryLoader = FactoryLoader;

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('viewer');
  if (!container) return;

  // If container is hidden because React SPA is active on root, only initialize if standalone mode is requested or if viewer is visible
  const isStandalone = window.location.pathname.includes('viewer.html') || 
                       window.location.search.includes('standalone=true') || 
                       container.style.display !== 'none';

  if (isStandalone) {
    initStandaloneViewer(container);
  }
});

function initStandaloneViewer(container) {
  const viewer = new FactoryViewer({
    container: container,
    showHelpers: true
  });

  window.viewer = viewer;

  // Create helper toggle HUD button
  const hud = document.createElement('div');
  hud.className = 'viewer-hud';
  hud.innerHTML = `
    <button id="toggle-helpers-btn" class="viewer-hud-btn active">Grid & Axes: ON</button>
    <button id="reset-cam-btn" class="viewer-hud-btn">Reset Camera</button>
  `;
  container.appendChild(hud);

  const toggleBtn = hud.querySelector('#toggle-helpers-btn');
  toggleBtn.addEventListener('click', () => {
    const newState = !viewer.showHelpersFlag;
    viewer.setShowHelpers(newState);
    toggleBtn.textContent = `Grid & Axes: ${newState ? 'ON' : 'OFF'}`;
    toggleBtn.classList.toggle('active', newState);
  });

  const resetBtn = hud.querySelector('#reset-cam-btn');
  resetBtn.addEventListener('click', () => {
    if (viewer.model) viewer.centerAndFitModel(viewer.model);
  });

  viewer.load();
}
