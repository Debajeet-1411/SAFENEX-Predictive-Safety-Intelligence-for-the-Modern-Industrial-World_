import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FactoryLoader } from '../loaders/FactoryLoader.js';

export class FactoryViewer {
  /**
   * Initializes the FactoryViewer instance.
   * @param {Object} options - { container: HTMLElement, showHelpers: boolean, ... }
   */
  constructor(options = {}) {
    this.container = options.container;
    if (!this.container) {
      throw new Error('FactoryViewer requires a container DOM element.');
    }

    this.showHelpersFlag = options.showHelpers !== undefined ? options.showHelpers : true;
    this.animationFrameId = null;
    this.model = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.markerCallbacks = [];

    // Initialize core structural groups for future extensibility
    this.modelGroup = new THREE.Group();
    this.modelGroup.name = 'FactoryModelGroup';
    this.sensorGroup = new THREE.Group();
    this.sensorGroup.name = 'IoTSensorGroup';
    this.markerGroup = new THREE.Group();
    this.markerGroup.name = 'MarkerOverlayGroup';
    this.animatedMachines = [];

    this.init();
  }

  /**
   * Initialize Three.js Scene, Camera, Renderer, Lighting, Controls, and Helpers
   */
  init() {
    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050508);
    this.scene.add(this.modelGroup);
    this.scene.add(this.sensorGroup);
    this.scene.add(this.markerGroup);

    // 2. Camera setup
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(60, width / Math.max(1, height), 0.1, 5000);
    this.camera.position.set(150, 120, 200);

    // 3. WebGLRenderer setup with specific quality attributes
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    this.container.appendChild(this.renderer.domElement);

    // 4. Controls setup
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02; // Prevent camera from going under ground

    // 5. Lighting setup
    this.setupLighting();

    // 6. Helpers setup
    this.setupHelpers();

    // 7. Event listeners & ResizeObserver
    this.onResize = this.onResize.bind(this);
    window.addEventListener('resize', this.onResize);
    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(this.container);

