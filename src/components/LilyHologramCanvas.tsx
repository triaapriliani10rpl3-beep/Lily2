import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface LilyHologramCanvasProps {
  className?: string;
  compact?: boolean;
  onClick?: () => void;
}

function createPetalGeometry(length = 2.15, maxWidth = 0.72, curl = 0.55): THREE.BufferGeometry {
  const segU = 18;
  const segV = 28;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const widthProfile = Math.sin(Math.pow(v, 0.78) * Math.PI) * (1 - 0.14 * v);
    const halfW = maxWidth * widthProfile;

    const y = v * length;
    const zCurve =
      Math.sin(v * Math.PI * 0.85) * 0.36 - Math.pow(Math.max(0, v - 0.55), 2) * curl * 2.1;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const xNorm = u * 2 - 1;
      const x = xNorm * halfW;

      const cup = (1 - xNorm * xNorm) * 0.14 * Math.sin(v * Math.PI);
      const midrib = Math.exp(-Math.abs(xNorm) * 7) * 0.04 * (1 - v * 0.5);
      const z = zCurve + cup + midrib;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function LilyHologramCanvas({
  className = '',
  compact = false,
  onClick,
}: LilyHologramCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bloomBurstRef = useRef(0);
  const [webglUnsupported, setWebglUnsupported] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let isSoftwareGl = false;
    let renderer: THREE.WebGLRenderer;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        setWebglUnsupported(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnsupported(true);
      return;
    }

    const initialW = Math.max(container.clientWidth, compact ? 220 : 320);
    const initialH = Math.max(container.clientHeight, compact ? 220 : 320);

    renderer.setSize(initialW, initialH, false);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.setClearColor(0x000000, 0);

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, initialW / initialH, 0.1, 100);
    camera.position.set(0, compact ? 1.55 : 1.45, compact ? 5.6 : 6.1);
    camera.lookAt(0, 0.1, 0);

    // Pink-Dominant Holographic Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xffe6f4, 0x2a1226, 1.5);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffd8ed, 2.5);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff4da6, 4.8, 20, 1.5);
    rimLight.position.set(-3.2, 2.4, -2.5);
    scene.add(rimLight);

    const softAccentRim = new THREE.PointLight(0xd994ff, 1.8, 16, 1.4);
    softAccentRim.position.set(3.2, 1.8, -2.0);
    scene.add(softAccentRim);

    const underGlow = new THREE.PointLight(0xf9a8d4, 3.8, 12, 1.4);
    underGlow.position.set(0, -2.0, 1.8);
    scene.add(underGlow);

    // Composite 3D Hologram Lily Group
    const flowerGroup = new THREE.Group();
    flowerGroup.position.set(0, -0.15, 0);
    scene.add(flowerGroup);

    // Luminous Glassmorphic Pink-Dominant Hologram Petals
    const outerPetalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xfff2f8),
      emissive: new THREE.Color(0xf472b6),
      emissiveIntensity: 0.44,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 1.0,
      iridescenceIOR: 1.42,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const innerPetalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xffd4ea),
      emissive: new THREE.Color(0xff5aa8),
      emissiveIntensity: 0.46,
      roughness: 0.15,
      metalness: 0.14,
      clearcoat: 1.0,
      iridescence: 0.85,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const wireMat = new THREE.LineBasicMaterial({
      color: 0xff9bd2,
      transparent: true,
      opacity: 0.76,
    });

    const outerPetalGeo = createPetalGeometry(2.3, 0.76, 0.58);
    const innerPetalGeo = createPetalGeometry(2.02, 0.64, 0.48);
    const outerEdgesGeo = new THREE.EdgesGeometry(outerPetalGeo, 15);
    const innerEdgesGeo = new THREE.EdgesGeometry(innerPetalGeo, 15);

    const petalPivots: THREE.Group[] = [];

    for (let i = 0; i < 6; i++) {
      const isOuter = i % 2 === 0;
      const angle = (i / 6) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.rotation.y = angle;

      const petalContainer = new THREE.Group();
      petalContainer.rotation.x = isOuter ? 0.68 : 0.46;

      const mesh = new THREE.Mesh(
        isOuter ? outerPetalGeo : innerPetalGeo,
        isOuter ? outerPetalMat : innerPetalMat,
      );
      mesh.renderOrder = isOuter ? 1 : 2;
      const wire = new THREE.LineSegments(isOuter ? outerEdgesGeo : innerEdgesGeo, wireMat);
      wire.renderOrder = 3;

      petalContainer.add(mesh);
      petalContainer.add(wire);
      pivot.add(petalContainer);
      flowerGroup.add(pivot);
      petalPivots.push(petalContainer);
    }

    // Glowing Central Pistil
    const pistilPoints = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.09, 0.15),
      new THREE.Vector2(0.06, 0.8),
      new THREE.Vector2(0.04, 1.35),
      new THREE.Vector2(0.12, 1.54),
      new THREE.Vector2(0.02, 1.65),
    ];
    const pistilGeo = new THREE.LatheGeometry(pistilPoints, 20);
    const pistilMat = new THREE.MeshStandardMaterial({
      color: 0xfffdfd,
      emissive: 0xff6fae,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.25,
    });
    const pistilMesh = new THREE.Mesh(pistilGeo, pistilMat);
    flowerGroup.add(pistilMesh);

    // 6 Luminous Stamens
    const filamentMat = new THREE.MeshStandardMaterial({
      color: 0xfffdfd,
      emissive: 0xf6c8d8,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.25,
    });
    const antherMat = new THREE.MeshStandardMaterial({
      color: 0xffcce0,
      emissive: 0xff3d8e,
      emissiveIntensity: 1.1,
      roughness: 0.25,
      metalness: 0.2,
    });
    const antherGeo = new THREE.CapsuleGeometry(0.05, 0.17, 6, 12);
    const filamentGeos: THREE.TubeGeometry[] = [];

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.1, 0),
        new THREE.Vector3(Math.cos(a) * 0.23, 0.68, Math.sin(a) * 0.23),
        new THREE.Vector3(Math.cos(a) * 0.46, 1.3, Math.sin(a) * 0.46),
      ]);
      const fGeo = new THREE.TubeGeometry(curve, 16, 0.02, 8, false);
      filamentGeos.push(fGeo);
      flowerGroup.add(new THREE.Mesh(fGeo, filamentMat));

      const anther = new THREE.Mesh(antherGeo, antherMat);
      anther.position.set(Math.cos(a) * 0.47, 1.34, Math.sin(a) * 0.47);
      anther.rotation.z = Math.PI / 2.5;
      anther.rotation.y = -a;
      flowerGroup.add(anther);
    }

    // Holographic Stem
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, 0),
      new THREE.Vector3(0.06, -0.75, 0.04),
      new THREE.Vector3(-0.04, -1.65, -0.02),
    ]);
    const stemGeo = new THREE.TubeGeometry(stemCurve, 20, 0.06, 12, false);
    flowerGroup.add(new THREE.Mesh(stemGeo, innerPetalMat));

    // Triple Holographic Projection Rings
    const ringGroup = new THREE.Group();
    ringGroup.position.set(0, -1.68, 0);
    scene.add(ringGroup);

    const ringGeo1 = new THREE.TorusGeometry(1.85, 0.016, 12, 96);
    const ringGeo2 = new THREE.TorusGeometry(1.32, 0.011, 12, 80);
    const ringGeo3 = new THREE.RingGeometry(0.84, 0.88, 64);

    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.72,
    });
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0xfbcfe8,
      transparent: true,
      opacity: 0.85,
    });

    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 2;
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.09;
    const ring3 = new THREE.Mesh(ringGeo3, ringMat1);
    ring3.rotation.x = -Math.PI / 2;
    ring3.position.y = -0.05;

    ringGroup.add(ring1, ring2, ring3);

    // Floating Holographic Particles
    const particleCount = 160;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.05 + Math.random() * 2.6;
      const theta = Math.random() * Math.PI * 2;
      const py = (Math.random() - 0.45) * 3.8;
      particlePositions[i * 3] = Math.cos(theta) * r;
      particlePositions[i * 3 + 1] = py;
      particlePositions[i * 3 + 2] = Math.sin(theta) * r;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xffc2dc,
      size: 0.07,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let disposed = false;
    let lastW = initialW;
    let lastH = initialH;
    let resizeRaf = 0;

    const resizeToContainer = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 200);
      const h = Math.max(container.clientHeight, 200);
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const scheduleResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(resizeToContainer);
    };

    const resizeObserver = new ResizeObserver(scheduleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', scheduleResize);

    const clock = new THREE.Clock();
    let frameId = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        currentMouseX = THREE.MathUtils.damp(currentMouseX, targetMouseX, 3.5, delta);
        currentMouseY = THREE.MathUtils.damp(currentMouseY, targetMouseY, 3.5, delta);
        bloomBurstRef.current = THREE.MathUtils.damp(bloomBurstRef.current, 0, 2.8, delta);
        const burst = bloomBurstRef.current;

        flowerGroup.position.y = -0.15 + Math.sin(elapsed * 1.1) * 0.12 + burst * 0.12;
        flowerGroup.rotation.y = elapsed * 0.26 + currentMouseX * 0.35 + burst * 0.45;
        flowerGroup.rotation.x = 0.18 + currentMouseY * 0.15;

        outerPetalMat.emissiveIntensity = 0.42 + burst * 0.45;
        innerPetalMat.emissiveIntensity = 0.48 + burst * 0.5;

        for (let i = 0; i < petalPivots.length; i++) {
          const baseTilt = i % 2 === 0 ? 0.68 : 0.46;
          petalPivots[i].rotation.x =
            baseTilt + Math.sin(elapsed * 1.4 + i) * 0.035 + burst * 0.16;
        }

        ring1.rotation.z = elapsed * 0.35 + burst * 0.6;
        ring2.rotation.z = -elapsed * 0.5 - burst * 0.8;
        particles.rotation.y = elapsed * 0.08 + burst * 0.5;

        const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < particleCount; i++) {
          let nextY = posAttr.getY(i) + delta * (0.18 + burst * 0.6);
          if (nextY > 2.2) nextY = -1.7;
          posAttr.setY(i, nextY);
        }
        posAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(resizeRaf);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', scheduleResize);

      outerPetalGeo.dispose();
      innerPetalGeo.dispose();
      outerEdgesGeo.dispose();
      innerEdgesGeo.dispose();
      pistilGeo.dispose();
      antherGeo.dispose();
      stemGeo.dispose();
      ringGeo1.dispose();
      ringGeo2.dispose();
      ringGeo3.dispose();
      particleGeo.dispose();
      filamentGeos.forEach((g) => g.dispose());

      outerPetalMat.dispose();
      innerPetalMat.dispose();
      wireMat.dispose();
      pistilMat.dispose();
      filamentMat.dispose();
      antherMat.dispose();
      ringMat1.dispose();
      ringMat2.dispose();
      particleMat.dispose();
      envTexture.dispose();

      renderer.dispose();
    };
  }, [compact]);

  const handleActivate = () => {
    bloomBurstRef.current = 1;
    onClick?.();
  };

  if (webglUnsupported) {
    return (
      <div
        onClick={onClick ? handleActivate : undefined}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleActivate();
                }
              }
            : undefined
        }
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        aria-label={onClick ? 'Klik bunga lily hologram untuk membuka kejutan' : 'Visualisasi Bunga Lily'}
        className={`group relative flex flex-col items-center justify-center ${onClick ? 'cursor-pointer focus:outline-none' : ''} ${className}`}
      >
        <div className="relative flex h-64 w-64 items-center justify-center animate-float-slow transition-transform duration-300 group-hover:scale-105">
          <div className="absolute inset-0 rounded-full bg-[#D98BA8]/25 blur-3xl" />
          <svg
            viewBox="0 0 240 240"
            className="relative h-60 w-60 drop-shadow-[0_0_24px_rgba(246,200,216,0.65)]"
          >
            <defs>
              <linearGradient id="lilyGradFallback" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFDFD" stopOpacity="0.92" />
                <stop offset="55%" stopColor="#F6C8D8" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#D98BA8" stopOpacity="0.55" />
              </linearGradient>
            </defs>
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <path
                key={deg}
                d="M120 120 C95 75, 102 35, 120 18 C138 35, 145 75, 120 120 Z"
                fill="url(#lilyGradFallback)"
                stroke="#FF8DC2"
                strokeWidth="1.4"
                transform={`rotate(${deg} 120 120)`}
              />
            ))}
            <circle cx="120" cy="120" r="14" fill="#FCE4EC" stroke="#FF5FA2" strokeWidth="1.5" />
            <ellipse
              cx="120"
              cy="212"
              rx="74"
              ry="12"
              fill="none"
              stroke="#F6C8D8"
              strokeOpacity="0.55"
              strokeWidth="1.4"
            />
          </svg>
        </div>
        {onClick && (
          <span className="mt-1 text-[11px] tracking-wide text-[#F6C8D8]/80 group-hover:text-[#FFFDFD] transition-colors">
            Klik bunga lily untuk kejutan
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={onClick ? handleActivate : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleActivate();
              }
            }
          : undefined
      }
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`group relative w-full h-full ${compact ? 'min-h-[220px]' : 'min-h-[300px]'} ${
        onClick ? 'cursor-pointer focus:outline-none' : ''
      } ${className}`}
      aria-label={
        onClick
          ? 'Visualisasi 3D Hologram Bunga Lily — Klik untuk membuka kejutan'
          : 'Visualisasi 3D Hologram Bunga Lily'
      }
    >
      <div
        ref={containerRef}
        className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
      />
      {onClick && (
        <span className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] tracking-wide text-[#F6C8D8]/75 group-hover:text-[#FFFDFD] transition-colors">
          Klik bunga lily untuk kejutan
        </span>
      )}
    </div>
  );
}
