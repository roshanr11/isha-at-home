# Two night views from the web geometry

14 December 2026 IST. These are original offline architectural studies rendered from the same `sanctuary()` meshes as the interactive walk. They are reconstructions. Neither image is an archival photograph. The live WebGL renderer has a separate, less costly lighting model.

| View | Eye, in Dhyanalinga local metres | Target | Vertical field of view | Cycles frame |
| --- | --- | --- | --- | --- |
| [Axial approach](../renders/cycles/axial-night.png) | (0, 1.85, 31.6) | (1.37, 1.71, 0) | 53° | 1400 × 840, 28 samples |
| [Stone threshold](../renders/cycles/portal-night.png) | (−0.09458, 1.52, 16.10996) | (0.0573, 0.61, 0) | 38.1631° | 1344 × 756, 22 samples |

[Axial view with lens response](../renders/cycles/axial-film.png) · [Threshold with lens response](../renders/cycles/portal-film.png)

## Reproduce

Use Linux x86-64 with Blender 4.3.2 including Cycles and NumPy, Node 24, Chromium, curl, tar, sha256sum and the checked-in materials. The website and production build do not require this offline toolchain. From the project root run the following.

```sh
npm ci
sh scripts/cycles/build.sh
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
* At the reviewed revision, 26 mesh batches contained 113,586 triangles. All exported attributes passed finite-value and size checks. The SHA-256 of the serialized `meshes` array was `ea104391597f82fc29941741f9cc4f8be1c2696fcbb4009cd47d3e544ad25d0a`. This digest stayed unchanged after a WebGL-only shader change. The export separately records file hashes, since a shader edit can change the source file hash without changing the mesh.
* [render.py](../scripts/cycles/render.py) maps the Three.js axes (X, Y, Z) to Blender (X, −Z, Y) and reverses the inner shell's back faces. It uses the original WebP maps, adjusted tints, shallow bump mapping, object-space grain over the dome and metre-scale paving joints. Warm area lights model ceiling pools, indirect bounce, the relief wash, dome floodlighting and the altar. Their locations and powers are visual estimates. No photometric or surveyed lighting plan was available. There is no image plane or photograph in the scene.
* CPU path tracing uses two threads, a fixed seed, adaptive sampling and up to five bounces. The installed Blender package has no linked denoiser. The full render passes the linear HDR, albedo and normal buffers to the standalone Intel Open Image Denoise RT filter. Blender then writes the final PNG through its AgX medium-high contrast transform. CPU, driver and software version differences may change image bytes.
* [lens.py](../scripts/cycles/lens.py) produces an additional interpretation of each linear render in Blender’s compositor. Off-axis falloff, stronger at the threshold, a six-point lens streak at the brightest sources, soft glare and color balance bring the response closer to the reference. These are camera effects applied only to the project’s render. The neutral frames remain available for comparison. No geometry, pose or field of view changes.
* Only the approach, dome and visible sanctuary axis are exported. The outdoor setting beyond this group is a near-black night world. The position of light fixtures, floor joints, material response and relief iconography remain illustrative. Do not infer the age of these features from the renders.

## Reference and iteration

The main guide was [dh-night-axial](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg), Isha website material on GitHub. The inward view was checked against [dh-portal-close](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-239.jpeg), an Isha Foundation wallpaper mirrored by ashoksumaniya. Photographer and capture date are unknown for both. See [the source index](../data/dhyanalinga-sources.json) and [the camera audit](dhyanalinga.md). These references were inspected visually. None of their pixels were used to texture, light or composite the renders. Both angles informed refinement, so neither counts as a blind validation.

1. [Early arcade](../renders/cycles/01-arcade-study.png) revealed severe plaster streaking, a dark middle aisle and only one visible relief on each side. The nearest panels were outside the camera and a farther pair aligned behind the front pillars.
2. [Light study](../renders/cycles/02-light-study.png) used the corrected panel positions and a softer plaster response. A bright frontal fill flattened the first pillars. Subsequent changes reduced this fill and emphasized side incidence.
3. [Threshold study](../renders/cycles/03-threshold-study.png) showed a dark band behind the lip and an abrupt spotlight cut across the floor. The next setup widened the inner wash, lit the sill and brought a tighter light onto the crown.

## Review of the full-resolution views

The axial frame took 114 s wall time including denoising on two CPU threads. The hood, tip and post spacing follow the [earlier projection review](dhyanalinga.md). The better-resolved amber pools and natural contact shadows reveal remaining departures. The nearest pillar faces are still lighter than in the photo. The repeated yogi reliefs differ from the actual carvings. The wide lintel behind the serpent and the deeply shaded side returns need an oblique architectural reference. The illuminated dome and dark sky do not validate the distant terrain.

The threshold frame took 133 s including denoising. With the 1920 × 1080 reference scaled numerically by 0.7 to compare at 1344 × 756, the silhouette center reads x ≈ 668 px in the render versus ≈ 670 px in the reference. The upper point of the black stone is at approximately y = 116 versus 133 px, and the lower lip at y ≈ 569 versus 564 px. The inside jambs at mid-height span roughly 530 px in the render versus 635 px in the photo. The portal is visibly too narrow, and a bright floor wash and even block courses replace an irregular dark reveal. Address the local width and coursing with a measured tunnel cross-section before moving the camera again. The distances are hand readings from two projected views. They do not measure real-world dimensions.

The two compositor stages took a few additional seconds each. [Render hashes](../renders/cycles/sha256.txt) identify the delivered files including development studies, which retain earlier lighting and geometry iterations.

## Credits

Model, surface maps and renderer setup are original to this project. Blender 4.3.2 provides Cycles and AgX. Intel [Open Image Denoise 2.4.1](https://github.com/RenderKit/oidn/releases/tag/v2.4.1) is distributed separately under Apache 2.0 with upstream notices in the release. [The fetch script](../scripts/cycles/get-oidn.sh) downloads the official Linux archive over HTTPS and verifies its publisher-provided SHA-256, `b69ca2443a226ef692ca46bdc4f89995b1e99091f2665b906cbe07e9673e48cc`, before extraction. No third-party binaries, photographs or intermediate EXR or PFM buffers are distributed here.
