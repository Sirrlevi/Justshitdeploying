# Static custom 3D plush mascot

## Design and asset

The visible character is a bespoke, front-facing GLB at `public/models/static-plush-custom.glb`. It is built specifically for this site rather than using an OpenBotAvatar gallery preset or the previous generated humanoid asset.

The model has a rounded oat-coloured plush body, a larger cream head, soft rounded ears with muted terracotta inner surfaces, dark cocoa eyes and smile, warm paw accents, and individually modelled tapered fur fibres. Its palette is deliberately restrained to match the site's walnut, parchment and warm-metal colour scheme. The GLB is approximately 202 KiB and contains separate named pivots for the head, body, arms, ears and legs.

The former `static-plush-mascot-rigged.glb` is no longer used by the runtime. The previous single skinned humanoid mesh and its multiple generated texture maps have been replaced by the custom geometry asset.

## Runtime and animation

The mascot's interaction and screen movement logic remains in `src/mascot.js`. The 3D rendering adapter is `src/mascot3d.js`, using Three.js and the custom GLB. OpenBotAvatar validates the custom silhouette definition and supplies the state/mood/gaze pose data; the visible body is our original GLB, not a library preset.

The old SVG remains in the DOM as the interaction/accessibility fallback, but is removed from the visual stack after the custom GLB has loaded and rendered. If WebGL creation or GLB loading fails, the fallback remains visible. The existing message bubbles, dragging, carrying, movement, collision avoidance, tour, nickname, flashlight, player reactions and other interaction triggers continue to be driven by the original mascot loop.

## Motion and framing safeguards

The original screen-space controller already moves the mascot button for walks, jumps, falls and dragging. The 3D layer must not apply those large pixel offsets a second time. The custom renderer therefore uses a fixed orthographic camera with a small breathing range and subtle eased head, arm, ear and leg movement. It ignores the large `air` and `bob` offsets for internal model translation.

Frustum culling is disabled on the small animated model to prevent a moving part from being incorrectly discarded for a frame. The orthographic view has a fixed vertical margin, while resize handling updates only the aspect ratio. This prevents the character from leaving its canvas during a jump or other screen-space movement.

## Source references

- OpenBotAvatar documentation: https://dominikscholz.github.io/open-bot-avatar/
- Three.js GLTFLoader: https://threejs.org/docs/#examples/en/loaders/GLTFLoader
