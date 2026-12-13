# Static 3D Mascot Integration

## Runtime and asset

The mascot behavior loop remains in `src/mascot.js`; the visible 3D view is mounted by `src/mascot3d.js` with Three.js and the custom GLB at `public/models/static-plush-mascot-rigged.glb`. The generated, unrigged source model is `public/models/static-plush-mascot.glb`. The model uses PBR materials and is normalized to the existing fixed mascot button; the Three.js layer follows the same `M.x`, `M.y`, audio, mood, movement and interaction state already produced by the mascot loop.

The rigged GLB is about 4.24 MiB: one skinned mesh/material with three embedded image maps and a 41-joint biped. The rig has no baked animation clips; movement is driven by the local controller so it can respond to the original behavior loop in real time.

The legacy SVG remains in the DOM to preserve its expressive eyes/mouth, antenna and belly hotspots, arm/mic/chalk overlays, measurement hooks, hit testing and WebGL fallback. Once the GLB loads, only the old body silhouette and duplicate feet are hidden; the animated face and interaction features remain layered over the plush 3D body. If WebGL creation or model loading fails, the complete old SVG stays visible. Message bubbles, dragging/carrying, collision avoidance, the tour, nickname and easter eggs continue to run in the original behavior code.

## OpenBotAvatar relationship

OpenBotAvatar is a renderer for a validated SVG silhouette plus eye placement, with implied depth, custom state/mood/gaze animation; it is not a GLB importer or skeletal 3D runtime. This implementation defines its own non-gallery silhouette and custom state definitions in `src/mascot3d.js`, validates that definition, and calls its pose/frame APIs to drive the Three.js model. The generated GLB remains the visible custom 3D body; no OpenBotAvatar gallery preset is used.

The library's current definition contract is version 1: a lowercase ID, one filled `0 0 100 100` silhouette path, and eye center/spacing/scale. `computePose` accepts custom state definitions, and `avatarFrame` returns face/eye and pose data for custom renderers. The upstream custom state API is explicitly marked experimental, so keep the adapter localized in `mascot3d.js`.

## Verification

`npm run build` succeeds. The production entry bundle is about 140 KiB (53 KiB gzip); the 3D runtime is loaded asynchronously as a separate ~690 KiB chunk (185 KiB gzip), and the rigged GLB is present in `dist/models`. A browser smoke test confirmed the WebGL canvas, GLB request, fallback/overlay classes and the original mascot bubble/tap path.

## Source references

- OpenBotAvatar README and mount/state API: https://github.com/DominikScholz/open-bot-avatar#readme
- Avatar definition contract: https://github.com/DominikScholz/open-bot-avatar/blob/main/docs/avatar-contract.md
- Core API and custom state reference: https://github.com/DominikScholz/open-bot-avatar/blob/main/packages/core/README.md
- OpenBotAvatar live editor/docs: https://dominikscholz.github.io/open-bot-avatar/
- Three.js GLTFLoader: https://threejs.org/docs/#examples/en/loaders/GLTFLoader
