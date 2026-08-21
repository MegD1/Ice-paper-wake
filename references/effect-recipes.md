# Effect recipes and failure modes

Read only the sections needed for the requested effect.

## Staged streak-to-dither recession

Derive one recession signal from the strongest of screen-edge distance, geometric depth, and deliberate dimming. Split it into two overlapping phases:

- Streak rises first and peaks before the extreme.
- Dither begins slightly before the streak phase ends.
- As dither rises, hand some or all of the streak away.

Keep three controls rather than hiding the relationship in one curve: streak end, dither begin, and handoff amount. A coupling control can interpolate between independent effects and the staged version.

Failure: both effects ramp from zero to one over the same interval. The result looks like blur plus a filter, not one material changing state.

## Single-image pointer fracture

Treat pointer fracture and rack focus as opposite interaction semantics:

- Pointer fracture keeps the resting image clean. The pointer or its traveled path drives local blur, cell-centred posterization, warp, and optional cell dropout.
- Rack focus keeps the pointed area clean while the surrounding image recedes. Do not substitute this for a fracture or dither-trail request.

Use an analytic current-pointer mask when the effect should exist only under the cursor. Use the half-float ping-pong trail when the request mentions a trail, drag, wake, smear, or lingering breakup. In both cases, multiply the effect drive by the image-presence mask so letterbox or page background pixels do not generate colored debris.

Keep display size separate from render technique. For a one-image demonstration, default to a contained, centered image near its natural aspect rather than silently stretching it across the viewport. Let the canvas match that presentation rectangle when no full-screen post-processing is needed.

Failure: moving the pointer reveals a clean spotlight. The pointer drive was inverted into rack focus instead of being used as the fracture mask.

## Pointer-driven paper lift

Treat “lift the sheet” as a geometry request, not a request for stronger blur. Subdivide the image plane enough for the trail mask to bend its silhouette, and sample the trail in the vertex shader. Use trail intensity for height, the mask gradient for the fold normal, and stored velocity to determine curl direction and which face leads the motion.

Sell height with three coordinated cues:

- Move the actual outline or presence silhouette through mesh deformation or perspective, especially when the fold reaches an image edge.
- Put a narrow highlight on the leading face and a darker occlusion band on the trailing face. Reverse them when pointer direction reverses.
- Keep posterization and Bayer breakup secondary so the fold remains readable as a surface rather than a patch of pixels.

Keep the untouched mesh flat and the original image clean. Let the same trail cutoff that ends the dither also settle the mesh, or geometry can remain slightly raised after the visible cells disappear.

Failure: increasing warp produces a tunnel, lens, or gelatin smear but never a lifted sheet. Only source UVs moved; the silhouette and surface lighting stayed flat.

## Liquid-paper edge dissolve

First identify what the visual reference actually treats as an edge. In the source carousel, recession is keyed to the top and bottom of the screen, the smear is nearly one-dimensional and vertical, the standing dither cross-fades through a black → white → black band palette, and the cursor trail uses a separate hard Bayer dissolve. A single-image adaptation should port those relationships before adding autonomous motion.

When the requested material is liquid paper, move a small number of coherent dissolve fronts along the authored streak axis. Distort the recession signal or presence mask with broad, slow fields; do not erode all four sides with fine noise unless the reference explicitly does so. The dragged image content should form long tonal bands before cells disappear. An irregular cutout should derive its edge from the actual alpha/presence mask.

Stage the transition as one material change:

- Let directional smear begin in a wider inner band and keep it strongly anisotropic.
- Bring cell-centred posterization in closer to the perimeter.
- Drop the outermost Bayer cells toward the page background so the silhouette itself disappears.
- Preserve a narrow overlap between stages; a hard handoff reads as two filters.

Avoid a CSS border, rounded clipping, or a mismatched canvas clear color around the effect. The composite background should visually continue into the page so cell dropout can form the edge. Multiply every edge drive by the image-presence mask when the source is contained or cut out. Under reduced motion, freeze or greatly slow the moving drive while retaining a legible static material boundary.

Failures:

- The result looks like a postage stamp or noisy rectangular outline. A four-sided distance field replaced the reference's authored recession axis.
- The checker pattern swims while the silhouette stays fixed. The Bayer coordinates were animated instead of the edge drive.
- The whole image becomes a colored poster. The source's restrained band palette and low mono blend were replaced with a dominant palette treatment.

## Hover rack focus

