import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { computePose, validateAvatar } from 'open-bot-avatar';

// A completely custom OpenBotAvatar definition. The visible character is our own GLB,
// not an OpenBotAvatar gallery preset.
const definitionResult = validateAvatar({
  version: 1,
  id: 'static-oat-plush',
  name: 'Static — the little after-hours plush',
  body: {
    path: 'M50 13 C39 9 27 16 20 27 C10 43 14 65 25 78 C31 87 41 91 50 91 C59 91 69 87 75 78 C86 65 90 43 80 27 C73 16 61 9 50 13 Z',
  },
  eyes: { x: 50, y: 43, spacing: 18, scale: 0.9 }
});
if (!definitionResult.ok) throw new Error(`Invalid custom Static avatar definition: ${definitionResult.errors.join('; ')}`);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wave = (t, period, phase = 0) => Math.sin((Math.PI * 2 * t) / period + phase);
const smoothTo = (current, target, dt, speed = 8) =>
  current + (target - current) * (1 - Math.exp(-speed * dt));

const states = {
  idle: { id: 'oat-idle', pose: (ctx) => ctx.rest(1.12) },
  groove: {
    id: 'oat-groove',
    pose: (ctx) => {
      const p = ctx.rest(1.05);
      p.yaw += 0.018 * ctx.wave(3.4);
      p.roll += 0.65 * ctx.wave(3.8);
      p.lift -= 0.035 * Math.abs(ctx.wave(2.2));
      return p;
    }
  },
  talking: {
    id: 'oat-talking',
    pose: (ctx) => {
      const p = ctx.rest(1.04);
      p.pitch += 0.012 * ctx.wave(2.8);
      return p;
    }
  },
  held: {
    id: 'oat-held',
    pose: (ctx) => {
      const p = ctx.rest(1.08);
      p.pitch += 0.025 * ctx.wave(3.1);
      p.roll += 1.0 * ctx.wave(2.4);
      return p;
    }
  },
  sleeping: {
    id: 'oat-sleeping',
    pose: (ctx) => {
      const p = ctx.rest(1.7);
      p.pitch += 0.035;
      p.squintL = p.squintR = 0.8;
      return p;
    }
  },
  surprised: {
    id: 'oat-surprised',
    pose: (ctx) => {
      const p = ctx.rest(1.02);
      p.pitch -= 0.018;
      return p;
    }
  }
};

