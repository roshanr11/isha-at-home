# Light at the threshold

These are real-time WebGL renders. [Photo records](../data/dhyanalinga-sources.json) give the public locations and provenance of `dh-portal-close` and `dh-night-axial`. No source image is mapped onto the scene. Camera, geometry, exposure controls and time of night stayed fixed while comparing lighting.

## Matching the close view

The outward face at the left edge was brighter than the recessed lining. Light reaching the individual split blocks also passed through the dimming applied to the outer pier. The [new shader](../src/arcade.ts) separates the two surfaces. It maps scan normals to the four measured margins on each mesh block and estimates raking light from the hall, weaker light from the pavement and the occlusion at chipped edges. The apparent exterior brightness adapts with eye position. This is an approximation to camera response.

On a 686 pixel wide copy of the 16:9 composition, inner paving seams cross the line at y ≈ 371 near x ≈ 294 and 392. Intersecting their rays with a nominal 0.314 m plane gives a spacing around 0.56 m. The adopted grid is 0.566 × 0.756 m with the long side along the passage. The previous grid was 0.83 × 0.79 m. A small, worn edge now catches light on one side of the joint. Colour and deposits on the vault follow the curved brick courses. The estimated dimensions describe this projection and could change with the assumed eye height.

The [measurement script](../scripts/measure-threshold.py) averages displayed RGB channels in eight fixed rectangles, then averages absolute differences over the 24 resulting values. The reference is the full 1920 × 1080 JPEG. The renders are 1344 × 756. The boxes and coefficients were chosen using this photograph. These measurements do not validate the whole image, establish physical reflectance or measure geometric accuracy.

| Step | Mean absolute difference on a 0–255 scale |
|---|---:|
| [Previous release](../renders/registration/ashlar-through.png) | 19.39 |
| [Separate stone and paving](../renders/registration/granite-1.png) | 8.88 |
| [More grazing light](../renders/registration/granite-2.png) | 5.09 |
| [Adjusted balance](../renders/registration/rake-through.png) | 4.24 |

## Testing the long view

The nearest post shadows initially reached too far into the centre. Moving the estimated pair of lamps from 4.56 to 3.45 m either side of the aisle moved the shadows toward the kerbs, but the middle of the foreground lost too much light. A further trial placed the pair at 4.21 m from the centreline. [The transport script](../scripts/transport.py) integrates the visibility of each area light and one diffuse bounce. The shader uses the same centre for the paving highlights.

The comparison averages colours within 25 × 25 pixel squares in both 1000 × 600 images before taking mean absolute differences. Smaller is closer for broad tone. The independent reverse camera [in the 2022 study](../renders/registration/spill-rear.png) checks that the silhouette is still visible. The [1995 approach](../renders/registration/spill-early.png) contains only field, woodland margin and terrain. This is a hypothetical early landscape.

| Axial view | Whole frame | Bottom 150 rows |
|---|---:|---:|
| [Previous release](../renders/registration/ashlar-aisle.png) | 21.23 | 16.00 |
| [Surface changes](../renders/registration/granite-aisle.png) | 20.35 | 12.21 |
| [Lights at 3.45 m](../renders/registration/spill-aisle.png) | 20.75 | 15.27 |
| [Selected lighting at 4.21 m](../renders/registration/rake-aisle.png) | 20.00 | 10.57 |

The final [close view](../renders/registration/rake-through.png) is byte-identical to the previous light trial and scores 4.24. The [1.9 m side step](../renders/registration/rake-lateral.png) checks continuity. The physical width of the outer return, the wash across the side reliefs and the fittings on the crown remain uncertain. The reverse and early frames document the 3.45 m trial. Those cameras face away from the lamps or predate the gallery. The lamp locations and powers are rendering estimates.

## Repeat

Use the local Python dependencies in [SETUP.md](../SETUP.md). Supply original files for the measurement commands. No source photo is needed to run the app.

```sh
node scripts/cycles/export.mjs
OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/transport.py
node scripts/check-lighting.mjs
# With the updated dev server on localhost:5173
node scripts/capture.mjs registration/rake-aisle 'v=0&hour=20' 1000 600
node scripts/capture.mjs registration/rake-lateral 'v=1&hour=20' 1000 600
node scripts/capture.mjs registration/rake-through 'v=2&hour=20' 1344 756
.venv/bin/python scripts/measure-threshold.py "$PORTAL_PHOTO" renders/registration/{ashlar,rake}-through.png
.venv/bin/python scripts/measure-threshold.py --axial "$AXIAL_PHOTO" renders/registration/{ashlar,granite,spill,rake}-aisle.png
```
