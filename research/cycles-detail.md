# Dhyanalinga under night lighting

14 December 2026 IST. These architectural reconstructions use the temple, arcade and sculpture meshes exported from the interactive site. The photographs informed visual comparisons only. The camera position, focal length, aspect ratio and direction are unchanged from the [previous study](cycles.md).

| View | Lens treatment | Neutral render | Reference |
| --- | --- | --- | --- |
| Axial approach | [1400 × 840](../renders/cycles/detail/calibrated-axial-film.png) | [15 samples](../renders/cycles/detail/calibrated-axial-night.png) | [dh-night-axial](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg) |
| Stone threshold | [1344 × 756](../renders/cycles/detail/calibrated-portal-film.png) | [12 samples](../renders/cycles/detail/calibrated-portal-night.png) | [dh-portal-close](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-239.jpeg) |

Both reference photographs are undated Isha Foundation material preserved in public repositories. See the [source register](../data/dhyanalinga-sources.json) for provenance and rights. The new panels interpret the subject and visible depth. The individual figures and their arrangement remain illustrative.

## What changed

* The three-dimensional model now includes the low fan over the gate, a pitched clay soffit, separated timber rafters, joints in the lintels, worn pillar faces and an edge column and bowl. [Masonry geometry](../src/masonry.ts) uses a different portion of the project's carving atlas for each of six panels. [The relief script](../scripts/relief.mjs) estimates shallow displacement from that atlas. The resulting surfaces cast real shadows.
* Both exports have 34 material batches. The axial view used 238,644 triangles at revision `ca8256f`, with digest `59dd0191c99a006928f7830a82fe51f2dba960547b5f59313a6d6b5080065603`. After this view started, a spacing correction brought the posts closer together and reduced the number of links. The threshold view uses that corrected scene, with 237,684 triangles and digest `624a285165af7cf8884fb30551a76c090c26c105a3ba1f4e7e96d6233be12f60`. [The additional Blender pass](../scripts/cycles/detail.py) identifies 720 remaining rectangular solids using triangle order, shared vertices, rectangular faces and prism topology. It reconstructs six quads per solid and adds three-segment bevels of 3.5 to 11 mm, limited by local dimensions. Already dressed stones, reliefs and organic shapes retain their original positions, UVs and shading normals.
* The stone, wood and earthen materials use world-scale texture variation, roughness variation and small normal perturbations. The rear bays below the triangular vents have a darker block pattern. Ambient occlusion in the materials helps represent local recesses at joints. The heights and extent of this detail are estimates.
* The area lights sit under the lower roof. Moving the brightest sources behind the nearest pillars produces the diagonal shadows at the foot of the frame. The dome wash, rear wall, lamp plinth and basin use different source sizes and colors. Brightness and lamp positions were inferred visually. The lighting setup is shared between both scenes.
* [Cycles](../scripts/cycles/render.py) traces up to five bounces on two CPU threads. The axial camera uses a six-bladed aperture at f/5.6 focused at 15.2 m, and the inward camera uses f/4.5 at 11.7 m. Intel Open Image Denoise processes the linear color, albedo and normal passes with noisy auxiliary data. The [separate compositor](../scripts/cycles/lens.py) adds two scales of glow, mild color dispersion, six-point diffraction, falloff and color balance. The neutral version has the same depth of field, using Blender’s AgX transform directly. The offline materials and lens treatment do not run in WebGL.

## Iteration log

1. The [first approach](../renders/cycles/detail/01-axial.png) and [inward draft](../renders/cycles/detail/02-portal.png) used the preceding mesh. Moving the light sources gave the desired foreground shadows. The shaft surfaces were noisy, and the black openings in the rear wall were too prominent.
2. The [second approach](../renders/cycles/detail/03-axial-film.png) and [threshold](../renders/cycles/detail/04-portal-film.png) added the rear courses and reduced the glossy response. The denoiser now handles noisy albedo and normal buffers. The [fifth draft](../renders/cycles/detail/05-axial.png) adjusted the golden dome and narrowed the broad foreground shadows.
3. The [sixth draft](../renders/cycles/detail/06-axial-film.png) introduced the new articulated roof, masonry, reliefs and hood. The wash obscured some of the carved detail. The final pass reduced this light and softened the contrast in the gneiss. The [seventh draft](../renders/cycles/detail/07-portal-film.png) informed the light levels around the foreground basin and lamps.
4. Revision `a8d4473` records the first detailed [axial lens view](../renders/cycles/detail/axial-film.png) and [threshold lens view](../renders/cycles/detail/portal-film.png), plus the neutral [approach](../renders/cycles/detail/axial-night.png) and [inward frame](../renders/cycles/detail/portal-night.png). That scene had 34 batches, 227,456 triangles, 722 beveled solids and digest `29b2b80a6ec77b06fbdfd6b300e84325c0a5d488be7c1dd233cc223579c314dd`. Its crown and barrier feet read about 17 and 22 px too high. Tracing and denoising took 211 s and 191 s respectively. Use that revision and its copy of these notes to reproduce the earlier images at 22 and 18 samples.
5. In the calibrated pair the camera stays fixed. The black stone now has a rounded crown at local y = 4.191 m, with closer horizontal bands. The figure corresponds numerically to the 13 ft 9 in length in the [Tamil account](history.md). The model uses it as an elevation above the scene datum. How much stone is concealed under the base is unknown. The barrier moved 1.60 m toward the threshold, the basin moved with it, and the three hanging chains have individual links. The vents are smaller. New shaped stones fill the area above the arch under the hood. The basin lights moved forward 1.60 m and the crown lights down 0.249 m. The axial frame keeps a 1.550 m barrier span, while the threshold and live model have a 1.286 m span.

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

