import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    return () => {
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

interface CameraRigProps {
  scrollProgressRef: React.MutableRefObject<number>;
  rawScrollRef: React.MutableRefObject<number>;
  scrollBurstRef: React.MutableRefObject<number>;
  scrollDirRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
}

type LogoKind = 'capcut' | 'premiere' | 'photoshop';

function createLogoCanvasTexture(kind: LogoKind, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const drawRoundedRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  if (kind === 'capcut') {
    const bgGrad = ctx.createLinearGradient(0, 0, size, size);
    bgGrad.addColorStop(0, '#16181f');
    bgGrad.addColorStop(1, '#090a0d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle glass sheen
    const sheen = ctx.createLinearGradient(0, 0, size * 0.7, size * 0.7);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, size, size);

    // Crisp outer border frame
    drawRoundedRect(26, 26, size - 52, size - 52, 82);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 14;
    ctx.stroke();

    // CapCut interlocking double-chevron / film-clip mark
    ctx.save();
    ctx.translate(size / 2, size / 2 - 22);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Top-left to bottom-right bracket ribbon
    ctx.beginPath();
    ctx.moveTo(-105, -72);
    ctx.lineTo(-105, -24);
    ctx.lineTo(105, 62);
    ctx.lineTo(105, 14);
    ctx.stroke();

    // Bottom-left to top-right bracket ribbon
    ctx.beginPath();
    ctx.moveTo(-105, 62);
    ctx.lineTo(-105, 14);
    ctx.lineTo(105, -72);
    ctx.lineTo(105, -24);
    ctx.stroke();

    // Center film cut accent dash
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-132, -5);
    ctx.lineTo(-82, -5);
    ctx.moveTo(82, -5);
    ctx.lineTo(132, -5);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CapCut', size / 2, size - 92);
  } else if (kind === 'premiere') {
    const bgGrad = ctx.createLinearGradient(0, 0, size, size);
    bgGrad.addColorStop(0, '#12083d');
    bgGrad.addColorStop(1, '#00005B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    const sheen = ctx.createLinearGradient(0, 0, size * 0.75, size * 0.6);
    sheen.addColorStop(0, 'rgba(153, 153, 255, 0.22)');
    sheen.addColorStop(0.55, 'rgba(153, 153, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, size, size);

    drawRoundedRect(26, 26, size - 52, size - 52, 82);
    ctx.strokeStyle = '#9999FF';
    ctx.lineWidth = 18;
    ctx.stroke();

    ctx.fillStyle = '#9999FF';
    ctx.font = '700 220px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Pr', size / 2, size / 2 - 14);

    ctx.fillStyle = 'rgba(204, 204, 255, 0.85)';
    ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('PREMIERE PRO', size / 2, size - 82);
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, size, size);
    bgGrad.addColorStop(0, '#002647');
    bgGrad.addColorStop(1, '#001E36');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    const sheen = ctx.createLinearGradient(0, 0, size * 0.75, size * 0.6);
    sheen.addColorStop(0, 'rgba(49, 168, 255, 0.24)');
    sheen.addColorStop(0.55, 'rgba(49, 168, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, size, size);

    drawRoundedRect(26, 26, size - 52, size - 52, 82);
    ctx.strokeStyle = '#31A8FF';
    ctx.lineWidth = 18;
    ctx.stroke();

    ctx.fillStyle = '#31A8FF';
    ctx.font = '700 220px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ps', size / 2, size / 2 - 14);

    ctx.fillStyle = 'rgba(152, 214, 255, 0.85)';
    ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('PHOTOSHOP', size / 2, size - 82);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function createGearCutoutTexture(
  imageUrl: string,
  glowColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return;

    const work = document.createElement('canvas');
    work.width = w;
    work.height = h;
    const wctx = work.getContext('2d');
    if (!wctx) return;

    wctx.drawImage(img, 0, 0, w, h);
    const imgData = wctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Edge-connected BFS flood-fill to remove only the outer white studio backdrop
    // while keeping bright highlights inside the white gimbal or phone screen intact.
    const total = w * h;
    const visited = new Uint8Array(total);
    const cleared = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const isBackdropPixel = (idx: number) => {
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const a = data[p + 3];
      if (a < 18) return true;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      return minC >= 232 && maxC - minC <= 24;
    };

    const enqueue = (idx: number) => {
      if (visited[idx]) return;
      if (!isBackdropPixel(idx)) return;
      visited[idx] = 1;
      queue[tail++] = idx;
    };

    for (let x = 0; x < w; x++) {
      enqueue(x);
      enqueue((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      enqueue(y * w);
      enqueue(y * w + (w - 1));
    }

    while (head < tail) {
      const idx = queue[head++];
      cleared[idx] = 1;
      data[idx * 4 + 3] = 0;

      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) enqueue(idx - 1);
      if (x < w - 1) enqueue(idx + 1);
      if (y > 0) enqueue(idx - w);
      if (y < h - 1) enqueue(idx + w);
    }

    // Soften 1px anti-aliased fringe along cleared edge to eliminate white halos
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (cleared[idx]) continue;
        const hasClearedNeighbor =
          cleared[idx - 1] || cleared[idx + 1] || cleared[idx - w] || cleared[idx + w];
        if (hasClearedNeighbor) {
          const p = idx * 4;
          const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
          if (lum > 205) {
            data[p + 3] = Math.round(data[p + 3] * 0.35);
          }
        }
      }
    }

    wctx.putImageData(imgData, 0, 0);

    // Paint centered cutout with subtle studio rim glow onto the 1024x1024 canvas
    ctx.clearRect(0, 0, size, size);
    const pad = 36;
    const scale = Math.min((size - pad * 2) / w, (size - pad * 2) / h);
    const drawW = w * scale;
    const drawH = h * scale;
    const drawX = (size - drawW) / 2;
    const drawY = (size - drawH) / 2;

    ctx.save();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 24;
    ctx.drawImage(work, drawX, drawY, drawW, drawH);
    ctx.restore();

    texture.needsUpdate = true;
  };
  img.src = imageUrl;

  return texture;
}

