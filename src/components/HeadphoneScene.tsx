import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { HEADPHONE_FINISHES, HOTSPOT_SPECS } from '../data/catalog';
import { FinishId, HotspotSpec, LightingMood, ThemeMode } from '../types';
import {
  createBrushedMetalRoughnessTexture,
  createContactShadowTexture,
  createLeatherGrainTexture,
  createPerforatedMeshTexture,
} from '../utils/proceduralTextures';
import { detectSoftwareWebGL, isWebGLAvailable } from '../utils/webgl';

// Pre-allocated math helpers outside frame loop to avoid GC
const _targetShellColor = new THREE.Color();
const _targetYokeColor = new THREE.Color();
const _targetCushionColor = new THREE.Color();
const _targetAccentColor = new THREE.Color();
const _targetRimColor = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _targetKeyColor = new THREE.Color();
const _targetFillColor = new THREE.Color();
const _targetNeonColor = new THREE.Color();
const _targetRingColor = new THREE.Color();
const _targetFogColor = new THREE.Color();

interface HeadphoneSceneProps {
  theme: ThemeMode;
  finishId: FinishId;
  lightingMood: LightingMood;
  isExploded: boolean;
  activeHotspotId: string | null;
  onSelectHotspot: (id: string | null) => void;
  resetSignal: number;
  isAutoSpin: boolean;
  isOrbiting360: boolean;
  orbit360Trigger: number;
  onOrbit360End: () => void;
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      envTarget.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);

  return null;
}

