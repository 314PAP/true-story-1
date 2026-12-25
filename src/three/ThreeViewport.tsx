import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clampToNearestRoom } from '../game/worldNav';
import { getUpgradeMultiplier } from '../game/rules';
import { createTexturePack, type TexturePack } from './textures';
import { buildSceneWorld, type BuiltWorld } from './sceneBuilder';
import { JobWalkController, type MoveInput } from './jobController';
import { CrewAnimator } from './crewAnimator';
import { animateCharacterWalk } from './models';
import type { GameMode, JobHudState, LevelDef, SaveData, Settings, StepId } from '../game/types';

export interface ThreeViewportProps {
  sceneMode: GameMode | 'caravan' | 'menu';
  level: LevelDef;
  runId?: number;
  activeStep: StepId;
  stepProgress: number;
  paused: boolean;
  upgrades: SaveData['upgrades'];
  quality: Settings['quality'];
  crystalVisible: boolean;
  pokornyAlert: boolean;
  pokornyCallCount?: number;
  moveMult?: number;
  moveInputRef: React.MutableRefObject<MoveInput>;
  lockMoveKeysRef?: React.MutableRefObject<boolean>;
  onJobHud: (hud: JobHudState) => void;
  onAutoStepComplete: (step: StepId) => void;
  raceStateRef?: React.MutableRefObject<{
    p1x: number;
    p1z: number;
    p2x: number;
    p2z: number;
    active: boolean;
  }>;
  burstTriggerRef?: React.MutableRefObject<number>;
}

