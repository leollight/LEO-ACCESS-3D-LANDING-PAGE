import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export interface EarthHub {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
}

export const GLOBAL_HUBS: EarthHub[] = [
  { id: 'nyc', name: 'New York', region: 'US East', lat: 40.71, lon: -74.01 },
  { id: 'lon', name: 'London', region: 'Europe West', lat: 51.51, lon: -0.13 },
  { id: 'fra', name: 'Frankfurt', region: 'Europe Central', lat: 50.11, lon: 8.68 },
  { id: 'los', name: 'Lagos', region: 'West Africa', lat: 6.52, lon: 3.38 },
  { id: 'dxb', name: 'Dubai', region: 'Middle East', lat: 25.2, lon: 55.27 },
  { id: 'sin', name: 'Singapore', region: 'Asia South', lat: 1.35, lon: 103.82 },
  { id: 'tyo', name: 'Tokyo', region: 'Asia East', lat: 35.68, lon: 139.69 },
  { id: 'syd', name: 'Sydney', region: 'Oceania', lat: -33.87, lon: 151.21 },
  { id: 'gru', name: 'São Paulo', region: 'South America', lat: -23.55, lon: -46.63 },
  { id: 'sfo', name: 'San Francisco', region: 'US West', lat: 37.77, lon: -122.42 },
];

const RELAY_PAIRS: Array<[string, string]> = [
  ['nyc', 'lon'],
  ['lon', 'fra'],
  ['fra', 'dxb'],
  ['dxb', 'sin'],
  ['sin', 'tyo'],
  ['tyo', 'sfo'],
  ['sfo', 'nyc'],
  ['lon', 'los'],
  ['los', 'gru'],
  ['gru', 'nyc'],
  ['sin', 'syd'],
  ['fra', 'sin'],
];

const EARTH_RADIUS = 1.65;

function latLonToVec3(lat: number, lon: number, radius = EARTH_RADIUS): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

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

export interface EarthGlobeProps {
  mode: 'inline' | 'overlay';
  theme: 'dark' | 'light';
  paused?: boolean;
  showClouds?: boolean;
  showBorders?: boolean;
  showArcs?: boolean;
  focusHubId?: string | null;
  className?: string;
}