Store hover and dim as separate per-card state. Ease them with different in/out rates. Dim should fall off by slot or spatial distance so neighbors remain partly legible.

When fast pointer sweeps cause cards to flash clean one after another, add hover intent: change the picked card only after pointer speed falls below an aiming threshold. Continue rendering the previous hover while the pointer is fast rather than dropping it immediately.

Use a `hoverClean` channel to exempt the hovered object from edge blur, fade, and dither. Apply a `smoothstep` cutoff before the hover dither mask reaches zero so exponential easing cannot leave isolated cells indefinitely.

## Cursor trail

Use two half-float render targets in ping-pong order. A useful encoding is:

- R: intensity/history.
- G/B: signed pointer velocity at paint time.
- A: spare or constant.

Each frame, sample the previous target, apply decay, and blur it slightly outward. Paint the signed-distance field of the segment from previous pointer position to current pointer position. A segment stays continuous during fast flicks; a point brush leaves dots. Composite this over a clean baseline so the cursor path gains the breakup instead of clearing it away.

Measure brush radius and speed in CSS pixels so the physical feel does not change with aspect ratio. A half-resolution trail target is usually sufficient. Clamp delta time after tab suspension. Increase decay after an idle delay and gate new paint, otherwise a stationary cursor repaints the same blob while the buffer is trying to clear it.

The composite may use stored velocity to warp or split the clean scene under the trail. Keep chromatic aberration behind a uniform branch so a zero value costs nothing.

Failure: faint stray cells linger outside the visible trail. Apply a cutoff to the decayed mask before comparing against low Bayer thresholds.

## Dithered entry reveal

Model entry as presence, not opacity. Let `uEntry` run from `1` (absent) to `0` (arrived). Compare a radial or shaped front against the Bayer threshold and `discard` hidden fragments.

Use the same reveal function in the visible card material and metadata material. Otherwise invisible cards can be picked, or unseen light can enter the blur chain. Wait for textures to load, with a finite timeout for hung requests, before starting the arrival.

Give the front enough softness to finish beyond every corner. Measure cells using `gl_FragCoord` so distant cards use the same visible grain size. Randomizing per-card order can prevent replay from reading like a fixed slide sequence.

Failure: black rectangles arrive before imagery. The entry clock started before textures settled.

## Vertex-shaped helix gallery

The helix is optional. When used, keep a subdivided plane at the origin and derive its slot, angle, height, and cylinder bend in the vertex shader. Disable frustum culling because CPU bounds do not represent shader positions.

If cards overlap, offset radius slightly per slot to avoid coplanar z-fighting. For motion bend, lag vertices away from the card center along the path of travel; use a quadratic falloff so the center remains pinned.

Picking must reuse the same vertex shader. CPU raycasting against the undeformed plane will miss visible cards.

## Practical starting bands

These are starting points, not requirements:

- Blur levels: 3–5, halving resolution each level.
- Blur kernel: 9–17 taps per axis.
- Dither cell: 4–10 device pixels.
- Quantization: 4–8 levels for grain; 3 levels for a strong poster.
- Metadata buffer: 0.5–1.0 of device resolution depending on pick precision.
- Trail buffer: about 0.5 of device resolution.
- Device pixel ratio cap: 1.5–2 for full-screen multi-pass work.

Tune relationships before absolute values. Cell size, levels, palette gamma, and dissolve mode define one visual system and should be judged together.

## Symptom guide

| Symptom | Likely cause |
| --- | --- |
| Dither looks like noise over a sharp photo | Color was not sampled at the cell center. |
| All visible steps crowd into shadows | Quantization happened in linear space. |
| Hover pattern never fully leaves | Exponential tail has no cutoff. |
| Fast trail is dotted | Brush paints points instead of traveled segments. |
| Pointer reveals a clean circle during a fracture request | Pointer drive is inverted into rack focus. |
| Trail cannot store direction | Target is unsigned-byte instead of half-float. |
| Invisible cards can be clicked | Reveal is missing from the metadata pass. |
| Card picking misses curved cards | Metadata pass or raycast does not share vertex deformation. |
| Entry flashes black | Textures were not settled before starting. |
| Empty background becomes blurred/dithered | Clear-channel encoding conflicts with the composite's meaning. |
| Hovered card still leaves a ghost streak | Its light remains in the shared blur chain; accept it or implement a premultiplied exclusion path rather than punching a hard hole. |