In the [earlier axial render](../renders/cycles/axial-film.png) the first shadows crossed the aisle almost horizontally. In the new view they taper diagonally toward the camera as in the photograph. The bases, clay soffit and individual relief scenes are easier to distinguish. The new stone course closes the former gaps beneath the hood. The two foreground shadows still spread farther toward the center than in the source, and the side bays remain less detailed. A measured roof section and a second approach angle would help separate errors in the side bays from the lens estimate. The calibrated axial frame took about 101 seconds of tracing and denoising.

### Threshold comparison

For the 1344 × 756 render the photographic coordinates are the hand readings on the 1920 × 1080 image multiplied by 0.7. The post spacing uses the horizontal distance between the two projected post axes where they meet the floor. Measurements are rounded to the nearest pixel. Sub-pixel differences are below the uncertainty of the reference.

| Threshold feature | Reference, px | Revision `a8d4473`, px | Calibrated, px |
| --- | ---: | ---: | ---: |
| Stone crown, y | 133 | 116 | 133 |
| Front of barrier feet, y | 461 | 439 | 460 |
| Front contact of basin with floor, y | 454 | 434 | 454 |
| Post center spacing at floor | 153 | 157 | 153 |
| Clear width at y = 378 | 635 | 643 | 643 |
| Center of underside of arch, y | 43 | 43 | 43 |

The crown point projects at y = 132.8. Its front curve reaches y = 132.1. The two front feet and basin now touch the floor close to their apparent reference heights. Moving the barrier forward with its previous width projected 184 px between the posts at this camera. Narrowing the span brought the projection to 153 px. This uses the photograph to fit both distance and spacing. The rear vents remain high. The outer pair’s tips project at about y = 264 versus 295 in the reference. In the full frame the chain casts a narrow shadow across the basin. The chain and pillars are brighter than the photographic barrier. The foreground stone is more textured and the upper returns are more angular than in the photograph. These observations apply to a fitted view without survey control. The threshold render took about 132 seconds of tracing and denoising. The two lens passes took about 2.5 and 3.1 seconds respectively.

The following snippet reproduces the point comparisons in the table from the local dimensions in [the model](../src/dhyanalinga.ts). The front foot uses the nominal floor at y = 0.322 and the 0.10 m half-depth of a post. The basin’s front contact is 0.21 m ahead of its center. The aperture values come from [the triangle projection script](../scripts/cycles/measure.mjs).

```sh
node --input-type=module <<'JS'
import { PerspectiveCamera, Vector3 } from 'three'
const camera = new PerspectiveCamera(38.1631, 1344/756, .01, 1000)
camera.position.set(-.09458, 1.52, 16.10996)
camera.lookAt(.0573, .61, 0)
camera.updateMatrixWorld()
function pixel(x,y,z) {
  const q = new Vector3(x,y,z).project(camera)
  return [(q.x+1)*672, (1-q.y)*378]
}
for (const [top,post,basin,x] of [[4.44,5.36,4.83,.775],[4.191,6.96,6.43,.643]]) {
  const width = pixel(x,.322,post)[0] - pixel(-x,.322,post)[0]
  const foot = (pixel(-x,.322,post+.10)[1] + pixel(x,.322,post+.10)[1])/2
  console.log(pixel(0,top,0)[1], foot, pixel(0,.322,basin+.21)[1], width)
}
JS
```

## Reproduction

Use the [offline dependencies and credits](cycles.md#credits) from the baseline study, Linux x86-64, Node 24, Chromium and Blender 4.3.2 with Cycles. The following commands run from the project root in a Git checkout. The axial input comes from a separate extraction of revision `ca8256f` in the ignored local cache. Its surface maps match the threshold revision. The current Blender code renders both exports. The optional `--detail` flag keeps these images and their denoiser buffers in separate directories. Software versions, floating-point behavior and CPU differences can change output bytes. [Checksums](../renders/cycles/detail/sha256.txt) identify the reviewed images including the lower-resolution trials.

```sh
set -eu
npm ci
node scripts/cycles/export.mjs
node scripts/cycles/measure.mjs
if [ ! -s .cache/cycles/59dd.json ]; then
  base=$(mktemp -d .cache/cycles/axial-XXXXXX)
  git archive ca8256f package.json package-lock.json index.html vite.config.ts tsconfig.json \
    src scripts public/materials data | tar -x -C "$base"
  (cd "$base" && npm ci && node scripts/cycles/export.mjs)
  cp "$base/.cache/cycles/sanctuary.json" .cache/cycles/59dd.json
fi
node scripts/cycles/measure.mjs .cache/cycles/59dd.json
sh scripts/cycles/get-oidn.sh
export BLENDER_USER_RESOURCES="$PWD/.cache/cycles/blender" OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=2
mkdir -p "$BLENDER_USER_RESOURCES"
for view in calibrated-axial-night calibrated-portal-night; do
  if [ "$view" = calibrated-axial-night ]; then
    set -- --width 1400 --samples 15 --input .cache/cycles/59dd.json
  else
    set -- --width 1344 --samples 12 --portal
  fi
  blender -b -t 2 --factory-startup --python-exit-code 1 \
    --python scripts/cycles/render.py -- --detail --name "$view" --denoise "$@"
  blender -b -t 2 --factory-startup --python-exit-code 1 \
    --python scripts/cycles/lens.py -- --detail "$view"
done
```

The main render accepts `--input PATH` after the Blender separator to use a specific mesh export. Keep the referenced material maps at the matching revision. Drafts may use `--width 704 --samples 7` with a different output name. Neither path needs a photograph, an external rendering service or a GPU.
