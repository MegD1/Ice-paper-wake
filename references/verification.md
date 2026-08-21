# Verification

Use this reference before debugging or declaring the effect complete.

## JavaScript checks are not shader checks

`next build`, TypeScript, and ESLint do not compile GLSL stored in template literals. They can pass while the browser renders black.

Compile every vertex/fragment pair in a real WebGL context and check both `COMPILE_STATUS` and `LINK_STATUS`. A standalone compiler must prepend any precision declaration or defines that Three.js normally injects through `ShaderMaterial`.

Avoid backticks inside GLSL comments embedded in JavaScript template literals; they terminate the JavaScript string before the shader compiler runs.

## Uniform wiring

Run:

```bash
node scripts/check-uniform-wiring.mjs \
  --shader path/to/shaders/composite.js \
  --provider path/to/post.js
```

Repeat either flag for split files. The check is textual, so shared uniform spreads or generated shader code may need the originating source/provider files included. A clean result does not prove type compatibility or runtime updates.

For every tunable uniform, verify four places when applicable:

1. Configuration key.
2. Shader declaration.
3. Three.js uniform object.
4. Per-frame push or change callback.

If a tuning GUI exists, include its controller as a fifth place. Palette colors can update on change instead of every frame.

## Debug views

Temporarily render each source to screen:

- Scene target: clean color and meaningful alpha.
- Metadata target: IDs are flat and channels follow visible card shapes.
- Every blur level: no wrapping, black borders, or incorrect direction.
- Trail target: continuous segment, signed velocity, clean idle decay.
- Composite drives: edge, depth, hover, and entry separately.

Do not tune the final look while an upstream buffer is still ambiguous.

## Temporal checks

Screenshots cannot verify easing, idle cleanup, pointer continuity, or entry order. Test:

- Slow wheel movement and fast flicks.
- Stationary pointer, aiming movement, and fast sweeps.
- Pointer leaving the canvas.
- Background tab suspension and return.
- Entry with cached textures, slow textures, a failed texture, and the timeout path.
- Repeated mount/unmount cycles.

Plain arithmetic curves such as easing, spring settling, and exponential decay can be replayed frame by frame in Node. Confirm they reach any threshold-dependent end state; if they only approach it, add an explicit floor.

## Performance checks

Measure GPU time or frame rate at target desktop and mobile pixel counts. Watch:

- Full-screen fragment cost: the composite may sample several blur levels for each dither source.
- Render-target memory: half-float scene, blur, scratch, and two trail targets add up.
- Synchronous `readRenderTargetPixels` stalls.
- Device-pixel-ratio growth.
- Reallocation during resize.

Prefer coherent uniform branches, reduced-resolution history/metadata buffers, transform/vertex motion, and a capped DPR. Do not optimize by breaking cell-centered sampling or color-space correctness; those are the effect.

## React and Next.js checks

- Keep renderer initialization client-only.
- Return one complete disposer from the renderer factory.
- Cancel work before disposing resources.
- Confirm hot reload and route changes do not leave canvases, GUI panels, listeners, or RAF loops behind.
- Verify DOM labels and controls still work with keyboard and reduced motion.

## Completion gate

Claim completion only when:

- GLSL compiles and links in the target browser.
- No WebGL or console errors appear.
- All buffer debug views carry their documented channels.
- Temporal checks pass, not merely still captures.
- Desktop and mobile layouts remain usable.
- Repeated unmount/remount does not increase active loops, listeners, or WebGL contexts.