function HeadphoneAssembly({
  theme,
  finishId,
  lightingMood,
  isExploded,
  activeHotspotId,
  onSelectHotspot,
  resetSignal,
  isAutoSpin,
  isOrbiting360,
  orbit360Trigger,
  onOrbit360End,
  scrollProgressRef,
  reducedMotion,
  isSoftwareGl,
}: HeadphoneSceneProps & { isSoftwareGl: boolean }) {
  const { gl, camera, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const rootGroupRef = useRef<THREE.Group>(null);
  const headbandGroupRef = useRef<THREE.Group>(null);
  const leftYokeRef = useRef<THREE.Group>(null);
  const rightYokeRef = useRef<THREE.Group>(null);
  const leftShellRef = useRef<THREE.Group>(null);
  const rightShellRef = useRef<THREE.Group>(null);
  const leftDriverRef = useRef<THREE.Group>(null);
  const rightDriverRef = useRef<THREE.Group>(null);
  const leftCushionRef = useRef<THREE.Group>(null);
  const rightCushionRef = useRef<THREE.Group>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.SpotLight>(null);
  const neonLightRef = useRef<THREE.PointLight>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const ring1MatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ring2MatRef = useRef<THREE.MeshBasicMaterial>(null);

  const explodeProgressRef = useRef(0);
  const resettingCameraRef = useRef(false);
  const userInteractingRef = useRef(false);
  const orbitActiveRef = useRef(false);
  const orbitElapsedRef = useRef(0);
  const orbitStartCamRef = useRef({ x: -0.45, y: 0.36, z: 3.85 });
  const orbitStartTargetRef = useRef({ x: -0.45, y: 0.12, z: 0 });
  const hotspotRefs = useRef<Record<string, THREE.Group | null>>({});

  const finish = HEADPHONE_FINISHES[finishId];

  // Trigger smooth camera reset when resetSignal increments
  useEffect(() => {
    if (resetSignal > 0) {
      orbitActiveRef.current = false;
      resettingCameraRef.current = true;
    }
  }, [resetSignal]);

  // Trigger 8-second 360-degree camera orbit
  useEffect(() => {
    if (orbit360Trigger > 0 && isOrbiting360) {
      resettingCameraRef.current = false;
      orbitActiveRef.current = true;
      orbitElapsedRef.current = 0;
      orbitStartCamRef.current = {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      };
      if (controlsRef.current) {
        orbitStartTargetRef.current = {
          x: controlsRef.current.target.x,
          y: controlsRef.current.target.y,
          z: controlsRef.current.target.z,
        };
      }
    } else if (!isOrbiting360 && orbitActiveRef.current) {
      orbitActiveRef.current = false;
      resettingCameraRef.current = true;
    }
  }, [orbit360Trigger, isOrbiting360, camera]);

  // Procedural textures with cleanup
  const textures = useMemo(() => {
    const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);
    return {
      perforated: createPerforatedMeshTexture(maxAniso),
      brushed: createBrushedMetalRoughnessTexture(maxAniso),
      leather: createLeatherGrainTexture(maxAniso),
      shadow: createContactShadowTexture(),
    };
  }, [gl]);

  useEffect(() => {
    return () => {
      textures.perforated.dispose();
      textures.brushed.dispose();
      textures.leather.dispose();
      textures.shadow.dispose();
    };
  }, [textures]);

  // Procedural PBR materials updated smoothly in useFrame
  const materials = useMemo(() => {
    const shell = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(finish.shellColor),
      metalness: finish.metalness,
      roughness: finish.roughness,
      roughnessMap: textures.brushed,
      clearcoat: finish.clearcoat,
      clearcoatRoughness: 0.14,
      anisotropy: finish.anisotropy,
      envMapIntensity: 1.35,
    });

    const yoke = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(finish.yokeColor),
      metalness: 0.88,
      roughness: 0.24,
      roughnessMap: textures.brushed,
      anisotropy: 0.7,
      envMapIntensity: 1.25,
    });

    const cushion = new THREE.MeshStandardMaterial({
      color: new THREE.Color(finish.cushionColor),
      roughness: 0.82,
      metalness: 0.04,
      bumpMap: textures.leather,
      bumpScale: 0.008,
      envMapIntensity: 0.6,
    });

    const accent = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(finish.accentColor),
      metalness: 0.92,
      roughness: 0.15,
      clearcoat: 0.6,
      envMapIntensity: 1.5,
    });

    const baffle = new THREE.MeshStandardMaterial({
      map: textures.perforated,
      roughness: 0.52,
      metalness: 0.45,
      envMapIntensity: 0.9,
    });

    const copperCoil = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d97706'),
      metalness: 0.95,
      roughness: 0.2,
      envMapIntensity: 1.4,
    });

    const dome = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#cbd5e1'),
      metalness: 0.94,
      roughness: 0.12,
      iridescence: 0.35,
      iridescenceIOR: 1.4,
      envMapIntensity: 1.4,
    });

    const darkChrome = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3f3f46'),
      metalness: 0.92,
      roughness: 0.22,
      envMapIntensity: 1.2,
    });

    return { shell, yoke, cushion, accent, baffle, copperCoil, dome, darkChrome };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textures]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // Procedural sculpted geometries
  const geometries = useMemo(() => {
    // 1. Spring-steel headband outer arch
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.84, 0.26, 0),
      new THREE.Vector3(-0.76, 0.78, 0),
      new THREE.Vector3(-0.42, 1.09, 0),
      new THREE.Vector3(0, 1.18, 0),
      new THREE.Vector3(0.42, 1.09, 0),
      new THREE.Vector3(0.76, 0.78, 0),
      new THREE.Vector3(0.84, 0.26, 0),
    ]);
    const headbandArch = new THREE.TubeGeometry(archCurve, 64, 0.068, 20, false);

    // 2. Crown inner leather pad
    const padCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.6, 0.85, 0),
      new THREE.Vector3(-0.34, 1.04, 0),
      new THREE.Vector3(0, 1.11, 0),
      new THREE.Vector3(0.34, 1.04, 0),
      new THREE.Vector3(0.6, 0.85, 0),
    ]);
    const crownPad = new THREE.TubeGeometry(padCurve, 44, 0.082, 20, false);

    // 3. Yoke C-fork curve (reusable per side)
    const yokeStemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.49, 0),
      new THREE.Vector3(0.05, 0.34, 0),
      new THREE.Vector3(0.11, 0.19, 0),
    ]);
    const yokeStem = new THREE.TubeGeometry(yokeStemCurve, 20, 0.032, 14, false);

    const yokeArcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.11, 0.19, 0),
      new THREE.Vector3(0.15, 0.07, 0.26),
      new THREE.Vector3(0.08, -0.18, 0.39),
    ]);
    const yokeArcFront = new THREE.TubeGeometry(yokeArcCurve, 24, 0.024, 12, false);

    const yokeArcBackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.11, 0.19, 0),
      new THREE.Vector3(0.15, 0.07, -0.26),
      new THREE.Vector3(0.08, -0.18, -0.39),
    ]);
    const yokeArcBack = new THREE.TubeGeometry(yokeArcBackCurve, 24, 0.024, 12, false);

    // 4. Sculpted outer acoustic ear cup shell using LatheGeometry
    const lathePts = [
      new THREE.Vector2(0.001, 0.16),
      new THREE.Vector2(0.18, 0.158),
      new THREE.Vector2(0.28, 0.145),
      new THREE.Vector2(0.34, 0.115),
      new THREE.Vector2(0.38, 0.055),
      new THREE.Vector2(0.385, -0.05),
      new THREE.Vector2(0.36, -0.095),
      new THREE.Vector2(0.31, -0.095),
      new THREE.Vector2(0.29, 0.04),
      new THREE.Vector2(0.001, 0.05),
    ];
    const outerCup = new THREE.LatheGeometry(lathePts, 56);
    outerCup.computeVertexNormals();

    // 5. Accent trim ring
    const trimRing = new THREE.TorusGeometry(0.315, 0.013, 16, 64);

    // 6. Memory-foam ear cushion torus
    const cushionTorus = new THREE.TorusGeometry(0.295, 0.115, 28, 64);

    // 7. Perforated driver baffle plate
    const baffleDisc = new THREE.CylinderGeometry(0.285, 0.285, 0.024, 48);

    // 8. Driver voice coil & magnet ring
    const coilTorus = new THREE.TorusGeometry(0.135, 0.022, 16, 48);
    const magnetCollar = new THREE.CylinderGeometry(0.17, 0.17, 0.04, 40, 1, true);
    const driverDome = new THREE.SphereGeometry(0.115, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.45);

    // 9. Inner acoustic scrim cloth
    const innerScrim = new THREE.CircleGeometry(0.26, 36);

    return {
      headbandArch,
      crownPad,
      yokeStem,
      yokeArcFront,
      yokeArcBack,
      outerCup,
      trimRing,
      cushionTorus,
      baffleDisc,
      coilTorus,
      magnetCollar,
      driverDome,
      innerScrim,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const elapsed = state.clock.getElapsedTime();

    const isNeonNight = lightingMood === 'neon-night';
    const isStudioWhite = theme === 'light' && !isNeonNight;

    // 1. Smoothly interpolate finish colors and PBR properties
    _targetShellColor.set(finish.shellColor);
    _targetYokeColor.set(finish.yokeColor);
    _targetCushionColor.set(finish.cushionColor);
    _targetAccentColor.set(finish.accentColor);
    _targetRimColor.set(isNeonNight ? '#22d3ee' : finish.rimLightColor);

    const colorAlpha = 1 - Math.exp(-8 * delta);
    materials.shell.color.lerp(_targetShellColor, colorAlpha);
    materials.shell.metalness = THREE.MathUtils.damp(materials.shell.metalness, finish.metalness, 7, delta);
    materials.shell.roughness = THREE.MathUtils.damp(materials.shell.roughness, finish.roughness, 7, delta);
    materials.shell.clearcoat = THREE.MathUtils.damp(materials.shell.clearcoat, finish.clearcoat, 7, delta);
    materials.shell.anisotropy = THREE.MathUtils.damp(materials.shell.anisotropy, finish.anisotropy, 7, delta);

    materials.yoke.color.lerp(_targetYokeColor, colorAlpha);
    materials.cushion.color.lerp(_targetCushionColor, colorAlpha);
    materials.accent.color.lerp(_targetAccentColor, colorAlpha);

    // 1b. Smoothly interpolate 3D lighting mood ('Studio Light' vs 'Neon Night')
    const lightAlpha = 1 - Math.exp(-5.5 * delta);
    scene.environmentIntensity = THREE.MathUtils.damp(
      scene.environmentIntensity ?? 1,
      isNeonNight ? 0.68 : isStudioWhite ? 1.15 : 1.05,
      5.5,
      delta
    );

    if (hemiLightRef.current) {
      _targetHemiSky.set(isNeonNight ? '#22d3ee' : isStudioWhite ? '#ffffff' : '#e2e8f0');
      _targetHemiGround.set(isNeonNight ? '#1e1b4b' : isStudioWhite ? '#d4d4d8' : '#18181b');
      hemiLightRef.current.color.lerp(_targetHemiSky, lightAlpha);
      hemiLightRef.current.groundColor.lerp(_targetHemiGround, lightAlpha);
      hemiLightRef.current.intensity = THREE.MathUtils.damp(
        hemiLightRef.current.intensity,
        isNeonNight ? 0.45 : isStudioWhite ? 0.92 : 0.72,
        5.5,
        delta
      );
    }

    if (keyLightRef.current) {
      _targetKeyColor.set(isNeonNight ? '#67e8f9' : '#fff7ed');
      keyLightRef.current.color.lerp(_targetKeyColor, lightAlpha);
      keyLightRef.current.intensity = THREE.MathUtils.damp(
        keyLightRef.current.intensity,
        isNeonNight ? 1.5 : 2.6,
        5.5,
        delta
      );
    }

    if (fillLightRef.current) {
      _targetFillColor.set(isNeonNight ? '#c084fc' : '#bfdbfe');
      fillLightRef.current.color.lerp(_targetFillColor, lightAlpha);
      fillLightRef.current.intensity = THREE.MathUtils.damp(
        fillLightRef.current.intensity,
        isNeonNight ? 2.1 : 1.15,
        5.5,
        delta
      );
    }

    if (rimLightRef.current) {
      rimLightRef.current.color.lerp(_targetRimColor, lightAlpha);
      rimLightRef.current.intensity = THREE.MathUtils.damp(
        rimLightRef.current.intensity,
        isNeonNight ? finish.rimIntensity * 18 : finish.rimIntensity * 12,
        6,
        delta
      );
    }

    if (neonLightRef.current) {
      _targetNeonColor.set(isNeonNight ? '#a855f7' : '#22d3ee');
      neonLightRef.current.color.lerp(_targetNeonColor, lightAlpha);
      neonLightRef.current.intensity = THREE.MathUtils.damp(
        neonLightRef.current.intensity,
        isNeonNight ? 9.0 : 0,
        5.5,
        delta
      );
    }

    if (fogRef.current) {
      _targetFogColor.set(isNeonNight ? '#050714' : isStudioWhite ? '#f4f4f6' : '#09090b');
      fogRef.current.color.lerp(_targetFogColor, lightAlpha);
    }

    if (ring1MatRef.current && ring2MatRef.current) {
      _targetRingColor.set(isNeonNight ? '#22d3ee' : isStudioWhite ? '#18181b' : '#ffffff');
      ring1MatRef.current.color.lerp(_targetRingColor, lightAlpha);
      ring2MatRef.current.color.lerp(_targetRingColor, lightAlpha);
      ring1MatRef.current.opacity = THREE.MathUtils.damp(
        ring1MatRef.current.opacity,
        isNeonNight ? 0.22 : isStudioWhite ? 0.14 : 0.08,
        5.5,
        delta
      );
      ring2MatRef.current.opacity = THREE.MathUtils.damp(
        ring2MatRef.current.opacity,
        isNeonNight ? 0.12 : isStudioWhite ? 0.07 : 0.04,
        5.5,
        delta
      );
    }

    // 2. Smoothly damp exploded view factor (0 -> assembled, 1 -> exploded)
    const targetExplode = isExploded ? 1 : 0;
    explodeProgressRef.current = THREE.MathUtils.damp(
      explodeProgressRef.current,
      targetExplode,
      5.5,
      delta
    );
    const e = explodeProgressRef.current;

    if (headbandGroupRef.current) {
      headbandGroupRef.current.position.y = e * 0.56;
    }
    if (leftYokeRef.current && rightYokeRef.current) {
      leftYokeRef.current.position.set(-e * 0.34, e * 0.22, 0);
      rightYokeRef.current.position.set(e * 0.34, e * 0.22, 0);
    }
    if (leftShellRef.current && rightShellRef.current) {
      leftShellRef.current.position.x = -0.68 - e * 0.72;
      rightShellRef.current.position.x = 0.68 + e * 0.72;
    }
    if (leftDriverRef.current && rightDriverRef.current) {
      leftDriverRef.current.position.x = -0.61 - e * 0.28;
      rightDriverRef.current.position.x = 0.61 + e * 0.28;
    }
    if (leftCushionRef.current && rightCushionRef.current) {
      leftCushionRef.current.position.x = -0.52 + e * 0.08;
      rightCushionRef.current.position.x = 0.52 - e * 0.08;
    }

    // 3. Interpolate 3D hotspot anchor positions smoothly
    for (const spec of HOTSPOT_SPECS) {
      const grp = hotspotRefs.current[spec.id];
      if (!grp) continue;
      grp.position.set(
        THREE.MathUtils.lerp(spec.assembledPos[0], spec.explodedPos[0], e),
        THREE.MathUtils.lerp(spec.assembledPos[1], spec.explodedPos[1], e),
        THREE.MathUtils.lerp(spec.assembledPos[2], spec.explodedPos[2], e)
      );
    }

    // 4. Floating idle animation + scroll-linked presentation rotation
    if (rootGroupRef.current) {
      const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.2) * 0.045;
      const scrollVal = scrollProgressRef.current;
      const targetRotY = -0.26 + scrollVal * 0.85 + (reducedMotion ? 0 : Math.sin(elapsed * 0.45) * 0.06);
      const targetRotX = 0.06 + scrollVal * 0.18;

      rootGroupRef.current.position.y = THREE.MathUtils.damp(
        rootGroupRef.current.position.y,
        0.12 + floatY - scrollVal * 0.22,
        6,
        delta
      );
      if (!userInteractingRef.current) {
        rootGroupRef.current.rotation.y = THREE.MathUtils.damp(
          rootGroupRef.current.rotation.y,
          targetRotY,
          5,
          delta
        );
        rootGroupRef.current.rotation.x = THREE.MathUtils.damp(
          rootGroupRef.current.rotation.x,
          targetRotX,
          5,
          delta
        );
      }
    }

    // 5. Scripted 8-second smooth 360-degree camera orbit returning to default view
    if (orbitActiveRef.current && controlsRef.current) {
      const ORBIT_DURATION = 8.0;
      orbitElapsedRef.current += delta;
      const rawT = Math.min(orbitElapsedRef.current / ORBIT_DURATION, 1);
      // Smooth cosine ease-in-out for full 360° sweep
      const easedT = 0.5 - 0.5 * Math.cos(Math.PI * rawT);
      const bell = Math.sin(Math.PI * rawT);
      const blendRaw = Math.min(rawT / 0.12, 1);
      const blendIn = blendRaw * blendRaw * (3 - 2 * blendRaw);

      const isMobile = window.innerWidth < 1024;
      const defaultCamX = isMobile ? 0 : -0.45;
      const defaultCamY = 0.36;
      const defaultCamZ = isMobile ? 4.55 : 3.85;
      const defaultTargetX = isMobile ? 0 : -0.45;
      const defaultTargetY = 0.12;

      // Blend target smoothly toward center [0, 0.12, 0] mid-orbit, then back to default view
      const orbitTargetX = THREE.MathUtils.lerp(defaultTargetX, 0, bell);
      const orbitTargetY = defaultTargetY;
      const angle = easedT * Math.PI * 2;
      const radius = defaultCamZ;

      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);
      const offsetX = THREE.MathUtils.lerp(defaultCamX - defaultTargetX, 0, bell);

      const orbitCamX = orbitTargetX + offsetX + sinA * radius;
      const orbitCamY = defaultCamY + bell * 0.24;
      const orbitCamZ = cosA * radius;

      camera.position.set(
        THREE.MathUtils.lerp(orbitStartCamRef.current.x, orbitCamX, blendIn),
        THREE.MathUtils.lerp(orbitStartCamRef.current.y, orbitCamY, blendIn),
        THREE.MathUtils.lerp(orbitStartCamRef.current.z, orbitCamZ, blendIn)
      );

      controlsRef.current.target.set(
        THREE.MathUtils.lerp(orbitStartTargetRef.current.x, orbitTargetX, blendIn),
        THREE.MathUtils.lerp(orbitStartTargetRef.current.y, orbitTargetY, blendIn),
        THREE.MathUtils.lerp(orbitStartTargetRef.current.z, 0, blendIn)
      );
      controlsRef.current.update();

      if (rawT >= 1) {
        orbitActiveRef.current = false;
        resettingCameraRef.current = true;
        onOrbit360End();
      }
    } else if (resettingCameraRef.current && controlsRef.current) {
      // 6. Smooth camera reset transition (yields immediately if user grabs OrbitControls)
      const isMobile = window.innerWidth < 1024;
      const targetCamX = isMobile ? 0 : -0.45;
      const targetCamZ = isMobile ? 4.55 : 3.85;
      const targetLookX = isMobile ? 0 : -0.45;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 6, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.36, 6, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 6, delta);
      controlsRef.current.target.x = THREE.MathUtils.damp(controlsRef.current.target.x, targetLookX, 6, delta);
      controlsRef.current.target.y = THREE.MathUtils.damp(controlsRef.current.target.y, 0.12, 6, delta);
      controlsRef.current.target.z = THREE.MathUtils.damp(controlsRef.current.target.z, 0, 6, delta);
      controlsRef.current.update();

      if (
        Math.abs(camera.position.x - targetCamX) < 0.02 &&
        Math.abs(camera.position.y - 0.36) < 0.02 &&
        Math.abs(camera.position.z - targetCamZ) < 0.02
      ) {
        resettingCameraRef.current = false;
      }
    }
  });

  const isDesktopInitial = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
  const initialTargetX = isDesktopInitial ? -0.45 : 0;

  return (
    <>
      <StudioEnvironment />
      <fog ref={fogRef} attach="fog" args={['#09090b', 6, 15]} />

      {/* Three-Point Studio Lighting Rig + Dynamic Neon Night Preset */}
      <hemisphereLight ref={hemiLightRef} args={['#e2e8f0', '#18181b', 0.72]} />
      <directionalLight
        ref={keyLightRef}
        position={[3.8, 5.2, 4.2]}
        intensity={2.6}
        color="#fff7ed"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-camera-left={-2.5}
        shadow-camera-right={2.5}
        shadow-camera-top={2.5}
        shadow-camera-bottom={-2.5}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight ref={fillLightRef} position={[-4.2, 2.2, 2.6]} intensity={1.15} color="#bfdbfe" />
      <spotLight
        ref={rimLightRef}
        position={[-1.4, 3.2, -3.8]}
        angle={0.65}
        penumbra={0.85}
        intensity={26}
        distance={14}
        color={finish.rimLightColor}
      />
      <pointLight
        ref={neonLightRef}
        position={[2.6, -0.6, 2.4]}
        intensity={0}
        distance={11}
        decay={2}
        color="#a855f7"
      />

      {/* Interactive 360-degree Drag & Touch OrbitControls (wheel zoom disabled so page scroll stays natural) */}
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={false}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.06}
        rotateSpeed={0.85}
        autoRotate={isAutoSpin && !isOrbiting360 && !reducedMotion}
        autoRotateSpeed={1.35}
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        }}
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.78}
        target={[initialTargetX, 0.12, 0]}
        onStart={() => {
          userInteractingRef.current = true;
          resettingCameraRef.current = false;
          if (orbitActiveRef.current) {
            orbitActiveRef.current = false;
            onOrbit360End();
          }
        }}
        onEnd={() => {
          userInteractingRef.current = false;
        }}
      />

      {/* Main 12+ Part Composite Headphone Group */}
      <group ref={rootGroupRef} position={[0, 0.12, 0]}>
        {/* 1. Headband Arch & Crown Leather Cushion */}
        <group ref={headbandGroupRef}>
          <mesh geometry={geometries.headbandArch} material={materials.yoke} castShadow receiveShadow />
          <mesh geometry={geometries.crownPad} material={materials.cushion} castShadow receiveShadow />
          {/* Machined temple end-caps */}
          <mesh position={[-0.84, 0.25, 0]} rotation={[0, 0, 0.14]} material={materials.accent} castShadow>
            <cylinderGeometry args={[0.076, 0.068, 0.09, 24]} />
          </mesh>
          <mesh position={[0.84, 0.25, 0]} rotation={[0, 0, -0.14]} material={materials.accent} castShadow>
            <cylinderGeometry args={[0.076, 0.068, 0.09, 24]} />
          </mesh>
        </group>

        {/* 2. Articulated Yoke Arms (Left & Right) */}
        <group ref={leftYokeRef}>
          <group position={[-0.84, -0.22, 0]} scale={[-1, 1, 1]}>
            <mesh geometry={geometries.yokeStem} material={materials.yoke} castShadow />
            <mesh geometry={geometries.yokeArcFront} material={materials.yoke} castShadow />
            <mesh geometry={geometries.yokeArcBack} material={materials.yoke} castShadow />
            {/* Hinge pivot pins */}
            <mesh position={[0.06, -0.18, 0.395]} rotation={[Math.PI / 2, 0, 0]} material={materials.accent}>
              <cylinderGeometry args={[0.032, 0.032, 0.04, 18]} />
            </mesh>
            <mesh position={[0.06, -0.18, -0.395]} rotation={[Math.PI / 2, 0, 0]} material={materials.accent}>
              <cylinderGeometry args={[0.032, 0.032, 0.04, 18]} />
            </mesh>
          </group>
        </group>

        <group ref={rightYokeRef}>
          <group position={[0.84, -0.22, 0]}>
            <mesh geometry={geometries.yokeStem} material={materials.yoke} castShadow />
            <mesh geometry={geometries.yokeArcFront} material={materials.yoke} castShadow />
            <mesh geometry={geometries.yokeArcBack} material={materials.yoke} castShadow />
            <mesh position={[0.06, -0.18, 0.395]} rotation={[Math.PI / 2, 0, 0]} material={materials.accent}>
              <cylinderGeometry args={[0.032, 0.032, 0.04, 18]} />
            </mesh>
            <mesh position={[0.06, -0.18, -0.395]} rotation={[Math.PI / 2, 0, 0]} material={materials.accent}>
              <cylinderGeometry args={[0.032, 0.032, 0.04, 18]} />
            </mesh>
          </group>
        </group>

        {/* 3. Outer Acoustic Ear Cup Shells (Left & Right) */}
        <group ref={leftShellRef} position={[-0.68, -0.22, 0]}>
          <group rotation={[0, 0, Math.PI / 2]} scale={[1.15, 1, 0.94]}>
            <mesh geometry={geometries.outerCup} material={materials.shell} castShadow receiveShadow />
            {/* Trim Ring */}
            <mesh
              geometry={geometries.trimRing}
              material={materials.accent}
              position={[0, 0.132, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            />
            {/* Brushed Center Medallion */}
            <mesh position={[0, 0.162, 0]} material={materials.darkChrome}>
              <cylinderGeometry args={[0.145, 0.155, 0.016, 36]} />
            </mesh>
            {/* Tactile ANC & Volume Control Bar */}
            <mesh position={[0.16, 0.05, -0.355]} material={materials.accent}>
              <boxGeometry args={[0.14, 0.028, 0.025]} />
            </mesh>
            <mesh position={[-0.12, 0.05, -0.355]} material={materials.darkChrome}>
              <cylinderGeometry args={[0.02, 0.02, 0.028, 16]} />
            </mesh>
          </group>
        </group>

        <group ref={rightShellRef} position={[0.68, -0.22, 0]}>
          <group rotation={[0, 0, -Math.PI / 2]} scale={[1.15, 1, 0.94]}>
            <mesh geometry={geometries.outerCup} material={materials.shell} castShadow receiveShadow />
            <mesh
              geometry={geometries.trimRing}
              material={materials.accent}
              position={[0, 0.132, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            />
            <mesh position={[0, 0.162, 0]} material={materials.darkChrome}>
              <cylinderGeometry args={[0.145, 0.155, 0.016, 36]} />
            </mesh>
            {/* Tactile Multifunction Wheel */}
            <mesh position={[0.14, 0.05, -0.355]} rotation={[Math.PI / 2, 0, 0]} material={materials.accent}>
              <cylinderGeometry args={[0.028, 0.028, 0.032, 20]} />
            </mesh>
          </group>
        </group>

        {/* 4. 40mm Beryllium Driver & Copper Voice-Coil Assemblies */}
        <group ref={leftDriverRef} position={[-0.61, -0.22, 0]}>
          <group rotation={[0, 0, -Math.PI / 2]} scale={[1.1, 1, 0.92]}>
            <mesh geometry={geometries.baffleDisc} material={materials.baffle} />
            <mesh
              geometry={geometries.coilTorus}
              material={materials.copperCoil}
              position={[0, -0.022, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            />
            <mesh geometry={geometries.magnetCollar} material={materials.darkChrome} position={[0, -0.026, 0]} />
            <mesh
              geometry={geometries.driverDome}
              material={materials.dome}
              position={[0, 0.01, 0]}
              rotation={[Math.PI, 0, 0]}
            />
          </group>
        </group>

        <group ref={rightDriverRef} position={[0.61, -0.22, 0]}>
          <group rotation={[0, 0, Math.PI / 2]} scale={[1.1, 1, 0.92]}>
            <mesh geometry={geometries.baffleDisc} material={materials.baffle} />
            <mesh
              geometry={geometries.coilTorus}
              material={materials.copperCoil}
              position={[0, -0.022, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            />
            <mesh geometry={geometries.magnetCollar} material={materials.darkChrome} position={[0, -0.026, 0]} />
            <mesh
              geometry={geometries.driverDome}
              material={materials.dome}
              position={[0, 0.01, 0]}
              rotation={[Math.PI, 0, 0]}
            />
          </group>
        </group>

        {/* 5. Memory-Foam Lambskin Ear Cushions & Acoustic Scrims */}
        <group ref={leftCushionRef} position={[-0.52, -0.22, 0]}>
          <group rotation={[0, Math.PI / 2, 0]} scale={[0.92, 1.15, 1]}>
            <mesh geometry={geometries.cushionTorus} material={materials.cushion} castShadow receiveShadow />
            <mesh geometry={geometries.innerScrim} material={materials.baffle} position={[0, 0, 0.02]} />
          </group>
        </group>

        <group ref={rightCushionRef} position={[0.52, -0.22, 0]}>
          <group rotation={[0, -Math.PI / 2, 0]} scale={[0.92, 1.15, 1]}>
            <mesh geometry={geometries.cushionTorus} material={materials.cushion} castShadow receiveShadow />
            <mesh geometry={geometries.innerScrim} material={materials.baffle} position={[0, 0, 0.02]} />
          </group>
        </group>

        {/* 6. Floating 3D Hotspot Pins in Exploded View */}
        {HOTSPOT_SPECS.map((spec: HotspotSpec) => {
          const isSelected = activeHotspotId === spec.id;
          const isStudioWhite = theme === 'light' && lightingMood === 'studio-light';
          return (
            <group
              key={spec.id}
              ref={(el) => {
                hotspotRefs.current[spec.id] = el;
              }}
              position={spec.assembledPos}
            >
              {isExploded && (
                <Html center distanceFactor={6} zIndexRange={[20, 0]}>
                  <button
                    type="button"
                    onClick={() => onSelectHotspot(isSelected ? null : spec.id)}
                    aria-label={`Inspect ${spec.title}`}
                    className={`group flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-left transition-all duration-200 whitespace-nowrap shadow-xl cursor-pointer ${
                      isSelected
                        ? isStudioWhite
                          ? 'bg-zinc-950 text-white border-zinc-950 scale-105'
                          : 'bg-white text-zinc-950 border-white scale-105'
                        : isStudioWhite
                        ? 'bg-white/95 text-zinc-900 border-zinc-950/15 hover:border-zinc-950/40 hover:bg-white'
                        : 'bg-zinc-950/90 text-zinc-100 border-white/25 hover:border-white/60 hover:bg-zinc-900'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] font-medium tabular-nums ${
                        isSelected
                          ? isStudioWhite
                            ? 'text-cyan-300'
                            : 'text-zinc-700'
                          : isStudioWhite
                          ? 'text-cyan-700'
                          : 'text-cyan-400'
                      }`}
                    >
                      {spec.index}
                    </span>
                    <span className="text-xs font-medium tracking-tight">{spec.title}</span>
                  </button>
                </Html>
              )}
            </group>
          );
        })}
      </group>

      {/* Grounding Contact Shadow & Subtle Studio Pedestal Ring */}
      <group position={[0, -1.24, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[5.5, 5.5]} />
          <meshBasicMaterial map={textures.shadow} transparent opacity={0.75} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
          <ringGeometry args={[1.28, 1.295, 96]} />
          <meshBasicMaterial ref={ring1MatRef} color="#ffffff" transparent opacity={0.08} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
          <ringGeometry args={[1.85, 1.86, 96]} />
          <meshBasicMaterial ref={ring2MatRef} color="#ffffff" transparent opacity={0.04} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
}

export default function HeadphoneScene(props: HeadphoneSceneProps) {
  const [webglReady, setWebglReady] = useState<boolean>(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  if (!webglReady || contextLost) {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[var(--surface-page)]">
        <img
          src="/src/assets/images/product_valence_one_1795964345714.jpg"
          alt="Valence One Wireless Headphones"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain opacity-90 p-10"
        />
      </div>
    );
  }

  const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;

  return (
    <div className="relative h-full w-full cursor-grab active:cursor-grabbing">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{
          position: isDesktop ? [-0.45, 0.36, 3.85] : [0, 0.36, 4.55],
          fov: 36,
          near: 0.1,
          far: 40,
        }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          outputColorSpace: THREE.SRGBColorSpace,
          alpha: true,
        }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
            setWebglReady(true);
          });
        }}
      >
        <HeadphoneAssembly {...props} isSoftwareGl={isSoftwareGl} />
      </Canvas>
    </div>
  );
}
