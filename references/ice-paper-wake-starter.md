# Ice-paper-wake starter

Use this starter when the user wants one clean image to behave like a flexible sheet: fast pointer movement raises and curls the real mesh, while ordered dithering breaks up the lifted wake.

## Copy into a React or Next.js project

Copy the contents of `assets/ice-paper-wake-starter/` into the project root, preserving the `components/` and `gl/` folders. Install `three`, then render the client component with a public image URL:

```jsx
import IcePaperWake from "@/components/IcePaperWake";

export default function Demo() {
  return <IcePaperWake imageUrl="/artwork.jpg" />;
}
```

The wrapper deliberately owns only the contained canvas. Let the host page choose its position, background, labels, and controls; do not turn the example into a full-screen page unless requested.

## What the starter preserves

- A subdivided image plane samples the half-float pointer trail in the vertex shader, so the image silhouette moves when a fold reaches an edge.
- Trail intensity raises the surface, trail gradient defines the fold direction, and stored pointer velocity determines drag and face lighting.
- The fragment pass adds a narrow leading highlight, trailing occlusion, local directional warp, cell-centred Bayer quantization, and optional dropout.
- The resting image is clean. Painting stops after the idle delay, the trail decays to a hard cutoff, and the mesh returns flat.
- The renderer resizes with its canvas and returns one disposer that removes listeners and releases GPU resources.

## Tune in relationships

The central configuration object is `gl/standalone.js`. Adjust these groups together:

- Physical lift: `trailRadius`, `meshLift`, `meshCurl`, `meshDrag`, `paperSlope`.
- Surface lighting: `paperHighlight`, `paperShadow`.
- Wake breakup: `trailBlur`, `trailWarp`, `trailAmount`, `trailScale`, `trailLevels`, `trailDissolve`.
- Recovery: `trailDecay`, `trailIdleDelay`, `trailIdleDecay`, `trailCutoff`.

Raise radius and mesh curl before raising dither amount when the requested change is “more like lifting paper.” If the result reads as a tunnel or liquid lens, reduce UV warp and preserve silhouette deformation. Keep the current image size independent from these controls.

## Integration checks

Run the skill's uniform checker against `gl/shaders/standalone.js` and `gl/standalone.js`, then open the page in a real browser. Verify three moments: untouched rest, a fast sweep that reaches an image edge, and complete recovery after idle. Inspect console output for shader compilation errors and repeat after a resize.