export function createMascot3D(button, modelUrl = '/models/static-plush-custom.glb') {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      premultipliedAlpha: false
    });
  } catch (error) {
    console.warn('Static 3D mascot unavailable; retaining the accessible fallback.', error);
    return { update() {}, destroy() {} };
  }

  const canvas = renderer.domElement;
  canvas.className = 'stm__3d';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('role', 'presentation');
  button.append(canvas);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  // A fixed orthographic view keeps the complete plush inside the tiny mascot button.
  // The main mascot controller already moves the button through the viewport; the model
  // must never replay those large pixel jumps inside this small canvas.
  const viewHeight = 2.16;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.set(0, 0.91, 5);
  camera.lookAt(0, 0.91, 0);

  scene.add(new THREE.HemisphereLight(0xfff4e3, 0x574536, 1.65));
  const key = new THREE.DirectionalLight(0xffe7c8, 2.0);
  key.position.set(-2.4, 3.8, 4.4);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd8dfeb, 0.72);
  fill.position.set(2.6, 1.6, 3.2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xf0c99b, 0.85);
  rim.position.set(1.2, 3.2, -2.5);
  scene.add(rim);

  const characterRoot = new THREE.Group();
  characterRoot.name = 'StaticPlushMotionRoot';
  scene.add(characterRoot);

  const clock = new THREE.Clock();
  const loader = new GLTFLoader();
  let gltfScene = null;
  let ready = false;
  let destroyed = false;
  let lastTime = null;
  let currentStateId = '';
  let stateStarted = 0;
  let resizeObserver = null;
  let resizePending = true;
  let lastWidth = 0;
  let lastHeight = 0;
  let warnedRender = false;
  const motion = { headX: 0, headY: 0, headZ: 0, bodyX: 0, bodyZ: 0, armL: 0, armR: 0, legL: 0, legR: 0 };

  const parts = {};
  const remember = (root, names) => {
    names.forEach((name) => {
      const node = root.getObjectByName(name);
      if (node) parts[name] = node;
    });
  };

  const resize = () => {
    const width = Math.max(1, button.clientWidth || 80);
    const height = Math.max(1, button.clientHeight || 80);
    if (!resizePending && width === lastWidth && height === lastHeight) return;
    resizePending = false;
    lastWidth = width;
    lastHeight = height;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    camera.left = -viewHeight * aspect * 0.5;
    camera.right = viewHeight * aspect * 0.5;
    camera.top = viewHeight * 0.5;
    camera.bottom = -viewHeight * 0.5;
    camera.updateProjectionMatrix();
  };

  const disposeScene = (root) => {
    root?.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      if (node.material) {
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        materials.forEach((material) => material.dispose());
      }
    });
  };

  loader.load(modelUrl, (gltf) => {
    if (destroyed) {
      disposeScene(gltf.scene);
      return;
    }
    gltfScene = gltf.scene;
    gltfScene.name = 'StaticOriginalPlush';
    gltfScene.traverse((node) => {
      if (!node.isMesh) return;
      // Disable frustum culling on this tiny animated character. Animated child pivots
      // must not make the renderer incorrectly discard a mesh for a frame.
      node.frustumCulled = false;
      node.castShadow = false;
      node.receiveShadow = false;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach((material) => {
        if ('roughness' in material) material.roughness = Math.max(material.roughness, 0.88);
        if ('metalness' in material) material.metalness = 0;
        if ('envMapIntensity' in material) material.envMapIntensity = 0.45;
      });
    });
    characterRoot.add(gltfScene);
    remember(gltfScene, [
      'HeadPivot', 'BodyPivot', 'Arm_L', 'Arm_R', 'Leg_L', 'Leg_R',
      'Ear_L', 'Ear_R', 'Eye_L', 'Eye_R', 'EyeGlint_L', 'EyeGlint_R', 'Mouth'
    ]);
    ready = true;
    resizePending = true;
    resize();
    // Hide the old SVG only after the new custom model is loaded and has rendered.
    renderOnce();
    button.classList.add('has-3d');
  }, undefined, (error) => {
    console.warn(`Could not load the custom plush model at ${modelUrl}; retaining the fallback.`, error);
  });

  function renderOnce() {
    if (destroyed) return;
    resize();
    try {
      renderer.render(scene, camera);
    } catch (error) {
      if (!warnedRender) {
        warnedRender = true;
        console.warn('Static 3D mascot render failed; retaining the fallback.', error);
      }
    }
  }

  function update(input = {}) {
    if (destroyed || !ready) return;
    const now = Number.isFinite(input.time) ? input.time : clock.getElapsedTime();
    const dt = lastTime === null ? 1 / 60 : clamp(now - lastTime, 1 / 120, 1 / 24);
    lastTime = now;

    const selectedState = input.sleep ? states.sleeping
      : input.mode === 'held' || input.mode === 'fall' || input.mode === 'disc' ? states.held
        : input.rage || input.mad > 0.9 ? states.surprised
          : input.talking ? states.talking
            : input.playing || input.dance ? states.groove
              : states.idle;

    if (selectedState.id !== currentStateId) {
      currentStateId = selectedState.id;
      stateStarted = now;
    }

    const pose = computePose({
      seed: 0x4a5344,
      time: now,
      state: selectedState,
      mood: input.happy ? 'happy' : 'neutral',
      stateAge: Math.max(0, now - stateStarted),
      reducedMotion: !!input.reducedMotion,
      gaze: {
        x: clamp(input.gazeX || 0, -1, 1),
        y: clamp(input.gazeY || 0, -1, 1),
        weight: 0.65
      }
    });

    const lookX = clamp(input.lookX || 0, -1, 1);
    const lookY = clamp(input.lookY || 0, -1, 1);
    const stride = input.walking ? Math.sin(input.walkPhase || 0) : 0;
    const groove = input.playing || input.dance ? Math.sin(now * 2.1) * 0.025 : 0;
    const talking = !!input.talking;
    const reduced = !!input.reducedMotion;

    // The parent button already moves, jumps, falls and gets dragged around the screen.
    // Keep the avatar's internal displacement tiny so it can never leave its own canvas.
    const breath = reduced ? 0 : Math.sin(now * 2.0) * 0.009;
    const rootBob = reduced ? 0 : Math.sin(now * 1.45) * 0.006;
    characterRoot.position.set(0, 0.004 + rootBob, 0);
    characterRoot.rotation.set(0, clamp(pose.yaw * 0.035, -0.035, 0.035), 0);

    const head = parts.HeadPivot;
    if (head) {
      motion.headY = smoothTo(motion.headY, clamp(lookX * 0.055 + (pose.gazeX || 0) * 0.045, -0.085, 0.085), dt);
      motion.headX = smoothTo(motion.headX, clamp(-lookY * 0.035 - (pose.gazeY || 0) * 0.035 + pose.pitch * 0.12, -0.075, 0.075), dt);
      motion.headZ = smoothTo(motion.headZ, reduced ? 0 : clamp(pose.roll * Math.PI / 180 * 0.12, -0.025, 0.025), dt);
      head.rotation.set(motion.headX, motion.headY, motion.headZ);
      head.position.y = 1.28 + breath * 0.45;
    }

    const body = parts.BodyPivot;
    if (body) {
      motion.bodyX = smoothTo(motion.bodyX, reduced ? 0 : clamp(pose.pitch * 0.045, -0.018, 0.018), dt);
      motion.bodyZ = smoothTo(motion.bodyZ, reduced ? 0 : clamp(pose.roll * Math.PI / 180 * 0.06 + groove, -0.045, 0.045), dt);
      body.rotation.set(motion.bodyX, 0, motion.bodyZ);
      body.scale.y = 1 + breath;
    }

    motion.armL = smoothTo(motion.armL, reduced ? 0 : -stride * 0.065 - groove * 0.65 - (talking ? 0.012 : 0), dt);
    motion.armR = smoothTo(motion.armR, reduced ? 0 : stride * 0.065 + groove * 0.65 + (talking ? 0.012 : 0), dt);
    if (parts.Arm_L) parts.Arm_L.rotation.z = motion.armL;
    if (parts.Arm_R) parts.Arm_R.rotation.z = motion.armR;

    motion.legL = smoothTo(motion.legL, reduced ? 0 : stride * 0.035, dt);
    motion.legR = smoothTo(motion.legR, reduced ? 0 : -stride * 0.035, dt);
    if (parts.Leg_L) parts.Leg_L.rotation.x = motion.legL;
    if (parts.Leg_R) parts.Leg_R.rotation.x = motion.legR;

    if (parts.Ear_L) parts.Ear_L.rotation.z = -0.18 + (reduced ? 0 : wave(now, 4.8) * 0.012);
    if (parts.Ear_R) parts.Ear_R.rotation.z = 0.18 - (reduced ? 0 : wave(now, 4.8, 0.7) * 0.012);

    const blink = clamp(Math.max(pose.blink || 0, input.blink || 0), 0, 1);
    for (const name of ['Eye_L', 'Eye_R', 'EyeGlint_L', 'EyeGlint_R']) {
      const eye = parts[name];
      if (!eye) continue;
      if (!eye.userData.baseScale) eye.userData.baseScale = eye.scale.clone();
      const base = eye.userData.baseScale;
      eye.scale.set(base.x, base.y * Math.max(0.045, 1 - blink * 0.96), base.z);
    }

    const mouth = parts.Mouth;
    if (mouth) {
      const open = clamp(input.mouth || 0, 0, 1);
      mouth.scale.y = 0.78 + open * 0.45;
    }

    renderOnce();
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => { resizePending = true; });
    resizeObserver.observe(button);
  }
  const onResize = () => { resizePending = true; };
  window.addEventListener('resize', onResize, { passive: true });
  resize();

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    resizeObserver?.disconnect();
    window.removeEventListener('resize', onResize);
    button.classList.remove('has-3d');
    disposeScene(gltfScene);
    renderer.dispose();
    canvas.remove();
  }

  return { update, destroy };
}