const GEAR_DEPTH_OFFSETS = [-0.05, -0.03, -0.01, 0.01, 0.03];

function CinemaCameraRig({
  scrollProgressRef,
  rawScrollRef,
  scrollBurstRef,
  scrollDirRef,
  pointerRef,
  reducedMotion,
}: CameraRigProps) {
  const { gl } = useThree();
  const rootGroup = useRef<THREE.Group>(null);
  const lensGroup = useRef<THREE.Group>(null);
  const focusRingRef = useRef<THREE.Mesh>(null);
  const irisRingRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const capcutGroupRef = useRef<THREE.Group>(null);
  const premiereGroupRef = useRef<THREE.Group>(null);
  const photoshopGroupRef = useRef<THREE.Group>(null);

  const canonGroupRef = useRef<THREE.Group>(null);
  const gimbalGroupRef = useRef<THREE.Group>(null);

  // Reusable math helpers outside render loop (zero GC)
  const targetRot = useMemo(() => new THREE.Vector2(), []);
  const smoothedScrollRef = useRef(0);
  const logoTargetPos = useMemo(() => new THREE.Vector3(), []);

  // Procedural extruded body geometry
  const bodyGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const w = 1.15;
    const h = 0.72;
    const r = 0.08;
    shape.moveTo(-w + r, -h);
    shape.lineTo(w - r, -h);
    shape.quadraticCurveTo(w, -h, w, -h + r);
    shape.lineTo(w, h - r);
    shape.quadraticCurveTo(w, h, w - r, h);
    shape.lineTo(-w + r, h);
    shape.quadraticCurveTo(-w, h, -w, h - r);
    shape.lineTo(-w, -h + r);
    shape.quadraticCurveTo(-w, -h, -w + r, -h);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.7,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    geo.center();
    return geo;
  }, []);

  // Procedural Lathe lens housing
  const lensBarrelGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.42, 0),
      new THREE.Vector2(0.46, 0.08),
      new THREE.Vector2(0.46, 0.35),
      new THREE.Vector2(0.51, 0.42),
      new THREE.Vector2(0.51, 0.75),
      new THREE.Vector2(0.54, 0.82),
      new THREE.Vector2(0.54, 1.12),
      new THREE.Vector2(0.47, 1.16),
      new THREE.Vector2(0.44, 1.05),
    ];
    return new THREE.LatheGeometry(pts, 48);
  }, []);

  // Matte box chamfered hood
  const matteBoxGeometry = useMemo(() => {
    const outer = new THREE.Shape();
    outer.moveTo(-0.78, -0.54);
    outer.lineTo(0.78, -0.54);
    outer.lineTo(0.78, 0.54);
    outer.lineTo(-0.78, 0.54);
    outer.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-0.62, -0.4);
    hole.lineTo(0.62, -0.4);
    hole.lineTo(0.62, 0.4);
    hole.lineTo(-0.62, 0.4);
    hole.closePath();
    outer.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(outer, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }, []);

  // Beveled rounded-square medallion chassis for flying software logos
  const badgeBodyGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const s = 0.28;
    const r = 0.065;
    shape.moveTo(-s + r, -s);
    shape.lineTo(s - r, -s);
    shape.quadraticCurveTo(s, -s, s, -s + r);
    shape.lineTo(s, s - r);
    shape.quadraticCurveTo(s, s, s - r, s);
    shape.lineTo(-s + r, s);
    shape.quadraticCurveTo(-s, s, -s, s - r);
    shape.lineTo(-s, -s + r);
    shape.quadraticCurveTo(-s, -s, -s + r, -s);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    geo.center();
    return geo;
  }, []);

  const badgeFaceGeometry = useMemo(() => new THREE.PlaneGeometry(0.5, 0.5), []);

  // Plane geometry for floating borderless 3D Canon R10 & Smartphone Gimbal cutouts
  const gearCutoutGeometry = useMemo(() => new THREE.PlaneGeometry(1.18, 1.18), []);

  // Floating ember particles
  const particleGeometry = useMemo(() => {
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  // Materials & procedural CanvasTextures
  const { materials, logoTextures, logoMaterials } = useMemo(() => {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: '#151517',
      roughness: 0.42,
      metalness: 0.72,
    });
    const anodizedDark = new THREE.MeshStandardMaterial({
      color: '#0c0c0e',
      roughness: 0.65,
      metalness: 0.35,
    });
    const brushedTitanium = new THREE.MeshPhysicalMaterial({
      color: '#9aa0a8',
      roughness: 0.18,
      metalness: 0.94,
      clearcoat: 0.4,
    });
    const orangeGlow = new THREE.MeshStandardMaterial({
      color: '#FF6A00',
      emissive: '#FF6A00',
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.4,
    });
    const amberGlow = new THREE.MeshStandardMaterial({
      color: '#FF9D42',
      emissive: '#FF9D42',
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.5,
    });
    const lensGlass = new THREE.MeshPhysicalMaterial({
      color: '#1a0e05',
      roughness: 0.04,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      ior: 1.65,
      reflectivity: 1.0,
      transparent: true,
      opacity: 0.78,
    });
    const screenMat = new THREE.MeshStandardMaterial({
      color: '#101010',
      emissive: '#FF6A00',
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.2,
    });

    const maxAnisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 8);
    const capcutTex = createLogoCanvasTexture('capcut', maxAnisotropy);
    const premiereTex = createLogoCanvasTexture('premiere', maxAnisotropy);
    const photoshopTex = createLogoCanvasTexture('photoshop', maxAnisotropy);

    const canonCutoutTex = createGearCutoutTexture(
      '/assets/aistudio/image_cddeaf0c.png',
      'rgba(255, 106, 0, 0.36)',
      maxAnisotropy
    );
    const gimbalCutoutTex = createGearCutoutTexture(
      '/assets/aistudio/image_a3f6ca5b.png',
      'rgba(255, 157, 66, 0.34)',
      maxAnisotropy
    );

    const makeFaceMat = (tex: THREE.CanvasTexture, emissiveHex: string) =>
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: emissiveHex,
        emissiveIntensity: 0.45,
        roughness: 0.18,
        metalness: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });

    const makeCutoutMat = (tex: THREE.CanvasTexture) =>
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: '#ffffff',
        emissiveIntensity: 0.22,
        transparent: true,
        alphaTest: 0.05,
        roughness: 0.26,
        metalness: 0.1,
        side: THREE.DoubleSide,
      });

    const makeDepthSliceMat = (tex: THREE.CanvasTexture, tintHex: string) =>
      new THREE.MeshStandardMaterial({
        map: tex,
        color: tintHex,
        transparent: true,
        alphaTest: 0.25,
        roughness: 0.45,
        metalness: 0.6,
        side: THREE.DoubleSide,
      });

    return {
      materials: { bodyMat, anodizedDark, brushedTitanium, orangeGlow, amberGlow, lensGlass, screenMat },
      logoTextures: [
        capcutTex,
        premiereTex,
        photoshopTex,
        canonCutoutTex,
        gimbalCutoutTex,
      ],
      logoMaterials: {
        capcutFace: makeFaceMat(capcutTex, '#ffffff'),
        premiereFace: makeFaceMat(premiereTex, '#9999FF'),
        photoshopFace: makeFaceMat(photoshopTex, '#31A8FF'),
        canonCutout: makeCutoutMat(canonCutoutTex),
        canonDepth: makeDepthSliceMat(canonCutoutTex, '#1b1d23'),
        gimbalCutout: makeCutoutMat(gimbalCutoutTex),
        gimbalDepth: makeDepthSliceMat(gimbalCutoutTex, '#2b2e35'),
      },
    };
  }, [gl]);

  useEffect(() => {
    return () => {
      bodyGeometry.dispose();
      lensBarrelGeometry.dispose();
      matteBoxGeometry.dispose();
      badgeBodyGeometry.dispose();
      badgeFaceGeometry.dispose();
      gearCutoutGeometry.dispose();
      particleGeometry.dispose();
      logoTextures.forEach((tex) => tex.dispose());
      Object.values(materials).forEach((m) => m.dispose());
      Object.values(logoMaterials).forEach((m) => m.dispose());
    };
  }, [
    bodyGeometry,
    lensBarrelGeometry,
    matteBoxGeometry,
    badgeBodyGeometry,
    badgeFaceGeometry,
    gearCutoutGeometry,
    particleGeometry,
    logoTextures,
    materials,
    logoMaterials,
  ]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const scroll = scrollProgressRef.current;

    // Smoothly track raw cumulative scroll angle & decay scroll flight burst
    smoothedScrollRef.current = THREE.MathUtils.damp(
      smoothedScrollRef.current,
      rawScrollRef.current,
      5.5,
      delta
    );
    scrollBurstRef.current = THREE.MathUtils.damp(scrollBurstRef.current, 0, 3.4, delta);

    const scrollAngle = smoothedScrollRef.current;
    const burst = scrollBurstRef.current;
    const scrollDir = scrollDirRef.current;

    if (rootGroup.current) {
      const floatY = reducedMotion ? 0 : Math.sin(t * 1.1) * 0.09;
      const scrollShiftX = scroll * -0.85;
      const scrollShiftZ = Math.sin(scroll * Math.PI) * 0.65;

      rootGroup.current.position.y = THREE.MathUtils.damp(rootGroup.current.position.y, floatY, 4, delta);
      rootGroup.current.position.x = THREE.MathUtils.damp(rootGroup.current.position.x, scrollShiftX, 4, delta);
      rootGroup.current.position.z = THREE.MathUtils.damp(rootGroup.current.position.z, scrollShiftZ, 4, delta);

      const idleSpin = reducedMotion ? -0.42 : -0.45 + Math.sin(t * 0.35) * 0.18 + scroll * 1.35;
      targetRot.set(
        pointerRef.current.y * 0.14 + scroll * 0.18,
        idleSpin + pointerRef.current.x * 0.24
      );
      rootGroup.current.rotation.x = THREE.MathUtils.damp(rootGroup.current.rotation.x, targetRot.x, 4, delta);
      rootGroup.current.rotation.y = THREE.MathUtils.damp(rootGroup.current.rotation.y, targetRot.y, 4, delta);
    }

    if (!reducedMotion) {
      if (lensGroup.current) {
        lensGroup.current.rotation.z = t * 0.22 + scroll * 1.8;
      }
      if (focusRingRef.current) {
        focusRingRef.current.rotation.y = Math.sin(t * 0.8) * 0.6;
      }
      if (irisRingRef.current) {
        irisRingRef.current.rotation.y = -t * 0.55;
      }
      if (particlesRef.current) {
        particlesRef.current.rotation.y = t * 0.03 + scrollAngle * 0.12;
      }
    }

    // Scroll-driven flying trajectories for CapCut, Premiere Pro, and Photoshop 3D logos
    const animateFlyingLogo = (
      group: THREE.Group | null,
      phaseOffset: number,
      orbitRadiusX: number,
      orbitRadiusY: number,
      depthAmplitude: number,
      scrollSpeed: number,
      tiltBias: number
    ) => {
      if (!group) return;
      if (reducedMotion) {
        group.position.set(
          Math.cos(phaseOffset) * 1.85,
          Math.sin(phaseOffset) * 0.85,
          0.9
        );
        group.rotation.set(0, -0.25, 0);
        return;
      }

      // Advance along a 3D flight helix on every scroll + gentle idle glide
      const angle = phaseOffset + t * 0.42 + scrollAngle * scrollSpeed;
      const burstLift = burst * 0.45;
      const swoopX = Math.cos(angle) * (orbitRadiusX + burst * 0.55);
      const swoopY = Math.sin(angle * 1.35 + phaseOffset) * orbitRadiusY + burstLift * Math.sin(angle);
      const swoopZ = Math.sin(angle) * depthAmplitude + 0.55 + burst * 0.35;

      logoTargetPos.set(swoopX, swoopY, swoopZ);

      group.position.x = THREE.MathUtils.damp(group.position.x, logoTargetPos.x, 6.5, delta);
      group.position.y = THREE.MathUtils.damp(group.position.y, logoTargetPos.y, 6.5, delta);
      group.position.z = THREE.MathUtils.damp(group.position.z, logoTargetPos.z, 6.5, delta);

      // Dynamic banking & spin while flying on scroll
      const targetRotY = Math.sin(angle) * 0.55 + pointerRef.current.x * 0.25 + burst * 1.3 * scrollDir;
      const targetRotX = Math.cos(angle * 1.2) * 0.22 + pointerRef.current.y * 0.15;
      const targetRotZ = Math.sin(angle + tiltBias) * 0.16 + burst * 0.28 * scrollDir;

      group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, 6, delta);
      group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, 6, delta);
      group.rotation.z = THREE.MathUtils.damp(group.rotation.z, targetRotZ, 6, delta);

      const targetScale = 1 + burst * 0.14;
      const nextScale = THREE.MathUtils.damp(group.scale.x, targetScale, 8, delta);
      group.scale.setScalar(nextScale);
    };

    animateFlyingLogo(capcutGroupRef.current, 0.35, 2.05, 0.95, 1.05, 1.45, 0.2);
    animateFlyingLogo(premiereGroupRef.current, 2.45, 2.15, 1.05, 1.15, 1.75, -0.4);
    animateFlyingLogo(photoshopGroupRef.current, 4.55, 1.95, 0.92, 1.0, 1.6, 0.5);

    // Animate borderless 3D Canon EOS R10 & Smartphone Gimbal cutouts
    const animateGearShowcase = (
      group: THREE.Group | null,
      phaseOffset: number,
      orbitRadiusX: number,
      orbitRadiusY: number,
      depthAmplitude: number,
      scrollSpeed: number,
      tiltBias: number
    ) => {
      if (!group) return;
      if (reducedMotion) {
        group.position.set(
          Math.cos(phaseOffset) * 1.55,
          Math.sin(phaseOffset) * 0.72,
          1.1
        );
        group.rotation.set(0, -0.22, 0);
        return;
      }

      const angle = phaseOffset + t * 0.38 + scrollAngle * scrollSpeed;
      const swoopX = Math.cos(angle) * (orbitRadiusX + burst * 0.48);
      const swoopY = Math.sin(angle * 1.25 + phaseOffset) * orbitRadiusY + burst * 0.38 * Math.cos(angle);
      const swoopZ = Math.sin(angle) * depthAmplitude + 0.72 + burst * 0.32;

      logoTargetPos.set(swoopX, swoopY, swoopZ);

      group.position.x = THREE.MathUtils.damp(group.position.x, logoTargetPos.x, 6, delta);
      group.position.y = THREE.MathUtils.damp(group.position.y, logoTargetPos.y, 6, delta);
      group.position.z = THREE.MathUtils.damp(group.position.z, logoTargetPos.z, 6, delta);

      const targetRotY =
        Math.sin(angle) * 0.48 + pointerRef.current.x * 0.28 + burst * 1.05 * scrollDir;
      const targetRotX =
        Math.cos(angle * 1.15) * 0.18 + pointerRef.current.y * 0.18;
      const targetRotZ =
        Math.sin(angle + tiltBias) * 0.12 + burst * 0.18 * scrollDir;

      group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, 5.5, delta);
      group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, 5.5, delta);
      group.rotation.z = THREE.MathUtils.damp(group.rotation.z, targetRotZ, 5.5, delta);

      const targetScale = 1 + burst * 0.12;
      const nextScale = THREE.MathUtils.damp(group.scale.x, targetScale, 8, delta);
      group.scale.setScalar(nextScale);
    };

    animateGearShowcase(canonGroupRef.current, 1.35, 1.72, 0.88, 0.95, 1.35, 0.35);
    animateGearShowcase(gimbalGroupRef.current, 3.85, 1.78, 0.94, 0.92, 1.55, -0.35);
  });

  return (
    <>
      <fog attach="fog" args={['#080808', 6, 18]} />
      <hemisphereLight args={['#2b3344', '#080808', 0.65]} />
      <directionalLight position={[4, 5, 5]} intensity={2.2} color="#fff4ea" castShadow />
      <spotLight position={[-4.5, 3, 3.5]} angle={0.55} penumbra={0.8} intensity={42} color="#FF6A00" />
      <pointLight position={[1.5, -2.5, 3.2]} intensity={14} color="#FF9D42" />
      <pointLight position={[0, 1.8, -3.5]} intensity={16} color="#FF6A00" />

      <group ref={rootGroup} position={[0, 0, 0]} scale={0.95}>
        {/* 1. Primary Cinema Camera Body */}
        <mesh geometry={bodyGeometry} material={materials.bodyMat} castShadow receiveShadow />

        {/* 2. Side Cooling Louver Plate */}
        <mesh position={[1.19, 0.04, -0.08]} material={materials.anodizedDark}>
          <boxGeometry args={[0.06, 0.92, 1.15]} />
        </mesh>
        {[-0.28, -0.1, 0.08, 0.26].map((zOff, idx) => (
          <mesh key={idx} position={[1.22, 0.04, zOff]} material={materials.brushedTitanium}>
            <boxGeometry args={[0.02, 0.64, 0.06]} />
          </mesh>
        ))}

        {/* 3. Brushed Titanium PL Lens Mount Collar */}
        <mesh position={[0, 0.05, 0.92]} rotation={[Math.PI / 2, 0, 0]} material={materials.brushedTitanium}>
          <cylinderGeometry args={[0.56, 0.58, 0.14, 48]} />
        </mesh>

        {/* 4. Rotating Anamorphic Prime Lens Assembly */}
        <group ref={lensGroup} position={[0, 0.05, 0.95]}>
          <mesh
            geometry={lensBarrelGeometry}
            material={materials.anodizedDark}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          />

          {/* Glowing Primary Orange Circular Lens Ring */}
          <mesh position={[0, 0, 0.62]} material={materials.orangeGlow}>
            <torusGeometry args={[0.525, 0.018, 16, 64]} />
          </mesh>

          {/* Secondary Amber Calibration Ring */}
          <mesh ref={focusRingRef} position={[0, 0, 0.34]} material={materials.amberGlow}>
            <torusGeometry args={[0.475, 0.012, 16, 64]} />
          </mesh>

          {/* Knurled Titanium Focus Gear Ring */}
          <mesh ref={irisRingRef} position={[0, 0, 0.88]} rotation={[Math.PI / 2, 0, 0]} material={materials.brushedTitanium}>
            <cylinderGeometry args={[0.555, 0.555, 0.14, 36]} />
          </mesh>

          {/* Inner Orange Optical Aperture Glow Ring */}
          <mesh position={[0, 0, 1.06]} material={materials.orangeGlow}>
            <torusGeometry args={[0.37, 0.014, 16, 64]} />
          </mesh>

          {/* Optical Meniscus Glass Element */}
          <mesh position={[0, 0, 1.04]} material={materials.lensGlass}>
            <sphereGeometry args={[0.41, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.38]} />
          </mesh>

          {/* Carbon Matte Box Hood */}
          <mesh position={[0, 0, 1.24]} geometry={matteBoxGeometry} material={materials.anodizedDark} />
        </group>

        {/* 5. Top Handle Assembly & Tally Lamp */}
        <group position={[0, 0.94, 0.02]}>
          <mesh position={[0, 0.12, 0]} material={materials.anodizedDark}>
            <boxGeometry args={[0.24, 0.14, 1.48]} />
          </mesh>
          <mesh position={[0, -0.02, 0.45]} material={materials.brushedTitanium}>
            <boxGeometry args={[0.2, 0.22, 0.16]} />
          </mesh>
          <mesh position={[0, -0.02, -0.45]} material={materials.brushedTitanium}>
            <boxGeometry args={[0.2, 0.22, 0.16]} />
          </mesh>
          {/* Glowing Tally Indicator */}
          <mesh position={[0, 0.16, 0.72]} material={materials.orangeGlow}>
            <boxGeometry args={[0.12, 0.05, 0.06]} />
          </mesh>
        </group>

        {/* 6. Articulated Director Monitor */}
        <group position={[-0.95, 0.92, 0.35]} rotation={[0.15, 0.45, 0]}>
          <mesh material={materials.anodizedDark}>
            <boxGeometry args={[0.85, 0.54, 0.08]} />
          </mesh>
          <mesh position={[0, 0, 0.045]} material={materials.screenMat}>
            <planeGeometry args={[0.74, 0.44]} />
          </mesh>
          <mesh position={[0, -0.14, 0.05]} material={materials.orangeGlow}>
            <planeGeometry args={[0.56, 0.025]} />
          </mesh>
        </group>

        {/* 7. Rear V-Mount Battery Pack */}
        <group position={[0, 0.04, -1.08]}>
          <mesh material={materials.anodizedDark}>
            <boxGeometry args={[1.15, 1.12, 0.42]} />
          </mesh>
          <mesh position={[0.42, 0.32, -0.22]} material={materials.orangeGlow}>
            <boxGeometry args={[0.14, 0.05, 0.02]} />
          </mesh>
        </group>

        {/* 8. Baseplate & Twin 15mm Carbon Rails */}
        <mesh position={[0, -0.84, 0.05]} material={materials.anodizedDark}>
          <boxGeometry args={[1.25, 0.18, 1.6]} />
        </mesh>
        <mesh position={[-0.38, -0.84, 0.85]} rotation={[Math.PI / 2, 0, 0]} material={materials.brushedTitanium}>
          <cylinderGeometry args={[0.055, 0.055, 2.55, 20]} />
        </mesh>
        <mesh position={[0.38, -0.84, 0.85]} rotation={[Math.PI / 2, 0, 0]} material={materials.brushedTitanium}>
          <cylinderGeometry args={[0.055, 0.055, 2.55, 20]} />
        </mesh>

        {/* 9. Follow Focus Wheel */}
        <group position={[-0.78, -0.45, 1.38]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={materials.anodizedDark}>
            <cylinderGeometry args={[0.28, 0.28, 0.14, 32]} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]} position={[-0.075, 0, 0]} material={materials.orangeGlow}>
            <torusGeometry args={[0.24, 0.012, 12, 48]} />
          </mesh>
        </group>
      </group>

      {/* Flying Software Logo Tiles (CapCut, Premiere Pro, Photoshop) */}
      {/* 1. CapCut 3D Tile */}
      <group ref={capcutGroupRef} position={[1.85, 0.72, 0.9]}>
        <mesh geometry={badgeBodyGeometry} material={materials.anodizedDark} castShadow />
        <mesh position={[0, 0, 0.046]} geometry={badgeFaceGeometry} material={logoMaterials.capcutFace} />
        <mesh position={[0, 0, -0.046]} rotation={[0, Math.PI, 0]} geometry={badgeFaceGeometry} material={logoMaterials.capcutFace} />
      </group>

      {/* 2. Adobe Premiere Pro (Pr) 3D Tile */}
      <group ref={premiereGroupRef} position={[-1.75, 0.85, 0.7]}>
        <mesh geometry={badgeBodyGeometry} material={materials.anodizedDark} castShadow />
        <mesh position={[0, 0, 0.046]} geometry={badgeFaceGeometry} material={logoMaterials.premiereFace} />
        <mesh position={[0, 0, -0.046]} rotation={[0, Math.PI, 0]} geometry={badgeFaceGeometry} material={logoMaterials.premiereFace} />
      </group>

      {/* 3. Adobe Photoshop (Ps) 3D Tile */}
      <group ref={photoshopGroupRef} position={[1.5, -0.95, 0.95]}>
        <mesh geometry={badgeBodyGeometry} material={materials.anodizedDark} castShadow />
        <mesh position={[0, 0, 0.046]} geometry={badgeFaceGeometry} material={logoMaterials.photoshopFace} />
        <mesh position={[0, 0, -0.046]} rotation={[0, Math.PI, 0]} geometry={badgeFaceGeometry} material={logoMaterials.photoshopFace} />
      </group>

      {/* Flying 3D Studio Gear Cutouts (Canon EOS R10 & Smartphone Gimbal — Zero Borders) */}
      {/* 1. Canon EOS R10 3D Cutout */}
      <group ref={canonGroupRef} position={[-1.45, -0.78, 1.05]}>
        {GEAR_DEPTH_OFFSETS.map((zOff, idx) => (
          <mesh key={idx} position={[0, 0, zOff]} geometry={gearCutoutGeometry} material={logoMaterials.canonDepth} />
        ))}
        <mesh position={[0, 0, 0.046]} geometry={gearCutoutGeometry} material={logoMaterials.canonCutout} castShadow />
        <mesh position={[0, 0, -0.066]} rotation={[0, Math.PI, 0]} geometry={gearCutoutGeometry} material={logoMaterials.canonCutout} />
      </group>

      {/* 2. Smartphone Gimbal 3D Cutout */}
      <group ref={gimbalGroupRef} position={[1.48, 0.85, 0.95]}>
        {GEAR_DEPTH_OFFSETS.map((zOff, idx) => (
          <mesh key={idx} position={[0, 0, zOff]} geometry={gearCutoutGeometry} material={logoMaterials.gimbalDepth} />
        ))}
        <mesh position={[0, 0, 0.046]} geometry={gearCutoutGeometry} material={logoMaterials.gimbalCutout} castShadow />
        <mesh position={[0, 0, -0.066]} rotation={[0, Math.PI, 0]} geometry={gearCutoutGeometry} material={logoMaterials.gimbalCutout} />
      </group>

      {/* Orbital Orange Light Streak Rings */}
      <mesh rotation={[Math.PI / 2.4, 0.2, 0]} position={[0, -0.4, -0.8]}>
        <torusGeometry args={[2.8, 0.008, 12, 96]} />
        <meshBasicMaterial color="#FF6A00" transparent opacity={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 1.9, -0.35, 0]} position={[0, 0.2, -1.2]}>
        <torusGeometry args={[3.5, 0.006, 12, 96]} />
        <meshBasicMaterial color="#FF9D42" transparent opacity={0.22} />
      </mesh>

      {/* Floating Cinematic Dust Particles */}
      <points ref={particlesRef} geometry={particleGeometry}>
        <pointsMaterial size={0.045} color="#FF9D42" transparent opacity={0.65} sizeAttenuation />
      </points>
    </>
  );
}

