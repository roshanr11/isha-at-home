# Stone posts framing the garden

[View the pair](../renders/context/spanda-study-pair.png) · [Inspect the right post from below](../renders/context/spanda-study-oblique.png) · [Open the reference photograph](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/spanda-hall.jpg)

The photograph shows two decorated posts at the edges of a passage looking across grass. The [archive caption](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/src/content/sitePhotos.ts#L71-L75) explicitly identifies the gardens at Spanda Hall. The photographer could be standing in a different structure facing it. No bearing or position has been established. This standalone study stops at the paving and ceiling fragments around the two visible posts. The open space between them is deliberately blank. This pair stays separate. The present-day [garden shelter study](spanda-bays.md) reuses a lighter version of its shaft profile at an inferred location.

## Evidence and limits

The [source register](../data/geo-sources.json) records the image as `spanda-garden-photo`. A 1,000 × 567 copy was in the neelmani07/isha-sangha-frontend archive by 24 October 2026 IST, commit `c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c`. The photographer, capture date and reuse rights remain unknown. The study uses visual observations and procedural surfaces. No source pixels are included.

| Feature | Visible in the photograph | Interpretation in the study |
| --- | --- | --- |
| Plinths | Separate raised areas, joint lines and a pale triangular pattern on the inward-facing risers | Short arrays of individually bevelled slabs above reddish risers. The number of joints, dot pattern and extent are illustrative. |
| Posts | Broader lower sections with shallow sculpted forms, narrow faceted sections, moulded bands and a square panel higher up | Stacked eight-vertex sections vary in width and corner cut. Abstract relief on the front and inward faces conveys depth. No figure or inscription has been identified. The remaining faces are plain. |
| Capitals | Inward projections with curved shoulders and a pointed drop beneath each end. Brown soffits are cropped at the top. | Bevelled curved brackets, stepped collars and turned pendants. Short transverse returns and timber fragments are hypotheses. Neither the rear profile nor the roof structure is resolved. |
| Finish | Pinkish, mottled surfaces in daylight | The project’s procedural granite, clay and bark textures stand in for the observed tones. Material identity, weathering, paint and age are uncertain. |

Nominal model coordinates put the paving at 0.268 and the post centres 4.41 units apart. The scale is arbitrary. A resemblance in one frame cannot establish metres, site coordinates or historical placement.

## Checking the perspective

The first view put the right foot too low. I adjusted the camera offset, distance, target and field of view by fitting ten approximate image points with an ordinary pinhole projection. The check uses the source pixel grid with its origin at the top left. Each row gives the two hand-read coordinates used to tune the camera.

| Detail | Left (x, y) | Right (x, y) |
| --- | --- | --- |
| Drop tip | 222, 64 | 802, 74 |
| Upper band | 165, 155 | 852, 154 |
| Centre of middle panel | 163, 222 | 851, 221 |
| Lower band | 162, 316 | 850, 305 |
| Front edge of foot | 151, 531 | 861, 505 |

Root mean squared distance across those ten points fell from **14.1 to 8.4 source pixels**. The check compares projected model landmarks with estimates on the same photo used for modelling. This measures the framing of selected points only. The adjusted right foot remains about 11 pixels low. The drops hang about 8 pixels too high. The vertical relief is more regular and deeply shadowed in the render than in the photograph. The paving cuts off sooner, and the short timber samples leave more blank space overhead. The second view exposes the assumed bracket depth, panel relief and paving joints for inspection. It has no matching photograph.

The most useful new evidence would be a side view anchored to the same two posts, followed by closer images of each face. A continuous walk from an identifiable exterior would help locate the passage.

## Reproduce

From the repository root with the project dependencies installed and Chromium available to [the browser runner](../scripts/browser.mjs), run

```sh
node scripts/spanda-study.mjs --check
node scripts/spanda-study.mjs
```

The first command checks the two camera fits without opening a browser. The second also starts a temporary loopback Vite server on port 5202 or the next free port, waits for texture decoding, renders both PNGs into `renders/context` and closes the server. Use `pair` or `oblique` as the sole argument to regenerate one view. The [Three.js meshes](../src/spanda-pillars.ts) use fixed seeds. The [camera and lighting script](../scripts/spanda-study.mjs) stores both poses, the first camera guess and the point correspondences. The points in the script are explicit model coordinates. Update them if altering the shaft profile or spacing.
