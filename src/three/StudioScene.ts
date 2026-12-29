import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  buildLogoAssembly,
  type BackFinishMode,
  type BuiltEmblemAssembly,
} from './emblemBuilder';
import type { ProcessedLogoBundle } from './logoProcessor';

export type CutoutMode = 'emblem' | 'full';
export type MotionMode = 'spin' | 'sway' | 'paused';
export type BackdropTheme = 'obsidian' | 'navy' | 'light';

export interface StudioSceneConfig {
  cutoutMode: CutoutMode;
  motionMode: MotionMode;
  spinSpeed: number;
  depthScale: number;
  explodeLayers: boolean;
  backFinish: BackFinishMode;
  backdrop: BackdropTheme;
}

const BACKDROP_PALETTES: Record<
  BackdropTheme,
  {
    bg: number;
    fog: number;
    plinthColor: number;
    ringColor: number;
    shadowOpacity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
  }
> = {
  obsidian: {
    bg: 0x070b14,
    fog: 0x070b14,
    plinthColor: 0x0d1526,
    ringColor: 0x1e40af,
    shadowOpacity: 0.48,
    hemiSky: 0xaad4ff,
    hemiGround: 0x0b1730,
    hemiIntensity: 0.72,
  },
  navy: {
    bg: 0x07152e,
    fog: 0x07152e,
    plinthColor: 0x0c2147,
    ringColor: 0x38bdf8,
    shadowOpacity: 0.44,
    hemiSky: 0xc2e2ff,
    hemiGround: 0x0b2447,
    hemiIntensity: 0.8,
  },
  light: {
    bg: 0xf2f5fa,
    fog: 0xf2f5fa,
    plinthColor: 0xdce5f0,
    ringColor: 0x1d4ed8,
    shadowOpacity: 0.34,
    hemiSky: 0xffffff,
    hemiGround: 0x1e3a5f,
    hemiIntensity: 0.46,
  },
};

// Reusable math objects outside animation loop (zero GC in tick)
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3(0, 0.05, 0);

