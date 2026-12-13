# Two night views from the web geometry

For the later carved panels, roof, beveled stone and revised optics see [the detailed Cycles study](cycles-detail.md). The renders below preserve the preceding iteration at revision `da79b73`.

14 December 2026 IST. These are original offline architectural studies rendered from the same `sanctuary()` meshes as the interactive walk. They are reconstructions. Neither image is an archival photograph. The live WebGL renderer has a separate, less costly lighting model.

| View | Eye, in Dhyanalinga local metres | Target | Vertical field of view | Cycles frame |
| --- | --- | --- | --- | --- |
| [Axial approach](../renders/cycles/axial-night.png) | (0, 1.85, 31.6) | (1.37, 1.71, 0) | 53° | 1400 × 840, 28 samples |
| [Stone threshold](../renders/cycles/portal-night.png) | (−0.09458, 1.52, 16.10996) | (0.0573, 0.61, 0) | 38.1631° | 1344 × 756, 22 samples |

[Axial view with lens response](../renders/cycles/axial-film.png) · [Threshold with lens response](../renders/cycles/portal-film.png)

## Reproduce

Use Linux x86-64 with Blender 4.3.2 including Cycles and NumPy, Node 24, Chromium, curl, tar, sha256sum and the checked-in materials. The website and production build do not require this offline toolchain. To reproduce these earlier images use a separate checkout of `da79b73`. The original build script writes to these baseline paths. From that checkout run the following.

```sh
npm ci
sh scripts/cycles/build.sh
node scripts/cycles/measure.mjs
```

The script refreshes the scene export and renders both full frames sequentially. The Blender command alone uses the most recent export. For a faster local lighting trial use the following. This lower sample count leaves substantial noise without a denoiser.

```sh
node scripts/cycles/export.mjs
blender -b -t 2 --factory-startup --python-exit-code 1 \
  --python scripts/cycles/render.py -- --name study --width 600 --samples 8
```

Add `--portal` after the Blender separator to inspect the second lens. For the first lens, `--x 1.9` translates the eye laterally while keeping the target. To include CPU denoising, run `sh scripts/cycles/get-oidn.sh` once and pass `--denoise` after the separator. Keep the cache out of the source archive.

## How the frames were made

* [export.mjs](../scripts/cycles/export.mjs) serves the app locally using Vite with a separate dependency cache. Headless Chromium imports [the model](../src/dhyanalinga.ts) directly. Object transforms are applied before writing the float32 triangle positions, shading normals and UV coordinates, material settings and texture identifiers to `.cache/cycles/sanctuary.json`. The export excludes transparent glows and does not execute the WebGL lighting shader.
* The baseline export has 28 mesh batches and 127,424 triangles. All attributes passed finite-value and size checks. The serialized `meshes` array has SHA-256 `6a5637643cf2dbbd279969e3122762cfb38333545def4ac8f43e3e987954934c`. The export records source hashes separately because WebGL shader edits can change a file hash while preserving the mesh.
* [render.py](../scripts/cycles/render.py) maps the Three.js axes (X, Y, Z) to Blender (X, −Z, Y) and reverses the inner shell's back faces. It uses the original WebP maps, adjusted tints, shallow bump mapping, object-space grain over the dome and metre-scale paving joints. Warm area lights model ceiling pools, indirect bounce, the relief wash, dome floodlighting and the altar. Their locations and powers are visual estimates. No photometric or surveyed lighting plan was available. There is no image plane or photograph in the scene.
* CPU path tracing uses two threads, a fixed seed, adaptive sampling and up to five bounces. The installed Blender package has no linked denoiser. The full render passes the linear HDR, albedo and normal buffers to the standalone Intel Open Image Denoise RT filter. Blender then writes the final PNG through its AgX medium-high contrast transform. CPU, driver and software version differences may change image bytes.
* [lens.py](../scripts/cycles/lens.py) produces an additional interpretation of each linear render in Blender’s compositor. Off-axis falloff, stronger at the threshold, a six-point lens streak at the brightest sources, soft glare and color balance bring the response closer to the reference. These are camera effects applied only to the project’s render. The neutral frames remain available for comparison. No geometry, pose or field of view changes.
* Only the approach, dome and visible sanctuary axis are exported. The outdoor setting beyond this group is a near-black night world. The position of light fixtures, floor joints, material response and relief iconography remain illustrative. Do not infer the age of these features from the renders.

## Reference and iteration

The main guide was [dh-night-axial](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg), Isha website material on GitHub. The inward view was checked against [dh-portal-close](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-239.jpeg), an Isha Foundation wallpaper mirrored by ashoksumaniya. Photographer and capture date are unknown for both. See [the source index](../data/dhyanalinga-sources.json) and [the camera audit](dhyanalinga.md). These references were inspected visually. None of their pixels were used to texture, light or composite the renders. Both angles informed refinement, so neither counts as a blind validation.