const _vec3 = new THREE.Vector3();
const _target = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function ThreeViewport(props: ThreeViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const rebuildRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    rebuildRef.current?.();
  }, [props.sceneMode, props.level.id, props.runId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance', alpha: false });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    const baseDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(baseDpr);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('data-testid', 'game-canvas-3d');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x1f2832);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(0x1f2832, 20, 52);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.5, 85);
    camera.position.set(0, 5.8, 10.6);

    scene.add(new THREE.HemisphereLight(0xdcecff, 0x6b5b49, 1.05));
    const keyLight = new THREE.DirectionalLight(0xfff2da, 2.45);
    keyLight.position.set(7.5, 14.5, 9.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
      const mapSize = isMobile || propsRef.current.quality === 'low' ? 1024 : 2048;
      keyLight.shadow.mapSize.set(mapSize, mapSize);
      keyLight.shadow.camera.left = -12; keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12; keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0008; keyLight.shadow.normalBias = 0.04; keyLight.shadow.radius = 2.6;
    }
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x7ac8f0, 0.88);
    rimLight.position.set(-8, 6.5, -9);
    scene.add(rimLight);
    const corridorGlow = new THREE.PointLight(0xffe6b8, 1.48, 15, 1.4);
    corridorGlow.position.set(0, 3.6, -0.4);
    scene.add(corridorGlow);

    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures: TexturePack = createTexturePack(maxAniso);
    const walkCtrl = new JobWalkController();
    const crewAnim = new CrewAnimator();
    const unbindKeys = walkCtrl.bindKeys();

    // Pooled InstancedMesh particle ring buffer
    const P_COUNT = 44;
    const pGeo = new THREE.OctahedronGeometry(0.06, 0);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xf5c86b, roughness: 0.4, metalness: 0.1 });
    const particles = new THREE.InstancedMesh(pGeo, pMat, P_COUNT);
    particles.frustumCulled = false;
    scene.add(particles);
    const pData = Array.from({ length: P_COUNT }, () => ({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 }));
    let pCursor = 0;
    let lastBurst = propsRef.current.burstTriggerRef?.current ?? 0;

    const spawnBurst = (ox: number, oy: number, oz: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const p = pData[pCursor];
        pCursor = (pCursor + 1) % P_COUNT;
        p.x = ox + (Math.random() - 0.5) * 0.6;
        p.y = oy;
        p.z = oz + (Math.random() - 0.5) * 0.6;
        p.vx = (Math.random() - 0.5) * 1.6;
        p.vy = 1.0 + Math.random() * 1.5;
        p.vz = (Math.random() - 0.5) * 1.6;
        p.life = 0.55 + Math.random() * 0.4;
        p.maxLife = p.life;
      }
    };

    let activeWorld: BuiltWorld | null = null;
    const rebuildWorld = () => {
      if (activeWorld) {
        scene.remove(activeWorld.root);
        activeWorld.dispose();
      }
      const p = propsRef.current;
      skyColor.setHex(p.sceneMode === 'caravan' ? 0x6ea6d6 : 0x1f2832);
      scene.background = skyColor;
      (scene.fog as THREE.Fog).color.copy(skyColor);
      activeWorld = buildSceneWorld(p.sceneMode, p.level, textures, p.activeStep);
      scene.add(activeWorld.root);
      crewAnim.reset(p.level);
      if (p.sceneMode === 'job' || p.sceneMode === 'daily') {
        walkCtrl.resetForLevel(p.level, activeWorld, p.activeStep, p.runId ?? 0);
      }
    };
    rebuildRef.current = rebuildWorld;
    rebuildWorld();

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const onFloorPointer = (ev: PointerEvent) => {
      const p = propsRef.current;
      if (!activeWorld || p.paused || (p.sceneMode !== 'job' && p.sceneMode !== 'daily')) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);
      const hits = _raycaster.intersectObject(activeWorld.floorClickPlane, false);
      if (hits.length > 0) {
        const clamped = clampToNearestRoom(hits[0].point.x, hits[0].point.z, p.level.rooms);
        walkCtrl.setTapTarget(clamped.x, clamped.z);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onFloorPointer);

    const updateSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.fov = camera.aspect < 1 ? 66 : 50;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    const onLost = (e: Event) => e.preventDefault();
    const onRestored = () => {
      renderer.setPixelRatio(baseDpr);
      updateSize();
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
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
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const p = propsRef.current;
      const w = activeWorld;
      if (w) {
        const curBurst = p.burstTriggerRef?.current ?? 0;
        if (curBurst !== lastBurst) {
          lastBurst = curBurst;
          spawnBurst(w.pipap.position.x, 0.35, w.pipap.position.z, 10);
        }

        const k = 1 - Math.exp(-5.0 * dt);
        if (p.sceneMode === 'caravan') {
          _camGoal.set(Math.sin(elapsed * 0.22) * 1.4, 4.6, 8.6);
          _target.set(0.2, 1.0, -0.5);
          if (w.dogTail) w.dogTail.rotation.x = Math.sin(elapsed * 7) * 0.35;
          if (w.crystal) {
            w.crystal.visible = p.crystalVisible;
            w.crystal.rotation.y = elapsed * 0.9;
            w.crystal.position.y = 0.08 + Math.sin(elapsed * 2.2) * 0.05;
          }
        } else if (p.sceneMode === 'kacaky' || p.sceneMode === 'kacaky2p' || p.sceneMode === 'stairs') {
          const rs = p.raceStateRef?.current;
          if (rs) {
            w.pipap.position.x = THREE.MathUtils.lerp(w.pipap.position.x, rs.p1x, k * 2);
            w.pipap.position.z = THREE.MathUtils.lerp(w.pipap.position.z, rs.p1z, k * 2);
            w.pipap.position.y = p.sceneMode === 'stairs' ? Math.max(0, -rs.p1z * 0.188) : 0;
            if (p.sceneMode === 'stairs') {
              animateCharacterWalk(w.pipap, -rs.p1z * 2.8, rs.active ? 1 : 0);
            } else {
              animateCharacterWalk(w.pipap, elapsed * 5, rs.active ? 0.2 : 0);
              const { hipsPivot, upperBodyPivot } = w.pipap.userData as { hipsPivot?: THREE.Group; upperBodyPivot?: THREE.Group };
              if (hipsPivot) hipsPivot.position.y = 0.48 + Math.sin(elapsed * 8) * 0.015;
              if (upperBodyPivot) upperBodyPivot.rotation.x = -0.52;
            }
            if (w.pipap2) {
              w.pipap2.position.x = THREE.MathUtils.lerp(w.pipap2.position.x, rs.p2x, k * 2);
              w.pipap2.position.z = THREE.MathUtils.lerp(w.pipap2.position.z, rs.p2z, k * 2);
              animateCharacterWalk(w.pipap2, elapsed * 5, rs.active ? 0.2 : 0);
              const { hipsPivot: hp2, upperBodyPivot: ub2 } = w.pipap2.userData as { hipsPivot?: THREE.Group; upperBodyPivot?: THREE.Group };
              if (hp2) hp2.position.y = 0.48 + Math.cos(elapsed * 8) * 0.015;
              if (ub2) ub2.rotation.x = -0.52;
            }
          }
          _camGoal.set(0, w.pipap.position.y + 3.6, w.pipap.position.z + 6.1);
          _target.set(0, w.pipap.position.y + 0.85, w.pipap.position.z - 6.0);
        } else if (p.sceneMode === 'menu') {
          const isPortrait = camera.aspect < 1;
          _camGoal.set(
            Math.sin(elapsed * 0.22) * (isPortrait ? 1.2 : 2.0),
            isPortrait ? 14.5 : 12.6,
            isPortrait ? 13.8 : 11.4 + Math.cos(elapsed * 0.16) * 0.4
          );
          _target.set(0, isPortrait ? -0.4 : 0.1, 1.3);
          w.kachna.position.x = 0.85 + Math.sin(elapsed * 0.8) * 0.2;
          crewAnim.update(w.crew, dt, elapsed, 'grind', 1, 0, false, false, false);
        } else {
          const stepOrder: StepId[] = ['grind', 'vacuum', 'primer', 'layout', 'glue1', 'glue2', 'weld', 'skirting'];
          const sIdx = stepOrder.indexOf(p.activeStep);
          const showFloor = sIdx >= 4;
          const showSeams = sIdx >= 4 && sIdx < 7;
          w.floorOverlays.forEach((m) => (m.visible = showFloor));
          w.pvcRolls.forEach((r) => (r.visible = !showFloor));
          w.doormats.forEach((m) => (m.visible = sIdx >= 7));
          w.seamMeshes.forEach((m) => {
            m.visible = showSeams;
            if (showSeams && sIdx === 6) {
              const fade = Math.max(0.15, 1 - p.stepProgress / 100);
              (m.material as THREE.MeshStandardMaterial).opacity = fade;
              (m.material as THREE.MeshStandardMaterial).transparent = fade < 0.99;
              m.scale.x = fade;
            } else if (showSeams) {
              (m.material as THREE.MeshStandardMaterial).opacity = 1;
              (m.material as THREE.MeshStandardMaterial).transparent = false;
              m.scale.x = 1;
            }
          });
          pMat.color.setHex(
            p.activeStep === 'weld' ? 0xffae42 : p.activeStep === 'primer' || p.activeStep === 'glue1' || p.activeStep === 'glue2' ? 0x62e5d0 : p.activeStep === 'grind' ? 0xd9d2c5 : 0xf5c86b
          );
          const skirtCount = sIdx >= 7 ? Math.round((p.stepProgress / 100) * w.skirtingMeshes.length) : 0;
          w.skirtingMeshes.forEach((m, i) => (m.visible = i < skirtCount));
          w.pokorny.visible = Boolean(p.level.isBoss) || p.pokornyAlert;
          crewAnim.update(w.crew, dt, elapsed, p.activeStep, p.level.towerFloor ?? (p.level.isBoss ? 16 : 1), p.pokornyCallCount ?? 0, Boolean(p.level.isBoss), p.pokornyAlert, p.paused);

          const mult =
            p.activeStep === 'grind'
              ? getUpgradeMultiplier('kachna', p.upgrades.kachna)
              : p.activeStep === 'glue1' || p.activeStep === 'glue2'
                ? getUpgradeMultiplier('knife', p.upgrades.knife)
                : 1.0;

          const { px, pz } = walkCtrl.update({
            world: w,
            level: p.level,
            step: p.activeStep,
            runId: p.runId ?? 0,
            dt,
            elapsed,
            joystick: p.moveInputRef.current,
            speedMult: mult,
            moveMult: p.moveMult ?? 1.0,
            paused: p.paused,
            lockMoveKeys: Boolean(p.lockMoveKeysRef?.current),
            onBurst: (bx, by, bz) => spawnBurst(bx, by, bz, 6),
            onHud: p.onJobHud,
            onAutoStepComplete: p.onAutoStepComplete,
          });

          // Elevated cutaway camera showing top apartments, Pipap, elevators & full stairwell above bottom HUD
          const isPortrait = camera.aspect < 1;
          _camGoal.set(px * 0.4, isPortrait ? 13.8 : 11.9, pz + (isPortrait ? 10.6 : 8.8));
          _target.set(px * 0.5, 0.1, pz + 1.05);
        }

        camera.position.lerp(_camGoal, k);
        _vec3.copy(_target);
        camera.lookAt(_vec3);
      }

      for (let i = 0; i < P_COUNT; i++) {
        const pt = pData[i];
        if (pt.life > 0) {
          pt.life -= dt;
          pt.vy -= 4.2 * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.z += pt.vz * dt;
          const s = Math.max(0.001, pt.life / pt.maxLife);
          _scale.set(s, s, s);
          _vec3.set(pt.x, pt.y, pt.z);
          _mat4.compose(_vec3, _quat, _scale);
          particles.setMatrixAt(i, _mat4);
        } else {
          _scale.set(0.0001, 0.0001, 0.0001);
          _vec3.set(0, -20, 0);
          _mat4.compose(_vec3, _quat, _scale);
          particles.setMatrixAt(i, _mat4);
        }
      }
      particles.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      unbindKeys();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onFloorPointer);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      if (activeWorld) {
        scene.remove(activeWorld.root);
        activeWorld.dispose();
      }
      pGeo.dispose();
      pMat.dispose();
      textures.disposeAll();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0 w-full h-full" />;
}