function detectSoftwareWebGL(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class StudioScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private envTex: THREE.Texture;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private frontFillLight: THREE.DirectionalLight;
  private rimBlueLight: THREE.DirectionalLight;
  private rimGreenLight: THREE.DirectionalLight;

  private pivotGroup: THREE.Group;
  private stageGroup: THREE.Group;
  private contactShadowMesh: THREE.Mesh;
  private contactShadowMat: THREE.MeshBasicMaterial;
  private plinthRingMesh: THREE.Mesh;
  private plinthRingMat: THREE.MeshStandardMaterial;

  private emblemAssembly: BuiltEmblemAssembly | null = null;
  private fullAssembly: BuiltEmblemAssembly | null = null;
  private activeAssembly: BuiltEmblemAssembly | null = null;

  private config: StudioSceneConfig;
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;

  // Smoothly damped runtime parameters
  private currentDepth = 1.0;
  private currentExplode = 0.0;
  private currentSpinVelocity = 0.72;
  private spinAngle = 0;
  private swayPhase = 0;
  private userDragging = false;
  private cameraTransitionActive = false;
  private desiredCamPos = new THREE.Vector3(0, 0.25, 6.2);

  private disposableExtras: Array<{ dispose: () => void }> = [];

  constructor(
    container: HTMLElement,
    bundle: ProcessedLogoBundle,
    initialConfig: StudioSceneConfig
  ) {
    this.container = container;
    this.config = { ...initialConfig };
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Renderer with modern PBR color pipeline & software-WebGL guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // WebGL context safety handlers
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLost,
      false
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
      false
    );

    // 2. Scene, Fog & Mandatory RoomEnvironment IBL
    const palette = BACKDROP_PALETTES[initialConfig.backdrop];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(palette.bg);
    this.scene.fog = new THREE.FogExp2(palette.fog, 0.042);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    pmrem.dispose();

    // 3. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    this.camera.position.set(0, 0.25, 6.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 12.0;
    this.controls.maxPolarAngle = Math.PI * 0.72;
    this.controls.minPolarAngle = Math.PI * 0.22;
    this.controls.target.copy(_targetLookAt);

    this.controls.addEventListener('start', () => {
      this.userDragging = true;
      this.cameraTransitionActive = false;
    });
    this.controls.addEventListener('end', () => {
      this.userDragging = false;
    });

    // 4. Balanced Studio Lighting Rig (warm/cool contrast + studio softboxes)
    this.hemiLight = new THREE.HemisphereLight(
      palette.hemiSky,
      palette.hemiGround,
      palette.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    // Crisp pure-white key directional light (preserves true electric blue, emerald & white)
    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.05);
    this.keyLight.position.set(4.2, 5.8, 6.2);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 20;
    const d = 4.6;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Front soft fill directional light (keeps vivid front & back colors vibrant during rotation)
    this.frontFillLight = new THREE.DirectionalLight(0xf4f9ff, 1.05);
    this.frontFillLight.position.set(-3.8, -1.2, 5.5);
    this.scene.add(this.frontFillLight);

    // Cool sapphire side-rim light (catches metallic shield bevels & back face)
    this.rimBlueLight = new THREE.DirectionalLight(0x60c5ff, 1.65);
    this.rimBlueLight.position.set(-5.2, 2.8, -4.5);
    this.scene.add(this.rimBlueLight);

    // Bright rear key light (lights up the double-sided back face with full glossy vibrancy)
    this.rimGreenLight = new THREE.DirectionalLight(0xf0fff4, 1.55);
    this.rimGreenLight.position.set(4.2, 2.4, -5.8);
    this.scene.add(this.rimGreenLight);

    // Studio RectAreaLight softbox panels (GPU only — creates crisp liquid-gloss specular sweeps)
    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const topSoftbox = new THREE.RectAreaLight(0xffffff, 4.2, 6.2, 1.9);
      topSoftbox.position.set(0, 4.6, 3.6);
      topSoftbox.lookAt(0, 0, 0);
      this.scene.add(topSoftbox);

      const rearSoftbox = new THREE.RectAreaLight(0xffffff, 3.6, 6.0, 1.8);
      rearSoftbox.position.set(0, 4.4, -3.8);
      rearSoftbox.lookAt(0, 0, 0);
      this.scene.add(rearSoftbox);
    }

    // 5. Grounding Stage: Soft Contact Shadow + Subtle Precision Floor Ring
    this.stageGroup = new THREE.Group();
    this.stageGroup.position.y = -2.18;
    this.scene.add(this.stageGroup);

    const shadowTex = createRadialShadowTexture();
    this.disposableExtras.push(shadowTex);
    const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
    this.disposableExtras.push(shadowGeo);
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: palette.shadowOpacity,
      depthWrite: false,
    });
    this.disposableExtras.push(this.contactShadowMat);
    this.contactShadowMesh = new THREE.Mesh(shadowGeo, this.contactShadowMat);
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = 0.02;
    this.stageGroup.add(this.contactShadowMesh);

    const plinthRingGeo = new THREE.RingGeometry(1.75, 1.81, 96);
    this.disposableExtras.push(plinthRingGeo);
    this.plinthRingMat = new THREE.MeshStandardMaterial({
      color: palette.ringColor,
      metalness: 0.85,
      roughness: 0.25,
      emissive: palette.ringColor,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.disposableExtras.push(this.plinthRingMat);
    this.plinthRingMesh = new THREE.Mesh(plinthRingGeo, this.plinthRingMat);
    this.plinthRingMesh.rotation.x = -Math.PI / 2;
    this.plinthRingMesh.position.y = 0.04;
    this.stageGroup.add(this.plinthRingMesh);

    // 6. Pivot & Build Both 3D Assemblies (Emblem Only + Full Lockup)
    this.pivotGroup = new THREE.Group();
    this.pivotGroup.position.y = 0.08;
    this.scene.add(this.pivotGroup);

    this.emblemAssembly = buildLogoAssembly(bundle.emblem, null, this.renderer, {
      backFinish: initialConfig.backFinish,
    });

    this.fullAssembly = buildLogoAssembly(
      bundle.emblem,
      bundle.wordmark,
      this.renderer,
      {
        backFinish: initialConfig.backFinish,
      }
    );

    this.pivotGroup.add(this.emblemAssembly.root);
    this.pivotGroup.add(this.fullAssembly.root);

    this.applyCutoutMode(initialConfig.cutoutMode, true);
    this.applyBackdrop(initialConfig.backdrop);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.lastTime = performance.now();
    this.tick();
  }

  public updateConfig(next: StudioSceneConfig) {
    const prev = this.config;
    this.config = { ...next };

    if (prev.cutoutMode !== next.cutoutMode) {
      this.applyCutoutMode(next.cutoutMode, false);
    }

    if (prev.backFinish !== next.backFinish) {
      this.emblemAssembly?.setBackFinish(next.backFinish);
      this.fullAssembly?.setBackFinish(next.backFinish);
    }

    if (prev.backdrop !== next.backdrop) {
      this.applyBackdrop(next.backdrop);
    }
  }

  public resetCamera() {
    const z = this.config.cutoutMode === 'full' ? 7.3 : 6.1;
    this.desiredCamPos.set(0, 0.25, z);
    this.cameraTransitionActive = true;
  }

  private applyCutoutMode(mode: CutoutMode, immediate: boolean) {
    if (this.emblemAssembly) {
      this.emblemAssembly.root.visible = mode === 'emblem';
    }
    if (this.fullAssembly) {
      this.fullAssembly.root.visible = mode === 'full';
    }
    this.activeAssembly =
      mode === 'emblem' ? this.emblemAssembly : this.fullAssembly;

    const targetZ = mode === 'full' ? 7.3 : 6.1;
    if (immediate) {
      this.camera.position.set(0, 0.25, targetZ);
    } else {
      this.desiredCamPos.set(0, 0.25, targetZ);
      this.cameraTransitionActive = true;
    }

    this.stageGroup.position.y = mode === 'full' ? -2.42 : -2.14;
  }

  private applyBackdrop(theme: BackdropTheme) {
    const palette = BACKDROP_PALETTES[theme];
    const isLight = theme === 'light';

    (this.scene.background as THREE.Color).setHex(palette.bg);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(palette.fog);
      this.scene.fog.density = isLight ? 0.006 : 0.042;
    }

    this.hemiLight.color.setHex(palette.hemiSky);
    this.hemiLight.groundColor.setHex(palette.hemiGround);
    this.hemiLight.intensity = palette.hemiIntensity;

    // Sculpted high-contrast lighting for light studio vs luminous dark studio
    this.keyLight.intensity = isLight ? 2.45 : 2.05;
    this.frontFillLight.intensity = isLight ? 0.72 : 1.05;
    this.rimBlueLight.color.setHex(isLight ? 0x2563eb : 0x60c5ff);
    this.rimBlueLight.intensity = isLight ? 2.1 : 1.65;
    this.rimGreenLight.intensity = isLight ? 1.85 : 1.55;
    this.renderer.toneMappingExposure = isLight ? 1.14 : 1.08;

    this.contactShadowMat.opacity = palette.shadowOpacity;
    this.plinthRingMat.color.setHex(palette.ringColor);
    this.plinthRingMat.emissive.setHex(palette.ringColor);
    this.plinthRingMat.opacity = isLight ? 0.28 : 0.45;

    this.emblemAssembly?.setLightingStyle(isLight);
    this.fullAssembly?.setLightingStyle(isLight);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    this.elapsed += dt;

    // 1. Smoothly damp thickness & exploded layer separation
    const targetExplode = this.config.explodeLayers ? 1 : 0;
    this.currentDepth = THREE.MathUtils.damp(
      this.currentDepth,
      this.config.depthScale,
      7,
      dt
    );
    this.currentExplode = THREE.MathUtils.damp(
      this.currentExplode,
      targetExplode,
      6,
      dt
    );
    this.activeAssembly?.setLayerState(this.currentDepth, this.currentExplode);

    // 2. Motion choreography (continuous 360° spin vs Hero Landing Sway vs Paused)
    const desiredVelocity =
      this.config.motionMode === 'spin' ? this.config.spinSpeed * 0.85 : 0;
    this.currentSpinVelocity = THREE.MathUtils.damp(
      this.currentSpinVelocity,
      desiredVelocity,
      5,
      dt
    );

    if (this.config.motionMode === 'spin') {
      if (!this.userDragging) {
        this.spinAngle += this.currentSpinVelocity * dt;
      }
      this.pivotGroup.rotation.y = this.spinAngle;
      // Subtle showcase pitch breathing
      this.pivotGroup.rotation.x = Math.sin(this.elapsed * 0.9) * 0.06;
      this.pivotGroup.rotation.z = Math.cos(this.elapsed * 0.7) * 0.025;
    } else if (this.config.motionMode === 'sway') {
      this.swayPhase += dt * (0.75 + this.config.spinSpeed * 0.55);
      const targetAngle = Math.sin(this.swayPhase) * 0.52; // ±30° showcase hero sway
      this.spinAngle = THREE.MathUtils.damp(this.spinAngle, targetAngle, 5, dt);
      this.pivotGroup.rotation.y = this.spinAngle;
      this.pivotGroup.rotation.x = Math.cos(this.swayPhase * 0.8) * 0.07;
      this.pivotGroup.rotation.z = Math.sin(this.swayPhase * 0.5) * 0.02;
    } else {
      // Paused: gently settle pitch/roll to crisp neutral
      this.pivotGroup.rotation.x = THREE.MathUtils.damp(
        this.pivotGroup.rotation.x,
        0,
        5,
        dt
      );
      this.pivotGroup.rotation.z = THREE.MathUtils.damp(
        this.pivotGroup.rotation.z,
        0,
        5,
        dt
      );
    }

    // Subtle zero-gravity vertical float + synced contact shadow scale
    const hoverOffset =
      this.config.motionMode === 'paused'
        ? 0
        : Math.sin(this.elapsed * 1.45) * 0.085;
    this.pivotGroup.position.y = 0.08 + hoverOffset;
    const shadowScale = 1 - hoverOffset * 0.45;
    this.contactShadowMesh.scale.setScalar(shadowScale);

    // Subtle counter-rotation of orbital halo ring
    if (this.activeAssembly?.parts.haloRing) {
      this.activeAssembly.parts.haloRing.rotation.z = -this.elapsed * 0.22;
    }

    // Smooth camera preset glide
    if (this.cameraTransitionActive) {
      _targetCamPos.copy(this.desiredCamPos);
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        _targetCamPos.x,
        6,
        dt
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        _targetCamPos.y,
        6,
        dt
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        _targetCamPos.z,
        6,
        dt
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        _targetLookAt.x,
        6,
        dt
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        _targetLookAt.y,
        6,
        dt
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        _targetLookAt.z,
        6,
        dt
      );
      if (this.camera.position.distanceTo(_targetCamPos) < 0.02) {
        this.cameraTransitionActive = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // Software-WebGL safe pacing using WebGL2 fenceSync
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private handleContextRestored = () => {
    if (!this.disposed) {
      this.lastTime = performance.now();
      this.tick();
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    this.emblemAssembly?.dispose();
    this.fullAssembly?.dispose();
    this.envTex.dispose();
    this.disposableExtras.forEach((d) => d.dispose());
    this.controls.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