    // Bind animation loop
    this.animate = this.animate.bind(this);
  }

  /**
   * Configures Ambient, Directional, and Hemisphere lights for vibrant, balanced visibility
   */
  setupLighting() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    this.scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334455, 0.6);
    hemiLight.position.set(0, 300, 0);
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
    dirLight.position.set(180, 350, 180);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 1000;
    dirLight.shadow.bias = -0.0005;
    const d = 300;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);
  }

  /**
   * Configures GridHelper and AxesHelper
   */
  setupHelpers() {
    this.gridHelper = new THREE.GridHelper(600, 60, 0x06b6d4, 0x1e293b);
    this.gridHelper.position.y = 0;
    this.axesHelper = new THREE.AxesHelper(120);
    this.axesHelper.position.y = 0.1;

    if (this.showHelpersFlag) {
      this.scene.add(this.gridHelper);
      this.scene.add(this.axesHelper);
    }
  }

  /**
   * Dynamically toggles helpers on or off
   * @param {boolean} show - whether to display helpers
   */
  setShowHelpers(show) {
    this.showHelpersFlag = show;
    if (show) {
      if (!this.scene.children.includes(this.gridHelper)) this.scene.add(this.gridHelper);
      if (!this.scene.children.includes(this.axesHelper)) this.scene.add(this.axesHelper);
    } else {
      this.scene.remove(this.gridHelper);
      this.scene.remove(this.axesHelper);
    }
  }

  /**
   * Creates and attaches DOM overlay for loading indicator
   */
  createLoadingOverlay() {
    this.removeLoadingOverlay();
    const overlay = document.createElement('div');
    overlay.className = 'viewer-loading-overlay';
    overlay.id = 'factory-viewer-overlay';
    overlay.innerHTML = `
      <div class="viewer-spinner"></div>
      <div class="viewer-loading-text">Loading Factory Digital Twin...</div>
      <div class="viewer-loading-percentage" id="viewer-load-percentage">0%</div>
      <div class="viewer-loading-sub">Resolving high-fidelity 3D assets & textures...</div>
    `;
    this.container.appendChild(overlay);
    this.loadingOverlay = overlay;
  }

  /**
   * Updates progress bar percentage
   */
  updateLoadingProgress(percent) {
    const el = this.container.querySelector('#viewer-load-percentage');
    if (el) {
      el.textContent = percent < 0 ? 'Loading...' : `${Math.round(percent)}%`;
    }
  }

  /**
   * Removes loading overlay smoothly
   */
  removeLoadingOverlay() {
    const existing = this.container.querySelector('#factory-viewer-overlay');
    if (existing) {
      existing.classList.add('hidden');
      setTimeout(() => {
        if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      }, 450);
    }
  }

  /**
   * Displays centered error message overlay if asset fails to load
   */
  showError(message, details = '') {
    this.removeLoadingOverlay();
    const errDiv = document.createElement('div');
    errDiv.className = 'viewer-error-overlay';
    errDiv.innerHTML = `
      <svg class="viewer-error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
      </svg>
      <div class="viewer-error-title">Factory model failed to load.</div>
      ${details ? `<div class="viewer-error-details">${details}</div>` : ''}
    `;
    this.container.appendChild(errDiv);
  }

  /**
   * Loads the 3D Factory model and centers it
   */
  async load(options = {}) {
    this.createLoadingOverlay();
    this.startAnimationLoop();

    try {
      const model = await FactoryLoader.load({
        ...options,
        onProgress: (percent) => this.updateLoadingProgress(percent)
      });

      this.model = model;
      this.modelGroup.add(model);
      this.centerAndFitModel(model);
      this.removeLoadingOverlay();
      return model;
    } catch (error) {
      console.warn('FactoryViewer load warning: CAD OBJ asset unreached or omitted, rendering 3D Procedural Industrial Twin fallback:', error);
      const proceduralModel = this.createProceduralFactory();
      this.model = proceduralModel;
      this.modelGroup.add(proceduralModel);
      this.centerAndFitModel(proceduralModel);
      this.removeLoadingOverlay();
      return proceduralModel;
    }
  }

  /**
   * Generates a sleek procedural 3D Industrial Complex Digital Twin
   * @returns {THREE.Group}
   */
  createProceduralFactory() {
    const factoryGroup = new THREE.Group();
    factoryGroup.name = 'ProceduralFactoryComplex';

    // Base Floor Slab
    const floorGeom = new THREE.BoxGeometry(240, 2, 180);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8, metalness: 0.2 });
    const floor = new THREE.Mesh(floorGeom, floorMat);
    floor.position.set(0, -1, 0);
    floor.receiveShadow = true;
    factoryGroup.add(floor);

    // 20 Industrial Bay Structures (representing Z1 to Z20)
    const bayCountX = 5;
    const bayCountZ = 4;
    const spacingX = 42;
    const spacingZ = 38;
    const startX = -((bayCountX - 1) * spacingX) / 2;
    const startZ = -((bayCountZ - 1) * spacingZ) / 2;

    const colors = [0x00d2ff, 0x3b82f6, 0x10b981, 0xf59e0b, 0xef4444, 0x8b5cf6];

    for (let r = 0; r < bayCountZ; r++) {
      for (let c = 0; c < bayCountX; c++) {
        const idx = r * bayCountX + c;
        const x = startX + c * spacingX;
        const z = startZ + r * spacingZ;

        // Main Plant Structure
        const h = 15 + ((idx * 7) % 25);
        const w = 22;
        const d = 20;

        const bGeom = new THREE.BoxGeometry(w, h, d);
        const bMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.4,
          metalness: 0.6,
          wireframe: false
        });
        const building = new THREE.Mesh(bGeom, bMat);
        building.position.set(x, h / 2, z);
        building.castShadow = true;
        building.receiveShadow = true;
        factoryGroup.add(building);

        // Glowing Structural Top Trim / Gas Sensor Cap
        const capColor = colors[idx % colors.length];
        const capGeom = new THREE.BoxGeometry(w + 1, 1.5, d + 1);
        const capMat = new THREE.MeshStandardMaterial({
          color: capColor,
          emissive: capColor,
          emissiveIntensity: 0.5,
          roughness: 0.2
        });
        const cap = new THREE.Mesh(capGeom, capMat);
        cap.position.set(x, h + 0.75, z);
        factoryGroup.add(cap);

        // Cylindrical Storage Tanks / Exhaust Chimneys for select bays
        if (idx % 3 === 0) {
          const tankGeom = new THREE.CylinderGeometry(4, 4, h + 10, 16);
          const tankMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
          const tank = new THREE.Mesh(tankGeom, tankMat);
          tank.position.set(x + 15, (h + 10) / 2, z);
          tank.castShadow = true;
          factoryGroup.add(tank);
        }
      }
    }

    return factoryGroup;
  }

  /**
   * Automatically computes bounding box & sphere, centers model, and fits camera
   * @param {THREE.Object3D} object 
   */
  centerAndFitModel(object) {
    // 1. Compute exact bounding box
    const box = new THREE.Box3().setFromObject(object);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    // Center model around (0, 0, 0) on X and Z, and rest base at Y=0
    object.position.x -= center.x;
    object.position.z -= center.z;
    object.position.y -= box.min.y;

    // 2. Recompute bounding sphere after repositioning
    const newBox = new THREE.Box3().setFromObject(object);
    const newCenter = newBox.getCenter(new THREE.Vector3());
    const sphere = newBox.getBoundingSphere(new THREE.Sphere());

    // 3. Fit camera cleanly around bounding sphere
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    let distance = sphere.radius / Math.sin(fov / 2);
    distance *= 1.4; // Framing safety margin

    this.controls.target.copy(newCenter);
    this.camera.position.set(
      newCenter.x + distance * 0.55,
      newCenter.y + distance * 0.45,
      newCenter.z + distance * 0.75
    );

    this.camera.near = Math.max(0.1, distance / 200);
    this.camera.far = distance * 100;
    this.camera.updateProjectionMatrix();

    // 4. Update OrbitControls constraints
    this.controls.minDistance = Math.max(2, sphere.radius * 0.08);
    this.controls.maxDistance = distance * 3.5;
    this.controls.update();

    // 5. Align GridHelper size dynamically to match factory scale
    if (this.gridHelper) {
      const gridScale = Math.max(size.x, size.z) * 1.8;
      this.scene.remove(this.gridHelper);
      this.gridHelper = new THREE.GridHelper(gridScale, 50, 0x06b6d4, 0x1e293b);
      this.gridHelper.position.y = 0;
      if (this.showHelpersFlag) this.scene.add(this.gridHelper);
    }
  }

  /**
   * Handles container resize dynamically
   */
  onResize() {
    if (!this.container || !this.renderer) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width === 0 || height === 0) return;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  /**
   * Starts requestAnimationFrame loop
   */
  startAnimationLoop() {
    if (!this.animationFrameId) {
      this.animate();
    }
  }

  /**
   * Continuous rendering animation loop
   */
  animate() {
    this.animationFrameId = requestAnimationFrame(this.animate);
    this.controls.update();

    // Run updates on any registered animated machinery or sensor beacons
    if (this.animatedMachines.length > 0) {
      const now = performance.now() * 0.001;
      this.animatedMachines.forEach(machine => {
        if (typeof machine.update === 'function') machine.update(now);
      });
    }

    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Future Extensibility Hooks: Add interactive IoT sensor beacon
   */
  addIoTSensorMarker(id, position, telemetry = {}) {
    const geom = new THREE.SphereGeometry(1.8, 16, 16);
    const color = telemetry.isDangerous ? 0xf43f5e : (telemetry.isWarning ? 0xf59e0b : 0x10b981);
    const mat = new THREE.MeshStandardMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: 0.6,
      roughness: 0.2
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(position.x, position.y, position.z);
    mesh.userData = { id, type: 'IoTSensor', ...telemetry };
    this.sensorGroup.add(mesh);
    return mesh;
  }

  /**
   * Complete destruction and resource cleanup
   */
  destroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    window.removeEventListener('resize', this.onResize);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }

    // Dispose all objects in scene
    this.scene.traverse((child) => {
      if (child.isMesh) {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach(m => {
            if (m.map) m.map.dispose();
            if (m.normalMap) m.normalMap.dispose();
            m.dispose();
          });
        }
      }
    });

    if (this.renderer && this.renderer.domElement) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
  }
}
