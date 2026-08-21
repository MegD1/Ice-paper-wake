# Render pipeline

Use this reference when building or changing the render graph.

## Pass topology

```text
card scene ──────────────> scene target ─┬─> progressive blur levels ─┐
     └─ same vertex deformation ─> metadata/card target ──────────────┤
pointer movement ─> half-float ping-pong trail ───────────────────────┤
                                                                      └─> composite ─> screen
```

The scene target owns color and one spare scalar such as nearness. The metadata target carries facts the final composite cannot reconstruct from color. The trail target carries history. The composite is the only pass that mixes these sources.

## Scene target

- Use a multisampled half-float target when the scene is rendered offscreen and card edges need antialiasing.
- Mark image textures as sRGB inputs. Keep lighting, blur, and scene blending in linear space.
- If alpha stores nearness or another signal, disable blending on card materials so Three.js does not treat it as coverage.
- Clear background channels deliberately. An inverted encoding can make the cleared background mean “near/finished” and avoid special cases.

## Metadata/card target

A compact RGBA layout can encode:

| Channel | Example meaning | Important detail |
| --- | --- | --- |
| R | Pick ID | `0` is background; cards use `1..255` in an unsigned-byte target. |
| G | Dim/recession amount | Keeps hover-driven recession separate from geometric depth. |
| B | Hover/clean exemption | Lets the pointed object opt out of frame-edge treatment. |
| A | Arrival state | Invert if the target clear value should mean “already arrived.” |

Render the same meshes with a metadata material that reuses the visible material's vertex shader and uniform object references. Temporarily swapping materials is acceptable if restoration is guaranteed before the visible pass.

Read IDs only after rendering the current frame's metadata target. GPU readback is synchronous; use a reduced target, skip reads when input is outside the canvas or locked, and avoid doing more than one pixel per frame.

## Progressive directional blur

Build three to five levels. Downsample by two at each level. For every level:

1. Blur along the authored streak direction into a scratch target.
2. Blur perpendicular to the streak into the level target.
3. Feed that level into the next level.

An anisotropy near zero produces a one-dimensional motion streak. Raising the perpendicular spread turns it toward defocus blur. In the composite, blend from the clean scene through adjacent blur levels using a continuous softness value rather than toggling a single blurred texture.

The source project's blur uses a fixed Gaussian-like kernel. Tune tap count and spread against the lowest target resolution; more taps are not automatically better.

## Ordered dither composite

Use a small recursive or lookup-based Bayer matrix to produce a stable threshold in `[0, 1)`. Derive the threshold from device-pixel coordinates:

```glsl
float threshold = bayer8(gl_FragCoord.xy / cellSize);
```

Snap the color sample to the center of the same cell:

```glsl
vec2 cellUv = (floor(gl_FragCoord.xy / cellSize) + 0.5)
  * cellSize / resolution;
```

Then:

1. Convert the chosen blur level from linear light to sRGB/display space.
2. Optionally fade toward a display-space background.
3. Quantize luminance or channels to a small number of levels.
4. Read luminance from an ink → accent → paper ramp.
5. Mix channel quantization and palette quantization with a `mono` control.
6. Apply either a continuous cross-fade or a Bayer-thresholded hard dissolve.

If `ink` and `paper` are equal, the ramp becomes a midtone band: shadows and highlights collapse to one color while the accent survives in the middle. This reads as grain rather than conventional posterization.

## Color-space contract

The common safe contract is:

```text
sRGB textures -> Three.js linear scene -> linear blur chain
-> explicit linear-to-sRGB conversion -> palette quantization -> default framebuffer
```

When the composite writes directly to the default framebuffer without Three.js output conversion, perform the conversion in GLSL. Palette uniforms used after conversion must arrive in display space. Do not construct those palette values with a helper that silently converts hex to linear.

## Frame order

Use a stable order:

1. Update scroll/motion state.
2. Render metadata and perform gated picking.
3. Update hover, dim, entry, and geometry uniforms.
4. Advance the trail ping-pong pass; bind the newly written texture.
5. Render the scene target.
6. Render the blur chain.
7. Composite to screen.

Changing the order can create one-frame lag, picking invisible geometry, or sampling the previous trail frame.

## Resize and teardown

Resize every render target in physical pixels where detail depends on device resolution. Reduced metadata and trail targets may use their own scale. Cap device pixel ratio when the effect is fill-rate heavy.

On disposal, remove input and resize listeners before disposing GPU resources. Cancel the animation frame and timers first so the loop cannot render with released targets.
