import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { avatarFrame, computePose, validateAvatar } from 'open-bot-avatar';

// A hand-authored silhouette for OpenBotAvatar's state/mood/gaze engine; deliberately not a gallery preset.
const definitionResult = validateAvatar({
  version: 1,
  id: 'static-plush-original',
  name: 'Static, the plush after-hours mascot',
  body: {
    path: 'M47.5 14.7 C45.1 10.6 45.9 9.8 48.4 12.3 L50 15.6 C52.5 10.6 54.9 10.6 54.1 14.7 C71.3 14.7 82 27.9 83.6 44.3 C86.1 62.3 77.9 77.1 64.8 83.6 C60.7 86.1 55.7 87.7 50 87.7 C44.3 87.7 39.3 86.1 35.2 83.6 C22.1 77.1 13.9 62.3 16.4 44.3 C18 27.9 28.7 15.6 47.5 14.7 Z M25.4 52.5 C20.5 54.1 18 59 19.7 63.1 C21.3 66.4 25.4 67.2 29.5 64.8 Z M74.6 52.5 C79.5 54.1 82 59 80.3 63.1 C78.7 66.4 74.6 67.2 70.5 64.8 Z M36.9 81.2 C34.4 86.1 35.2 89.4 40.2 89.4 C43.4 89.4 45.9 87.7 46.7 84.4 Z M63.1 81.2 C65.6 86.1 64.8 89.4 59.8 89.4 C56.6 89.4 54.1 87.7 53.3 84.4 Z'
  },
  eyes: { x: 50, y: 42, spacing: 19, scale: 1.05 }
});
if (!definitionResult.ok) throw new Error(`Invalid custom Static avatar definition: ${definitionResult.errors.join('; ')}`);
const definition = definitionResult.value;

const TAU = Math.PI * 2;
// This GLB is authored facing +X; the scene camera is on +Z, so rotate it toward the viewer.
const MODEL_FORWARD_YAW = -Math.PI / 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wave = (time, period, phase = 0) => Math.sin((TAU * time) / period + phase);

// These custom states reuse the OpenBotAvatar pose contract but drive the generated 3D mesh,
// rather than displaying any of the library's stock silhouettes or example avatars.
const states = {
  idle: { id: 'static-idle', pose: (ctx) => ctx.rest(1.06) },
  groove: {
    id: 'static-groove',
    pose: (ctx) => {
      const p = ctx.rest(0.82);
      p.yaw += 0.1 * ctx.wave(1.9);
      p.roll += 3.2 * ctx.wave(0.82);
      p.lift -= 0.9 * Math.abs(ctx.wave(0.48));
      p.sy *= 1 + 0.012 * Math.abs(ctx.wave(0.48));
      return p;
    }
  },
  talking: {
    id: 'static-talking',
    pose: (ctx) => {
      const p = ctx.rest(0.9);
      p.pitch += 0.035 * ctx.wave(2.6);
      p.lift -= 0.32 * Math.abs(ctx.wave(0.3));
      return p;
    }
  },
  held: {
    id: 'static-held',
    pose: (ctx) => ({ ...ctx.base, pitch: 0.1 + ctx.wave(2.8) * 0.12, roll: ctx.wave(1.35) * 5.5, lift: -0.6 })
  },
  sleeping: {
    id: 'static-sleeping',
    pose: (ctx) => {
      const p = ctx.rest(1.7);
      p.pitch += 0.12;
      p.roll += 4.5;
      p.squintL = p.squintR = 0.8;
      return p;
    }
  },
  surprised: {
    id: 'static-surprised',
    pose: (ctx) => {
      const p = ctx.rest(1);
      p.lift -= 1.2 * Math.abs(ctx.wave(0.45));
      p.roll += 1.5 * ctx.wave(0.7);
      return p;
    }
  }
};

const matchBone = (name, pattern) => pattern.test(name.toLowerCase());