export function EarthGlobe({
  mode,
  theme,
  paused = false,
  showClouds = true,
  showBorders = true,
  showArcs = true,
  focusHubId = null,
  className = '',
}: EarthGlobeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    paused,
    showClouds,
    showBorders,
    showArcs,
    theme,
    focusHub: undefined as ((hubId: string | null) => void) | undefined,
    syncLayers: undefined as (() => void) | undefined,
  });

  propsRef.current.paused = paused;
  propsRef.current.showClouds = showClouds;
  propsRef.current.showBorders = showBorders;
  propsRef.current.showArcs = showArcs;
  propsRef.current.theme = theme;

  useEffect(() => {
    propsRef.current.syncLayers?.();
  }, [showClouds, showBorders, showArcs, theme]);

  useEffect(() => {
    propsRef.current.focusHub?.(focusHubId);
  }, [focusHubId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 560;

    const renderer = new THREE.WebGLRenderer({
      alpha: mode === 'inline',
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    if (mode === 'inline') {
      renderer.setClearColor(0x000000, 0);
    } else {
      renderer.setClearColor(0x020611, 1);
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = mode === 'overlay' ? 'none' : 'pan-y';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    if (mode === 'overlay') {
      scene.background = new THREE.Color(0x020611);
    }

    const camera = new THREE.PerspectiveCamera(
      mode === 'overlay' ? 38 : 36,
      width / height,
      0.1,
      120
    );
    camera.position.set(
      mode === 'inline' ? -0.95 : 0,
      0.55,
      mode === 'overlay' ? 4.9 : 5.35
    );
    camera.lookAt(0, 0, 0);

    let controls: OrbitControls | null = null;
    if (mode === 'overlay') {
      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.minDistance = 2.45;
      controls.maxDistance = 8.5;
      controls.rotateSpeed = 0.65;
    }

    const disposables: Array<{ dispose: () => void }> = [];

    // Subtle deep-space starfield (overlay mode or dark inline)
    const starCount = isSoftwareGl ? 450 : 1200;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 24 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xcbe7ff,
      size: 0.085,
      transparent: true,
      opacity: mode === 'overlay' ? 0.72 : 0.42,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);
    disposables.push(starGeo, starMat);

    // Sun & Space Lighting
    const sunDir = new THREE.Vector3(5.2, 2.2, 4.4).normalize();
    const sunLight = new THREE.DirectionalLight(0xfffaf0, 2.8);
    sunLight.position.copy(sunDir).multiplyScalar(12);
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(0x88ccff, 0x050c1a, 0.36);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-6, 1.5, -5);
    scene.add(rimLight);

    // Earth Root Group (offset right slightly on inline desktop so copy on left breathes)
    const earthRoot = new THREE.Group();
    if (mode === 'inline') {
      earthRoot.position.set(0.58, 0, 0);
    }
    scene.add(earthRoot);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.z = THREE.MathUtils.degToRad(14);
    globeGroup.rotation.y = THREE.MathUtils.degToRad(-28);
    earthRoot.add(globeGroup);

    // Load HD or SD NASA Blue Marble textures directly from /earth/
    const tier = isSoftwareGl ? 'sd' : 'hd';
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const loader = new THREE.TextureLoader();

    const loadTex = (path: string, isSRGB: boolean) => {
      const tex = loader.load(path);
      if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, maxAniso);
      disposables.push(tex);
      return tex;
    };

    const dayTex = loadTex(`/earth/${tier}/day.webp`, true);
    const nightTex = loadTex(`/earth/${tier}/night.webp`, true);
    const cloudsTex = loadTex(`/earth/${tier}/clouds.webp`, true);
    const elevTex = loadTex(`/earth/${tier}/elevation.webp`, false);
    const roughTex = loadTex(`/earth/${tier}/roughness.webp`, false);

    // 1. Photorealistic Earth Sphere with Day/Night City Lights Terminator via onBeforeCompile
    const earthGeo = new THREE.SphereGeometry(
      EARTH_RADIUS,
      isSoftwareGl ? 48 : 80,
      isSoftwareGl ? 36 : 64
    );
    disposables.push(earthGeo);

    const earthMat = new THREE.MeshStandardMaterial({
      map: dayTex,
      bumpMap: elevTex,
      bumpScale: 0.045,
      roughnessMap: roughTex,
      roughness: 0.88,
      metalness: 0.08,
    });

    const sunDirUniform = { value: sunDir.clone() };
    earthMat.onBeforeCompile = (shader) => {
      shader.uniforms.uNightMap = { value: nightTex };
      shader.uniforms.uSunDir = sunDirUniform;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vWorldNormal;
          varying vec2 vEarthUv;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
          vEarthUv = uv;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uNightMap;
          uniform vec3 uSunDir;
          varying vec3 vWorldNormal;
          varying vec2 vEarthUv;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float sunDot = dot(normalize(vWorldNormal), normalize(uSunDir));
          float nightMask = smoothstep(0.14, -0.26, sunDot);
          vec3 cityLights = texture2D(uNightMap, vEarthUv).rgb;
          totalEmissiveRadiance += cityLights * nightMask * vec3(1.45, 1.18, 0.85);`
        );
    };
    disposables.push(earthMat);

    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    // 2. Volumetric Cloud Layer
    const cloudGeo = new THREE.SphereGeometry(
      EARTH_RADIUS * 1.015,
      isSoftwareGl ? 40 : 64,
      isSoftwareGl ? 32 : 48
    );
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudsTex,
      alphaMap: cloudsTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      roughness: 0.9,
      metalness: 0.0,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    globeGroup.add(cloudMesh);
    disposables.push(cloudGeo, cloudMat);

    // 3. Rayleigh Fresnel Atmospheric Scattering Halo
    const atmoGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.09, 48, 48);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      uniforms: {
        uSunDir: sunDirUniform,
        uColorDay: { value: new THREE.Color('#38bdf8') },
        uColorLimb: { value: new THREE.Color('#1d63ed') },
      },
      vertexShader: `
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormalWorld = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uColorDay;
        uniform vec3 uColorLimb;
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(clamp(0.72 - dot(vNormalWorld, vViewDir), 0.0, 1.0), 3.2);
          float daySide = smoothstep(-0.35, 0.65, dot(vNormalWorld, normalize(uSunDir)));
          vec3 col = mix(uColorLimb, uColorDay, daySide);
          gl_FragColor = vec4(col, rim * (0.38 + 0.58 * daySide));
        }
      `,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    earthRoot.add(atmoMesh);
    disposables.push(atmoGeo, atmoMat);

    // 4. Global Network Relay Arcs & Hub Beacons
    const arcsGroup = new THREE.Group();
    globeGroup.add(arcsGroup);

    const hubMap = new Map(GLOBAL_HUBS.map((h) => [h.id, h]));

    // Hub markers
    const hubGeo = new THREE.SphereGeometry(0.024, 14, 14);
    const hubMat = new THREE.MeshBasicMaterial({ color: 0x38f0a8 });
    const hubRingGeo = new THREE.RingGeometry(0.032, 0.048, 24);
    const hubRingMat = new THREE.MeshBasicMaterial({
      color: 0x4de6ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    disposables.push(hubGeo, hubMat, hubRingGeo, hubRingMat);

    for (const hub of GLOBAL_HUBS) {
      const pos = latLonToVec3(hub.lat, hub.lon, EARTH_RADIUS * 1.008);
      const dot = new THREE.Mesh(hubGeo, hubMat);
      dot.position.copy(pos);
      arcsGroup.add(dot);

      const ring = new THREE.Mesh(hubRingGeo, hubRingMat);
      ring.position.copy(pos).multiplyScalar(1.002);
      ring.lookAt(pos.clone().multiplyScalar(2));
      arcsGroup.add(ring);
    }

    // Great-circle relay tubes + animated traveling signal packets
    interface SignalPacket {
      mesh: THREE.Mesh;
      curve: THREE.CatmullRomCurve3;
      phase: number;
      speed: number;
    }
    const packets: SignalPacket[] = [];
    const packetGeo = new THREE.SphereGeometry(0.017, 10, 10);
    const packetMat = new THREE.MeshBasicMaterial({ color: 0x8ef9d0 });
    disposables.push(packetGeo, packetMat);

    RELAY_PAIRS.forEach(([aId, bId], idx) => {
      const a = hubMap.get(aId);
      const b = hubMap.get(bId);
      if (!a || !b) return;

      const start = latLonToVec3(a.lat, a.lon, 1).normalize();
      const end = latLonToVec3(b.lat, b.lon, 1).normalize();
      const angle = start.angleTo(end);
      const axis = new THREE.Vector3().crossVectors(start, end).normalize();

      const pts: THREE.Vector3[] = [];
      const steps = 36;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const p = start.clone().applyAxisAngle(axis, angle * t);
        const lift = Math.sin(Math.PI * t) * (0.1 + angle * 0.24);
        pts.push(p.multiplyScalar(EARTH_RADIUS + lift));
      }

      const curve = new THREE.CatmullRomCurve3(pts);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: idx % 2 === 0 ? 0x38bdf8 : 0x38f0a8,
        transparent: true,
        opacity: 0.45,
      });
      arcsGroup.add(new THREE.Line(lineGeo, lineMat));
      disposables.push(lineGeo, lineMat);

      const packet = new THREE.Mesh(packetGeo, packetMat);
      arcsGroup.add(packet);
      packets.push({
        mesh: packet,
        curve,
        phase: (idx * 0.17) % 1,
        speed: 0.16 + (idx % 4) * 0.035,
      });
    });

    // 5. Async Country Boundaries from /data/ne_110m_admin_0_countries.json
    let bordersMesh: THREE.LineSegments | null = null;
    const abortCtrl = new AbortController();

    fetch('/data/ne_110m_admin_0_countries.json', { signal: abortCtrl.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((geoJson) => {
        if (!geoJson?.features || disposed) return;
        const segs: number[] = [];
        const r = EARTH_RADIUS * 1.004;

        const addRing = (ring: number[][]) => {
          for (let i = 1; i < ring.length; i++) {
            const [lon0, lat0] = ring[i - 1];
            const [lon1, lat1] = ring[i];
            if (Math.abs(lon1 - lon0) > 180) continue;
            const p0 = latLonToVec3(lat0, lon0, r);
            const p1 = latLonToVec3(lat1, lon1, r);
            segs.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
          }
        };

        for (const feat of geoJson.features) {
          const geom = feat.geometry;
          if (!geom?.coordinates) continue;
          if (geom.type === 'Polygon') {
            for (const ring of geom.coordinates) addRing(ring);
          } else if (geom.type === 'MultiPolygon') {
            for (const poly of geom.coordinates) {
              for (const ring of poly) addRing(ring);
            }
          }
        }

        const borderGeo = new THREE.BufferGeometry();
        borderGeo.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(segs, 3)
        );
        const borderMat = new THREE.LineBasicMaterial({
          color: 0x67d8ff,
          transparent: true,
          opacity: 0.22,
        });
        bordersMesh = new THREE.LineSegments(borderGeo, borderMat);
        bordersMesh.visible = propsRef.current.showBorders;
        globeGroup.add(bordersMesh);
        disposables.push(borderGeo, borderMat);
      })
      .catch(() => {});

    // Layer visibility & theme sync
    const syncLayers = () => {
      cloudMesh.visible = propsRef.current.showClouds;
      arcsGroup.visible = propsRef.current.showArcs;
      if (bordersMesh) bordersMesh.visible = propsRef.current.showBorders;
      if (mode === 'inline') {
        stars.visible = propsRef.current.theme === 'dark';
      }
    };
    syncLayers();
    propsRef.current.syncLayers = syncLayers;

    // Camera smooth fly-to hub (overlay mode)
    let flyTargetCam: THREE.Vector3 | null = null;
    if (controls) {
      controls.addEventListener('start', () => {
        flyTargetCam = null;
      });
    }

    propsRef.current.focusHub = (hubId: string | null) => {
      if (mode !== 'overlay' || !hubId) return;
      const hub = hubMap.get(hubId);
      if (!hub) return;
      // Convert hub local position to current world orientation of globeGroup
      globeGroup.updateMatrixWorld(true);
      const localPos = latLonToVec3(hub.lat, hub.lon, 1);
      const worldDir = localPos
        .clone()
        .applyQuaternion(globeGroup.quaternion)
        .normalize();
      flyTargetCam = worldDir.multiplyScalar(4.1);
    };

    // Responsive sizing & inline desktop vs mobile centering
    const updateLayout = (w: number, h: number) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (mode === 'inline') {
        const isWide = w >= 900;
        earthRoot.position.set(isWide ? 0.85 : 0, isWide ? 0 : 0.22, 0);
        camera.position.set(isWide ? -0.45 : 0, 0.45, isWide ? 4.85 : 5.6);
        camera.lookAt(isWide ? 0.35 : 0, 0, 0);
      }
    };
    updateLayout(width, height);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const rw = Math.max(1, Math.round(entry.contentRect.width));
      const rh = Math.max(1, Math.round(entry.contentRect.height));
      updateLayout(rw, rh);
    });
    resizeObserver.observe(container);

    // Pause cleanly when scrolled out of view or hidden
    let inView = true;
    let pageVisible = document.visibilityState !== 'hidden';
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '140px' }
    );
    io.observe(container);

    const onVisibility = () => {
      pageVisible = document.visibilityState !== 'hidden';
    };
    document.addEventListener('visibilitychange', onVisibility);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    const _pktPos = new THREE.Vector3();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (inView && pageVisible && !propsRef.current.paused) {
        if (!reducedMotion) {
          globeGroup.rotation.y += dt * (mode === 'overlay' ? 0.055 : 0.09);
          cloudMesh.rotation.y += dt * 0.022;
        }

        // Advance glowing relay signal packets along great-circle arcs
        if (propsRef.current.showArcs) {
          for (const pkt of packets) {
            pkt.phase = (pkt.phase + dt * pkt.speed) % 1;
            pkt.curve.getPointAt(pkt.phase, _pktPos);
            pkt.mesh.position.copy(_pktPos);
          }
        }

        // Smooth camera fly-to hub
        if (flyTargetCam && controls) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            flyTargetCam.x,
            5,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            flyTargetCam.y,
            5,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            flyTargetCam.z,
            5,
            dt
          );
          if (camera.position.distanceTo(flyTargetCam) < 0.04) {
            flyTargetCam = null;
          }
        }

        controls?.update();
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      abortCtrl.abort();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      controls?.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [mode]);

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full ${className}`}
      aria-label="Interactive realistic 3D Earth global network globe"
    />
  );
}
