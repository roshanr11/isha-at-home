# Dhyanalinga under night lighting

14 December 2026 IST. These architectural reconstructions use the temple, arcade and sculpture meshes exported from the interactive site. The photographs informed visual comparisons only. The camera position, focal length, aspect ratio and direction are unchanged from the [previous study](cycles.md).

| View | Lens treatment | Neutral render | Reference |
| --- | --- | --- | --- |
| Axial approach | [1400 × 840](../renders/cycles/detail/axial-film.png) | [22 samples](../renders/cycles/detail/axial-night.png) | [dh-night-axial](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg) |
| Stone threshold | [1344 × 756](../renders/cycles/detail/portal-film.png) | [18 samples](../renders/cycles/detail/portal-night.png) | [dh-portal-close](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-239.jpeg) |

Both reference photographs are undated Isha Foundation material preserved in public repositories. See the [source register](../data/dhyanalinga-sources.json) for provenance and rights. The new panels interpret the subject and visible depth. The individual figures and their arrangement remain illustrative.

## What changed

* The three-dimensional model now includes the low fan over the gate, a pitched clay soffit, separated timber rafters, joints in the lintels, worn pillar faces and an edge column and bowl. [Masonry geometry](../src/masonry.ts) uses a different portion of the project's carving atlas for each of six panels. [The relief script](../scripts/relief.mjs) estimates shallow displacement from that atlas. The resulting surfaces cast real shadows.
* The export has 34 material batches and 227,456 triangles before offline bevels. The mesh digest is `29b2b80a6ec77b06fbdfd6b300e84325c0a5d488be7c1dd233cc223579c314dd`. [The additional Blender pass](../scripts/cycles/detail.py) identifies 722 remaining rectangular solids using triangle order, shared vertices, rectangular faces and prism topology. It reconstructs six quads per solid and adds three-segment bevels of 3.5 to 11 mm, limited by local dimensions. Already dressed stones, reliefs and organic shapes retain their original positions, UVs and shading normals.
* The stone, wood and earthen materials use world-scale texture variation, roughness variation and small normal perturbations. The rear bays below the triangular vents have a darker block pattern. Ambient occlusion in the materials helps represent local recesses at joints. The heights and extent of this detail are estimates.
* The area lights sit under the lower roof. Moving the brightest sources behind the nearest pillars produces the diagonal shadows at the foot of the frame. The dome wash, rear wall, lamp plinth and basin use different source sizes and colors. Brightness and lamp positions were inferred visually. The lighting setup is shared between both scenes.
* [Cycles](../scripts/cycles/render.py) traces up to five bounces on two CPU threads. The axial camera uses a six-bladed aperture at f/5.6 focused at 15.2 m, and the inward camera uses f/4.5 at 11.7 m. Intel Open Image Denoise processes the linear color, albedo and normal passes with noisy auxiliary data. The [separate compositor](../scripts/cycles/lens.py) adds two scales of glow, mild color dispersion, six-point diffraction, falloff and color balance. The neutral version has the same depth of field, using Blender’s AgX transform directly. The offline materials and lens treatment do not run in WebGL.

## Iteration log

1. The [first approach](../renders/cycles/detail/01-axial.png) and [inward draft](../renders/cycles/detail/02-portal.png) used the preceding mesh. Moving the light sources gave the desired foreground shadows. The shaft surfaces were noisy, and the black openings in the rear wall were too prominent.
2. The [second approach](../renders/cycles/detail/03-axial-film.png) and [threshold](../renders/cycles/detail/04-portal-film.png) added the rear courses and reduced the glossy response. The denoiser now handles noisy albedo and normal buffers. The [fifth draft](../renders/cycles/detail/05-axial.png) adjusted the golden dome and narrowed the broad foreground shadows.
3. The [sixth draft](../renders/cycles/detail/06-axial-film.png) introduced the new articulated roof, masonry, reliefs and hood. The wash obscured some of the carved detail. The final pass reduced this light and softened the contrast in the gneiss. The [seventh draft](../renders/cycles/detail/07-portal-film.png) informed the light levels around the foreground basin and lamps.

## Comparison with photographs

The roof, rafter spacing, stonework and surface wear are estimates. Neither photograph is an independent test because both were used during refinement. The table uses hand-read visible boundaries, with the 1400 × 840 image coordinates divided by 1.4 to compare against the 1000 × 600 reference. Readings at highlights vary by several pixels. The two aperture entries use `measure.mjs` on the actual exported mesh before the offline edge rounding.

| Axial feature | Reference, px | Detailed render, px |
| --- | ---: | ---: |
| Dome tangent beside the finial, y | 134 | 134 |
| Bright tip, y | 108 | 114 |
| Low hood silhouette, y | 211 | 217 |
| Width of clear opening at y = 313 | 90–103 | 100 |
| Center of underside of arch, y | 290 | 279 |
| Bottom edge of central riser, y | 374 | 365 |

In the [earlier axial render](../renders/cycles/axial-film.png) the first shadows crossed the aisle almost horizontally. In the new view they taper diagonally toward the camera as in the photograph. The bases, clay soffit and individual relief scenes are easier to distinguish. The two foreground shadows still spread farther toward the center than in the source. The bright rectangular returns behind the fan and the closed side bays differ from the photographed entrance. A measured roof section and a second approach angle would help separate errors in those structures from the lens estimate. Tracing and denoising this frame took approximately 211 s with the CPU shared between jobs.

At the [threshold](../renders/cycles/detail/portal-film.png) the rear wall now shows low horizontal courses and the brick banding wraps around the chamber. The highlights along the central stone, the hanging chain and the floor remain brighter than in the reference, and the upper side returns are more angular. The fixed camera retains its earlier projected clear width of 643 px against approximately 635 px in the scaled photograph, and its arch top is at y = 43 px. The black stone crown and the barrier feet are still about 17 and 22 px too high. The final inward frame took approximately 191 s of tracing and denoising. Lens processing added about 7 s to the axial view and 2 s to this view.

## Reproduction

Use the [offline dependencies and credits](cycles.md#credits) from the baseline study, Linux x86-64, Node 24, Chromium and Blender 4.3.2 with Cycles. The following commands run from the project root. The optional `--detail` flag keeps these images and their denoiser buffers in separate directories. Software versions, floating-point behavior and CPU differences can change output bytes. [Checksums](../renders/cycles/detail/sha256.txt) identify the reviewed images including the lower-resolution trials.

```sh
set -eu
npm ci
node scripts/cycles/export.mjs
node scripts/cycles/measure.mjs
sh scripts/cycles/get-oidn.sh
export BLENDER_USER_RESOURCES="$PWD/.cache/cycles/blender" OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=2
mkdir -p "$BLENDER_USER_RESOURCES"
for view in axial-night portal-night; do
  if [ "$view" = axial-night ]; then
    set -- --width 1400 --samples 22
  else
    set -- --width 1344 --samples 18 --portal
  fi
  blender -b -t 2 --factory-startup --python-exit-code 1 \
    --python scripts/cycles/render.py -- --detail --name "$view" --denoise "$@"
  blender -b -t 2 --factory-startup --python-exit-code 1 \
    --python scripts/cycles/lens.py -- --detail "$view"
done
```

The main render accepts `--input PATH` after the Blender separator to use a specific mesh export. Keep the referenced material maps at the matching revision. Drafts may use `--width 704 --samples 7` with a different output name. Neither path needs a photograph, an external rendering service or a GPU.