1. [Early arcade](../renders/cycles/01-arcade-study.png) revealed severe plaster streaking, a dark middle aisle and only one visible relief on each side. The nearest panels were outside the camera and a farther pair aligned behind the front pillars.
2. [Light study](../renders/cycles/02-light-study.png) used the corrected panel positions and a softer plaster response. A bright frontal fill flattened the first pillars. Subsequent changes reduced this fill and emphasized side incidence.
3. [Threshold study](../renders/cycles/03-threshold-study.png) showed a dark band behind the lip and an abrupt spotlight cut across the floor. The next setup widened the inner wash, lit the sill and brought a tighter light onto the crown.
4. The previous [axial](../renders/cycles/04-axial-before.png) and [inward](../renders/cycles/05-portal-before.png) frames used 26 batches and 113,586 triangles. The earlier export at revision `52a48e3` had mesh digest `ea104391597f82fc29941741f9cc4f8be1c2696fcbb4009cd47d3e544ad25d0a`. Its stone return projected too far into the opening and the dark coils appeared to float. The full frames took 114 and 133 seconds respectively.
5. I kept both camera poses and the exterior arch fixed. I moved the deeper rectangular backing away from the sightline, estimated a 1.787 m half-opening at local z = 10.01 m and let each wall converge by 58 mm per metre toward the entrance. These dimensions fit the images and await survey confirmation. [WebGL threshold](../renders/cycles/06-portal-review.png) and [axial check](../renders/cycles/07-axial-review.png) showed a better opening but also flat dark blocks and stripes along the widened sill.
6. [A small Cycles trial](../renders/cycles/08-portal-draft.png) and [another WebGL pass](../renders/cycles/09-portal-review.png) informed the split-face material and grazing light. Five unequal courses now have staggered vertical joints, recessed mortar, shallow chips and individually offset UVs. The new plinth carries the coils and small lamps. The fine barrier is three numerical catenaries over a grounded basin. Their actual sag, finish and distances from the camera remain estimates. The final WebGL checks show the [threshold](../renders/cycles/10-portal-review.png) and [approach](../renders/cycles/11-axial-review.png) after those corrections.

## Fixed-camera comparison

[measure.mjs](../scripts/cycles/measure.mjs) projects the exported triangles into the two camera frames. It intersects screen-space edges of the threshold masonry with a horizontal line for the jambs and a vertical line for the top of the opening. It reads the current scene by default and accepts a path to a different export for comparisons. The earlier scene used the previous digest above. The threshold readings use the original 1920 × 1080 reference multiplied numerically by 0.7. Axial readings are at the photograph’s 1000 × 600 dimensions. These targets are approximate visual readings, with uncertainty of several pixels where highlights or shadows conceal the edge.

| Projected feature in pixels | Earlier model | Revised model | Reference, approximate |
| --- | ---: | ---: | ---: |
| Threshold left edge at y = 378 | 413.2 | 356.5 | 358 |
| Threshold right edge at y = 378 | 940.6 | 999.7 | 993 |
| Threshold width at y = 378 | 527.4 | 643.2 | 635 |
| Threshold arch top at x = 672 | 64.8 | 42.5 | 43 |
| Approach opening at y = 313 | 86.5 | 99.8 | 90–103 |
| Approach arch top at x = 474 | 278.8 | 279.1 | 290 |

The inward view’s width discrepancy fell from about 108 to 8 pixels. The smaller remaining error on the left and larger error on the right may reflect the inferred splay, crop or camera position. The stone silhouette still centers near x = 668 against roughly 670 in the photograph. The crown remains about 17 px high, at y = 116 versus 133. The front sill remains about 5 px low, at y = 569 versus 564. In the approach image the left and right transitions between lit stone and shadow are indistinct. Depending on which contour is followed, the total opening reads about 90 to 103 pixels wide. The top of the opening remains about 11 pixels too high in that view. The numerical precision of the projected mesh does not imply equivalent knowledge of the real building.

## Review of the revised full-resolution views

The revised approach took about 154 s of path tracing and denoising, the threshold about 163 s. The final lens pass took roughly 2 s per view. All stages used two CPU threads. These estimates exclude scene export and file transfers.

At the threshold the new dark courses retain texture, the sill meets both reveals and the basin casts a visible contact shadow. The stronger glare on the centre of the floor and outer arch stones visible at the top corners differ from the reference. The rear bays are too dark and uniform. The barrier feet at y ≈ 439 still sit about 22 px above their position in the scaled photograph. A measured section through the floor and sill would help resolve their depth.

In the axial view the hood, tip and post spacing follow the [earlier projection review](dhyanalinga.md). The better-resolved amber pools and contact shadows reveal remaining departures. The nearest pillar faces are lighter than in the photo. The repeated yogi reliefs differ from the actual carvings. The wide lintel behind the serpent and the deeply shaded side returns need an oblique architectural reference. The illuminated dome and dark sky do not validate the distant terrain.

[Render hashes](../renders/cycles/sha256.txt) identify the delivered files including development studies, which retain earlier lighting and geometry iterations.

## Credits

Model, surface maps and renderer setup are original to this project. Blender 4.3.2 provides Cycles and AgX. Intel [Open Image Denoise 2.4.1](https://github.com/RenderKit/oidn/releases/tag/v2.4.1) is distributed separately under Apache 2.0 with upstream notices in the release. [The fetch script](../scripts/cycles/get-oidn.sh) downloads the official Linux archive over HTTPS and verifies its publisher-provided SHA-256, `b69ca2443a226ef692ca46bdc4f89995b1e99091f2665b906cbe07e9673e48cc`, before extraction. No third-party binaries, photographs or intermediate EXR or PFM buffers are distributed here.