export function createMascot3D(button, modelUrl = '/models/static-plush-mascot-rigged.glb') {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (error) {
    console.warn('Static 3D mascot unavailable; keeping the built-in 2D mascot.', error);
    return { update() {}, destroy() {} };
  }

  const canvas = renderer.domElement;
  canvas.className = 'stm__3d';
  canvas.setAttribute('aria-hidden', 'true');
  button.append(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(button.clientWidth || 80, button.clientHeight || 80, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0, 1.05, 3.45);
  camera.lookAt(0, 1.0, 0);
  scene.add(new THREE.HemisphereLight(0xf8e7cd, 0x21150f, 1.85));
  const key = new THREE.DirectionalLight(0xffdda7, 2.35);
  key.position.set(-2.5, 4.5, 4.2);
  scene.add(key);
  const rim = new THREE.PointLight(0xd39a52, 22, 7, 2);
  rim.position.set(2.4, 2.5, -1.4);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xb8c3d0, 0.65);
  fill.position.set(2.5, 1.2, 3);
  scene.add(fill);

  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);
  scene.add(root);
  const clock = new THREE.Clock();
  let model = null;
  let bones = { head: [], spine: [], armL: [], armR: [], legL: [], legR: [], antenna: [] };
  let eyes = [];
  let mouth = [];
  let lastStateId = '';
  let destroyed = false;
  let stateAge = 0;
  let stateStarted = clock.getElapsedTime();
  let lastWidth = 0;
  let lastHeight = 0;

  const resize = () => {
    const width = Math.max(1, button.clientWidth || 80);
    const height = Math.max(1, button.clientHeight || 80);
    if (width === lastWidth && height === lastHeight) return;
    lastWidth = width;
    lastHeight = height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const recordBone = (node, group, regex) => {
    if (matchBone(node.name || '', regex)) group.push({ node, rest: node.quaternion.clone() });
  };

  const loader = new GLTFLoader();
  loader.load(modelUrl, (gltf) => {
    if (destroyed) return;
    model = gltf.scene;
    model.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = false;
        node.receiveShadow = false;
        if (node.material) {
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          materials.forEach((material) => {
            if ('roughness' in material && material.roughness < 0.24) material.roughness = 0.36;
            if ('envMapIntensity' in material) material.envMapIntensity = 0.8;
          });
        }
        if (matchBone(node.name || '', /eye|iris|pupil|eyelid/)) eyes.push({ node, scale: node.scale.clone(), position: node.position.clone() });
        if (matchBone(node.name || '', /mouth|jaw|lip/)) mouth.push({ node, scale: node.scale.clone() });
      }
      if (node.isBone) {
        recordBone(node, bones.head, /head|neck/);
        recordBone(node, bones.spine, /spine|chest|torso/);
        recordBone(node, bones.armL, /^l_.*(?:upperarm|forearm|hand|clavicle)|left.*(?:arm|shoulder|hand)/);
        recordBone(node, bones.armR, /^r_.*(?:upperarm|forearm|hand|clavicle)|right.*(?:arm|shoulder|hand)/);
        recordBone(node, bones.legL, /^l_.*(?:thigh|calf|foot|toe)|left.*(?:leg|thigh|foot)/);
        recordBone(node, bones.legR, /^r_.*(?:thigh|calf|foot|toe)|right.*(?:leg|thigh|foot)/);
        recordBone(node, bones.antenna, /antenna|aerial/);
      }
    });

    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const fit = 1.9 / Math.max(0.01, size.y);
    model.scale.setScalar(fit);
    model.position.set(-center.x * fit, -bounds.min.y * fit, -center.z * fit);
    bodyRoot.add(model);
    bodyRoot.updateMatrixWorld(true);

    // Inspect the custom definition once with OpenBotAvatar; the same definition powers every state below.
    avatarFrame(definition, { state: states.idle, mood: 'neutral', time: 0, size: 96 });
    button.classList.add('has-3d');
  }, undefined, (error) => {
    console.warn(`Could not load ${modelUrl}; keeping the built-in 2D mascot.`, error);
  });

  const applyBonePose = (list, euler) => {
    list.forEach(({ node, rest }) => {
      node.quaternion.copy(rest).multiply(new THREE.Quaternion().setFromEuler(euler));
    });
  };

  function update(input = {}) {
    if (destroyed || !model) return;
    resize();
    const now = Number.isFinite(input.time) ? input.time : clock.getElapsedTime();
    const selectedState = input.sleep ? states.sleeping
      : input.mode === 'held' || input.mode === 'fall' || input.mode === 'disc' ? states.held
        : input.rage || input.mad > 0.9 ? states.surprised
          : input.talking ? states.talking
            : input.playing || input.dance ? states.groove : states.idle;
    const stateId = selectedState.id;
    if (stateId !== lastStateId) {
      lastStateId = stateId;
      stateStarted = now;
    }
    stateAge = Math.max(0, now - stateStarted);
    const mood = input.happy ? 'happy' : 'neutral';
    const gaze = { x: clamp(input.gazeX || 0, -1, 1), y: clamp(input.gazeY || 0, -1, 1), weight: 0.85 };
    const pose = computePose({
      seed: 0x4a5344,
      time: now,
      state: selectedState,
      mood,
      stateAge,
      reducedMotion: !!input.reducedMotion,
      gaze
    });

    const size = Math.max(1, input.size || 80);
    const hop = ((input.bob || 0) + (input.air || 0)) / size * 2.05;
    const squash = clamp(input.squash || 0, 0, 1.2);
    // Keep the plush facing the camera. Direction changes are subtle; the old body-wide
    // 0.72 rad turn made the character present its profile/back instead of its face.
    const faceBias = (input.face || 1) < 0 ? -0.035 : 0.035;
    const facingYaw = clamp(faceBias + clamp(input.lookX || 0, -1, 1) * 0.025 + pose.yaw * 0.2, -0.14, 0.14);

    root.position.y = hop - pose.lift * 0.018;
    root.rotation.set(0, MODEL_FORWARD_YAW + facingYaw, 0);
    const nod = pose.pitch + clamp(input.lookY || 0, -1, 1) * 0.08 + (input.tilt || 0) * Math.PI / 180;
    const roll = pose.roll * Math.PI / 180 + (input.lean || 0) * Math.PI / 180 + (input.rot || 0) * Math.PI / 180;
    // With +X as the source forward axis, nodding is local Z and rolling is local X.
    bodyRoot.rotation.set(roll, 0, nod);
    // Local Z is the character's screen-width axis after the -90° forward correction.
    bodyRoot.scale.set(1, pose.sy * (1 - squash * 0.15), pose.sx * (1 + squash * 0.13));

    const stride = input.walking ? Math.sin(input.walkPhase || 0) : 0;
    const dance = input.dance ? 1 : 0;
    const pulse = (input.playing ? input.pulse || 0 : 0) + dance * Math.abs(wave(now, 0.72)) * 0.08;
    applyBonePose(bones.spine, new THREE.Euler(pose.roll * Math.PI / 720, 0, -pose.pitch * 0.25));
    const headYaw = clamp(pose.gazeX * 0.12 + clamp(input.lookX || 0, -1, 1) * 0.055, -0.14, 0.14);
    const headPitch = clamp(-pose.gazeY * 0.12 - clamp(input.lookY || 0, -1, 1) * 0.05, -0.12, 0.12);
    applyBonePose(bones.head, new THREE.Euler(pose.roll * Math.PI / 360, headYaw, headPitch));
    applyBonePose(bones.armL, new THREE.Euler(0, 0, stride * 0.2 - pulse * 0.26));
    applyBonePose(bones.armR, new THREE.Euler(0, 0, -stride * 0.2 + pulse * 0.26));
    applyBonePose(bones.legL, new THREE.Euler(stride * 0.3 + pulse * 0.08, 0, 0));
    applyBonePose(bones.legR, new THREE.Euler(-stride * 0.3 - pulse * 0.08, 0, 0));
    applyBonePose(bones.antenna, new THREE.Euler(0, pose.gazeX * 0.08, Math.sin(now * 2.1) * 0.04 + pose.roll * Math.PI / 500));

    const blink = Math.max(pose.blink, clamp(input.blink || 0, 0, 1));
    eyes.forEach(({ node, scale, position }) => {
      node.scale.set(scale.x, scale.y * Math.max(0.055, 1 - blink * 0.95), scale.z);
      node.position.set(position.x + pose.gazeX * 0.018, position.y - pose.gazeY * 0.014, position.z);
    });
    const mouthOpen = clamp(input.mouth || 0, 0, 1);
    mouth.forEach(({ node, scale }) => node.scale.set(scale.x, scale.y * (0.75 + mouthOpen * 0.7), scale.z));

    renderer.render(scene, camera);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    button.classList.remove('has-3d');
    if (model) {
      model.traverse((node) => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) {
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          materials.forEach((material) => material.dispose());
        }
      });
    }
    renderer.dispose();
    canvas.remove();
  }

  resize();
  return { update, destroy };
}
