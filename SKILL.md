---
name: ice-paper-wake
description: Build, adapt, debug, or review Three.js/WebGL Ice Paper Wake interactions where fast pointer movement lifts and curls a subdivided image mesh while leaving a fading dithered wake. Use for flexible-sheet, cursor-peel, ink-wake, and pointer-fracture effects; do not use for CSS-only blur styling or offline dithering of static images.
---

# Ice-paper-wake

Create a real GPU interaction that leaves the source image clean and flat at rest. Fast pointer movement should raise and curl the actual image surface, drag it along the traveled path, and leave a fading ordered-dither wake. Preserve the host project's framework, image size, and visual direction; Ice Paper Wake is a rendering technique, not permission to replace the surrounding interface.

## Compose the material in layers

- Store trail intensity and signed pointer velocity in a half-float ping-pong target. Paint the complete pointer segment traveled during the frame so fast sweeps remain continuous.
- Sample that trail in a subdivided image plane's vertex shader. Use intensity for height, the mask gradient for fold direction, and velocity for drag and which face leads the motion.
- Move the real silhouette when a fold reaches an image edge. Composite-only UV warp can smear a picture but cannot make a sheet feel raised.
- Use directional blur, cell-centred palette quantization, Bayer breakup, and optional dropout as secondary wake cues. A clean spotlight under the pointer is rack focus, not Ice Paper Wake.
- Keep the untouched image flat and clean. Stop painting after idle, decay the trail to an explicit cutoff, and settle the mesh completely.
- Keep presentation layout independent. A full viewport is optional; preserve the requested image size and fit.

Read [references/pipeline.md](references/pipeline.md) before building or restructuring the render graph. Read the pointer fracture, paper lift, and cursor trail sections of [references/effect-recipes.md](references/effect-recipes.md) for behavior or tuning work. Read [references/verification.md](references/verification.md) before debugging or claiming completion.

For React or Next.js, read [references/ice-paper-wake-starter.md](references/ice-paper-wake-starter.md) and adapt the verified code in `assets/ice-paper-wake-starter/` instead of recreating the render graph from memory.

## Build workflow

1. Inspect the existing renderer, color-management setup, input model, animation lifecycle, and disposal path. Identify whether object placement happens on the CPU or in a vertex shader.
2. Put tunable values in one configuration object. Keep shader uniforms, per-frame pushes, and any tuning UI wired to that source.
3. Establish the passes in dependency order: clean scene, optional metadata buffer, progressive blur chain, optional trail update, final composite.
4. Make each pass correct in isolation before coupling effects. Use debug views for the scene target, metadata channels, each blur level, and the trail mask.
5. Couple streak and dither as stages of one recession signal only after both work independently. Preserve a small overlap so the hand-off remains continuous.
6. Keep semantic labels, buttons, and selected state in DOM UI. Treat the canvas as visual/interactive media, not as the only accessible source of content.
7. Respect `prefers-reduced-motion`: shorten or skip entry travel, disable idle cursor drift, reduce smear, and keep navigation usable without motion.
8. Verify actual GLSL compilation and temporal behavior; a JavaScript build and a screenshot are insufficient.

## Non-negotiable invariants

- Dither after converting the scene result to display space. Quantizing linear-light values concentrates visible steps in shadows.
- Define Bayer cells in device pixels with `gl_FragCoord`, not per-card UVs, when grain must remain visually consistent across depth and object size.
- Sample the source at each cell center before posterization. A threshold grid over full-resolution color looks like noise laid on top; cell-centered resampling makes the image itself become the print.
- Use the same vertex deformation and shared uniform objects in visible and metadata passes. CPU raycasting against an undeformed plane is wrong when placement occurs in the vertex shader.
- Reserve ID value `0` for background and use an unsigned 8-bit target for exact ID readback. Store signed trail velocity in a half-float target.
- Paint the pointer segment traveled during the frame, not only its newest point, so fast movement produces a continuous trail.
- Apply an explicit cutoff to exponentially eased hover/trail tails. Exponential decay approaches zero without reaching it, leaving isolated Bayer cells alive.
- Apply entry reveal in both the visible pass and the metadata/picking pass. A hidden card must not contribute light to blur or remain clickable.
- Clamp resumed-frame `dt`; backgrounded tabs must not return with one enormous trail or scroll step.
- Dispose render targets, textures, materials, geometries, GUI instances, animation frames, timeouts, and every event listener on unmount.

## Framework integration

For React or Next.js, initialize Three.js only in a client lifecycle. Prefer a client wrapper that dynamically imports the renderer and returns one disposer. Recreating the wrapper should create a fresh renderer and fresh mutable state. Never execute WebGL or read browser globals during server rendering.

Keep animation libraries at the control layer. Tween plain progress values or configuration state; let the frame loop derive shader uniforms and geometry from those values so two systems never fight over the same transform.

## Verification helper

Run the textual wiring check when uniforms change:

```bash
node scripts/check-uniform-wiring.mjs \
  --shader path/to/composite-shader.js \
  --provider path/to/post-pipeline.js
```

Pass repeated `--shader` and `--provider` flags for split modules. The script catches declared uniforms that have no textual provider; it does not replace browser compilation.
