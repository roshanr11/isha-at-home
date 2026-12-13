# Forest cover and the far ridge from the promenade

The [south promenade photograph](https://github.com/charwin19/compass/blob/fbbf380fe94495b47704183fb945b2902733cfb9/frontend/images/destinations/coimbatore.jpg) gives a rare unobstructed view of nearly the entire crest above Adiyogi. The [source register](../data/early-sources.json) identifies it as `adi-yellow-path`. A smaller copy comes from the same exposure, as documented in the [early evidence review](early-audit.md). Capture date, photographer, original focal length, crop and weather remain unknown. The photographs in this study are external comparison references. Their pixels are absent from the scene and repository.

## The long view

The baseline for view 32 places the eye on the modelled axis, 400.57 m south of Adiyogi. The camera is well outside the foreground shrine studies. Its narrow field of view magnifies errors in the terrain and alignment. The ridge can legitimately cross above the crown here while appearing lower behind the shoulders near the steps. See the [earlier skyline audit](skyline-audit.md) for the close views.

I marked the visible crest every 50 columns in the 1280 × 1707 file. Of the 26 readings, 13 constrain the solution and the intervening 13 test interpolation. Image coordinates start at the upper left. For each trial focal length, the apparent base and top near rows 1290 and 829 set a first-order range using the documented 34.14 m height. The pitch uses the apparent base and an assumed eye 1.65 m above a level path. Yaw aims the centre of the sculpture toward column 610. The solver then minimises vertical ridge errors using the DEM alone. It checks the solution against the entire terrain mesh. The decorative crown fringe has no effect on the fit.

| Model | Focal length in pixels | Mean fitted error | Mean withheld error | Maximum withheld error |
| --- | ---: | ---: | ---: | ---: |
| Eye on axis | 5408.97 | 3.95 px | 4.46 px | 10.94 px |
| Eye allowed to drift 2.94 m east | 5408.37 | 3.73 px | 3.93 px | 9.78 px |

The gain from a free horizontal offset is small relative to uncertainties in the steps, real path elevations, optical centre, depth of the crown and reading the skyline through trees. The axial eye in Adiyogi-local metres is (0, 1.65, 400.56884817), with an aim point at (2.22169197, 32.31589633, 0) and a vertical field of view of 17.93392768°. These digits reproduce the calculation. The physical camera location is approximate. The withheld points are from the same photograph. This test cannot establish survey accuracy or date the path, signs, barriers or planting.

### Sensitivity to paving registration

The mapped promenade is slightly west of the sculpture axis. The photograph’s near chevrons and pavement edges give an independent reason to test camera offsets to the west. I held the axial focal length, distance south and horizontal aim fixed. The two westward alternatives use the original vertical aim first. Keeping pitch exactly fixed provides another check.

| World X in metres | Vertical constraint | Mean error, all 26 | Mean error, withheld 13 | Maximum error, withheld 13 |
| --- | --- | ---: | ---: | ---: |
| 585.5 | Axial solution | 4.207 px | 4.464 px | 10.937 px |
| 581.3 | Same aim | 5.052 px | 4.694 px | 9.606 px |
| 579.8 | Same aim | 5.333 px | 5.165 px | 10.931 px |
| 579.8 | Same pitch | 5.351 px | 5.182 px | 11.005 px |

The [paving check](../scripts/fit-promenade.py) supports the X = 579.8 m solution using the original aim. This puts the eye at (−5.7, 1.65, 400.56884817) in local coordinates. Its yaw is −0.01977353 radians, with a pitch of 0.07639195 radians for the original aim or 0.07640566 radians if locked. The difference from the axial solution in mean error on the reserved points is less than one pixel. The skyline alone is a weak constraint on the exact side of the walkway. The [camera list](../src/views.ts) records the adopted pose.

### A possible exposed face

A pale, vertically streaked patch occupies roughly columns 425–591 and rows 724–775. A second ridge projects into the same area. To exclude hidden surfaces, [the calculation](../scripts/distance-cliff.py) intersects a screen grid at four-pixel spacing with projected triangles, retains the nearest hit and interpolates the saved surface gradients with perspective correction.

| Axial camera region | Samples | Median depth along view axis | Median slope |
| --- | ---: | ---: | ---: |
| Pale patch | 546 | 7412 m | 34.4° |
| Same rows, columns 20–400 | 1235 | 7129 m | 31.5° |
| Same rows, columns 620–1260 | 2080 | 7286 m | 42.6° |
| Below the patch, rows 790–920 | 1386 | 7092 m | 30.6° |

The bright area does project onto a steep slope. The adopted westward eye puts its median depth at 7421 m and median slope at 41.2°. The same band to the right is at 42.8°. Shifting the eye to the eastern fit changes the median patch slope to 30.5°. These observations give too little evidence to locate an individual rock face. The usual slope response remains in place. No ridge, cliff or surface elevation was moved to fit the image. [Terrain sources and attribution](terrain.md) cover Copernicus GLO-30 and USGS SRTM. The two elevation products describe surfaces from different periods.

## Vegetation evidence

The [pond photograph](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/ashram-velliangiri.jpg) shows dense green slopes, lighter individual crowns, shaded foliage under the canopy and a low dark transition into the grounds. The [eastern view of Adiyogi](https://github.com/SadhanKumar-07/tnxr.github.io/blob/50b05f5d0432b94e63934e657606dbc6e2c48632/Coimbatore/ImagesCOB/isha.jpg) and the south promenade photograph show a low band of trees at the foot of the ridge. The [January twilight image](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/adiyoginew.jpg) constrains the darkening of the tree line at dusk. Their exposure and colour treatments differ.

The [regional audit](survey.md) describes a public Sentinel-1, Sentinel-2 and SRTM classification trained with Dynamic World labels. I counted its annual 2019–2026 labels in broad sectors. Bounds use local metres east and south. Counts pool repeated observations of approximately 50 m cells. They give context for relative woodland density. They cannot resolve individual trees, land uses in 1995 or annual changes in the presence of specific vegetation.

| Sector | East limits | South limits | Tree labels / valid observations |
| --- | ---: | ---: | ---: |
| Western margin | −350 to −80 | −330 to 330 | 508 / 672 |
| Western hill | −1500 to −350 | −500 to 500 | 3531 / 3680 |
| Western ridge | −3800 to −1500 | −500 to 500 | 6620 / 7520 |
| North margin | 200 to 900 | −1600 to −800 | 969 / 1920 |
| North valley | 0 to 1000 | −3400 to −1800 | 1958 / 5376 |
| Northern slopes | 0 to 1000 | −7000 to −3400 | 5754 / 6920 |
| Eastern approach | 800 to 1000 | 200 to 650 | 2 / 288 |

The northern slope box also contains 5344 missing observations beyond the available classification. The west is strongly wooded in this product. The north valley is mixed. The eastern sector supports retaining an open approach. No classification grid, parcel mask, new road, stream, field boundary or tree position enters the model from this comparison. Existing present-day planting remains gated separately from earlier woodland. The woodland at earlier dates is an illustration.

## Rendering decisions

The following public implementations guided the experiments. The shaders, generated canopy and tests here are original.

- [SamG-Coder, ProcThreeTree forest rendering](https://github.com/SamG-Coder/ProcThreeTree/blob/c4a89c08a8805cad56feca5d6c3a622b771e0375/docs/forest.md) and [impostor guide](https://github.com/SamG-Coder/ProcThreeTree/blob/c4a89c08a8805cad56feca5d6c3a622b771e0375/docs/impostors.md) describe lighting, grouping and the memory cost of storing views. This scene keeps its existing side and overhead cards. Side normals curve toward the viewer, upper leaves receive more light and nearby crowns share some colour variation. The card vertices stay fixed during flight.
- [Victor Zakharov, threejs-nanites forest](https://github.com/VictorZakharov/threejs-nanites/blob/33a38f68916bf9975ffa3769e3bf8c62aa86f4e5/src/webgl/forest.ts#L169-L201) compensates for alpha loss across mip levels. In our own atlas the seven side views of broadleaf trees needed cutoffs of about 0.36–0.43 at 12 texels per tree to preserve their original cutout area. Moving the coverage ramp around this interval keeps smaller lobes and limits disappearing trunks. The existing limit on edge-on projections prevents tile bleeding.
- [SimonDev, Quick Grass terrain shader](https://github.com/simondevyoutube/Quick_Grass/blob/6b56164272f213e353a4045d1439d071d5a968cd/public/shaders/terrain-lighting-model-fsh.glsl) separates the terrain material from the atmospheric treatment. The previous distant cards acquired haze twice. They now receive one scene-linear air contribution, using ray length in clear weather and the existing dense ground fog in mist and rain.
- [Erich Loftis, THREE.js PathTracing Renderer](https://github.com/erichlof/THREE.js-PathTracing-Renderer/blob/696eeb5bc0d3411225836c653df05e0abd0a2f4f/shaders/Terrain_Rendering_Fragment.glsl#L443-L472) uses slope, elevation and direct exposure to vary the terrain surface. This real-time approximation uses the packed surface gradients, local crown relief and a sunward height sample. Two fixed vertical projections preserve detail on steep slopes. The response softens on flat low ground and toward distant ridges. An understory in the existing 512 × 512 relief texture reduces zero-height gaps from about 20% of texels to 6%.

No new draw call, geometry buffer, texture, external material or solar control is required. One extra canopy texture lookup per terrain fragment supports the second vertical projection. The nearby garden materials have a [separate study](garden.md).

### Browser comparison

I compared the same v18 lens at 864 × 518, 08:00 IST on the present study. The reference is the 1000 × 570 west-facing pond photograph. This is a check of comparable areas of vegetation at different viewing distances. It does not assume identical cameras, exposure or season. Measurements are the 10th, 50th and 90th percentiles of displayed RGB luma, weighted 0.2126, 0.7152 and 0.0722. Coordinates are left, top, width, height in pixels.

| Region | Photo sample | Render sample | Photograph | Earlier material | Revised material |
| --- | --- | --- | ---: | ---: | ---: |
| Near slope | 195, 183, 170, 98 | 267, 197, 126, 67 | 54, 85, 118 | 56, 79, 99 | 56, 90, 115 |
| Upper canopy | 488, 184, 288, 101 | 473, 163, 202, 71 | 59, 88, 118 | 55, 70, 82 | 56, 81, 101 |
| Wooded margin | 301, 280, 184, 58 | 303, 283, 210, 22 | 46, 78, 114 | 84, 104, 116 | 50, 81, 102 |

The earlier margin had conspicuously pale shadows. The new range is closer to the reference. Sunlit tips remain more subdued than in the photograph. An intermediate test produced dark halves on intersecting cards. Orienting both sides of each card to represent the visible crown removed that seam. Another test gave conspicuous holes in the hill texture. The lower canopy pass addresses this. The material studies used Chromium with WebGL 2 and SwiftShader on a fixed snapshot of the scene at `ee13dd0` so parallel architectural and planting changes would not affect the comparison.

## Reproduction

The crest and visibility check uses NumPy and SciPy and reads only the packed terrain. The regional check uses NumPy and Pillow and reads the same locally cached inputs as the [survey check](survey.md). The public classifications carry no grant here for redistributing rasters. Run the existing survey fetch only if those files are absent.

```sh
.venv/bin/python scripts/distance-cliff.py
.venv/bin/python scripts/check-survey.py --fetch
.venv/bin/python scripts/distance-survey.py
```

## Matched renders

The west-facing mountain study shows [previous](../renders/field/relief-before-18.png) and [updated](../renders/field/relief-after-18.png) vegetation. The [previous](../renders/field/relief-before-8.png) and [updated](../renders/field/relief-after-8.png) profile camera tests the dense low horizon. The samples use the same local camera, mesh, exposure and hour. The documented parcel counts do not justify painting particular individual trees onto the foothills.