export function CameraScene() {
  const scrollProgressRef = useRef(0);
  const rawScrollRef = useRef(0);
  const scrollBurstRef = useRef(0);
  const scrollDirRef = useRef(1);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqMobile = window.matchMedia('(max-width: 767px)');
    setReducedMotion(mqMotion.matches);
    setIsMobileViewport(mqMobile.matches);

    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    const onMobileChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    mqMotion.addEventListener('change', onMotionChange);
    mqMobile.addEventListener('change', onMobileChange);

    let lastScrollY = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      const deltaY = currentY - lastScrollY;
      lastScrollY = currentY;

      const maxScroll = Math.max(window.innerHeight * 1.4, 1);
      scrollProgressRef.current = Math.min(Math.max(currentY / maxScroll, 0), 1);
      rawScrollRef.current = currentY * 0.012;

      if (Math.abs(deltaY) > 0) {
        scrollDirRef.current = deltaY >= 0 ? 1 : -1;
        const kick = Math.min(Math.abs(deltaY) * 0.018, 0.75);
        scrollBurstRef.current = Math.min(scrollBurstRef.current + kick, 1.65);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      mqMotion.removeEventListener('change', onMotionChange);
      mqMobile.removeEventListener('change', onMobileChange);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  if (contextLost || (isMobileViewport && reducedMotion)) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-radial from-[#FF6A00]/20 via-[#080808] to-[#080808]">
        <div className="relative w-64 h-64 rounded-full border border-[#FF6A00]/40 flex items-center justify-center">
          <div className="w-44 h-44 rounded-full border-2 border-[#FF6A00] flex items-center justify-center">
            <div className="w-24 h-24 rounded-full bg-[#111111] border border-white/15 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-[#FF6A00]/80" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : isMobileViewport ? [1, 1.5] : [1, 2]}
        camera={{ position: [0.4, 0.25, 4.9], fov: 40, near: 0.1, far: 50 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          dom.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          dom.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <StudioEnvironment />
        <CinemaCameraRig
          scrollProgressRef={scrollProgressRef}
          rawScrollRef={rawScrollRef}
          scrollBurstRef={scrollBurstRef}
          scrollDirRef={scrollDirRef}
          pointerRef={pointerRef}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
