# Adiyogi from the south promenade

[Reference and rights](../data/early-sources.json) · [Earlier material study](steel.md) · [Geometry](../src/adiyogi.ts) · [Shading](../src/steel.ts)

The undated [`adi-yellow-path` photograph](https://github.com/charwin19/compass/blob/fbbf380fe94495b47704183fb945b2902733cfb9/frontend/images/destinations/coimbatore.jpg) provides a long-lens check from a position about 401 m south of the bust. The larger 1280 × 1707 file and the smaller copy show one exposure. The yellow beds, barriers and signs describe the photographed arrangement. They carry no evidence of an installation date or permanence. This sculpture pass leaves the approach, stepped plaza, pavilion and all historical visibility dates unchanged.

## Observations and decisions

1. **The forehead mark fractured on approach.** At the full photo projection it appeared triangular with dark flecks. A diagnostic render with three times as many samples on each axis exposed the irregular overlap. At 400 m, with a near plane at 0.092 m and a conventional 24-bit perspective depth buffer, a depth interval spans about 0.10 m along the view axis. The old mark projected only 0.043–0.077 m beyond the forehead. The coarse mesh now retains the drop's full grid, widens the rounded lower lobe and adds clearance. The 0.201 m stand-off in the distant tier is a rendering allowance. Visible relief on the monument has no survey measurement. The close tier uses 0.048 m plus the shallow crown of the drop.
2. **The crescent and cobra sat low.** The crown already aligned to within a few pixels and both shoulder edges were close to the silhouette. The right ornament and hood carried larger vertical errors. Raising the entire face and moving it back helped the long lens but increased January's seven-landmark RMS to 17.27 px from 10.68 px. That version was discarded. Revised tips lie higher and farther back. The rearward transition into the hood follows its rising neck. The mouth has shallower corners, a less prominent lower lip and less recess below it. The outer jaw turns up farther into the cheeks. Eye seams are a little thicker and the side carving remains partly inferred.
3. **Clear-sky reflections hid subtle changes in the planes.** The shell reads as dark coated steel. A modest increase in body roughness, a lighter diffuse tint and a broader bounce from below reduce small isolated glints. The crescent and forehead mark use lighter material colors. Their shading follows the ordinary daylight and twilight passes. The close tier remains at 182,088 body triangles. The far tier rises to 29,492 from 27,344 through a better crown cross-section and forehead grid. The crescent has its own retained metal grid. The existing transition distance and HDR guard are preserved.

The new source has a nearly white sky. Its exact sun direction, cloud, processing and color balance are unknown. Comparisons use the program's ordinary daylight, so tone and sky differ. The projected earring and cobra centers still sit roughly 12–16 px low in the new frame. Archival controls for ear centers, tips and hood are manual estimates with partial occlusion in some views. The silhouette and day-to-dusk comparisons give more information than any single fitted point.

## Inspection at the registered eye

| Sampling | Before 11a554d | Revised |
| --- | --- | --- |
| Native | [Whole bust](../renders/steel/approach/before-promenade.png) | [Whole bust](../renders/steel/approach/after-promenade.png) |
| 3× on each axis | [Forehead and eyes](../renders/steel/approach/before-promenadeHigh.png) | [Forehead and eyes](../renders/steel/approach/after-promenadeHigh.png) |

In the two larger crops, 21 of 1,147 pixels inside the forehead drop had a mean RGB value below 145 out of 255 before the change. None did afterwards. The diagnostic uses sRGB values in the displayed PNGs and integer coordinates from the top left. Its interior mask is `278 ≤ y ≤ 334` and `abs(x − 410) < 0.245 × (y − 262) − 0.7`. This checks for dark flecks in these two renders. Material color changed too, so the counts cannot isolate the effect of depth clearance.

## Fixed camera measurements

The table measures root mean squared error per horizontal or vertical coordinate in each original image. It uses the forehead center, two ring centers, both crescent tips, nose tip and highest hood vertex. The eight cameras are held fixed. The new photograph was independent of the earlier geometry. It is part of the revised fit. These measurements describe alignment on calibration data, with no claim of independent geographic validation.

| Frame | Before 11a554d | Revised |
| --- | ---: | ---: |
| South promenade, 1280 × 1707 | 11.36 | 8.69 |
| West, 2048 × 1536 | 13.53 | 11.64 |
| East, 900 × 600 | 4.88 | 4.86 |
| January 2024, 3200 × 2135 | 10.68 | 10.66 |
| Kovai front | 3.34 | 3.01 |
| Ridge holdout from the earlier study | 5.73 | 3.95 |
| Kovai walk | 2.35 | 1.71 |
| Kovai square | 5.48 | 5.24 |

Changes of hundredths of a pixel are below the resolution of the hand readings. The check uses landmarks from the full mesh even when the displayed frame uses the far tier. For the hood, using the highest vertex of its surface protects against selecting a lower part of the neck when depth changes.

## Rendering references

- [Godot's clustered shading pass](https://github.com/godotengine/godot/blob/65e8d16951d6963cb3984c090e45f40d1ba5f704/servers/rendering/renderer_rd/shaders/forward_clustered/scene_forward_clustered.glsl#L1662-L1673) uses the screen derivatives of the normal to limit very narrow highlights. Here the added variance is capped at 0.054 before taking the square root. The cap and surface tint are visual estimates.
- [Mitsuba's rough plastic BSDF](https://github.com/mitsuba-renderer/mitsuba3/blob/24bd20b006dcc8779eabada2af1aa0cf92d452a8/src/bsdfs/roughplastic.cpp#L347-L384) separates the dielectric layer from the diffuse substrate and accounts for transmission. This study separates the dark shell from the metal fittings and uses Three.js's approximate real-time material response. It does not reproduce the full transport calculation.
- [PBRT's Trowbridge–Reitz distribution](https://github.com/mmp/pbrt-v4/blob/4ca8c5e3a77d35ed81e22a78da2c26c01abfd5a5/src/pbrt/util/scattering.h#L108-L156) illustrates microfacet masking and shadowing. Existing GGX terms handle microscopic masking. The directional exposure estimate addresses larger obstructions at the brow and under the chin separately.

## Reproduce

Run inside the project with Chromium, Git, Node and NumPy available.

```sh
OUT=.cache/bust-comparison node scripts/study-steel.mjs --approach-before promenade promenadeHigh front quarter january
OUT=.cache/bust-comparison node scripts/study-steel.mjs promenade promenadeHigh front quarter january
node scripts/test-adiyogi.mjs .cache/bust-study --registration
python3 scripts/measure-bust.py .cache/bust-study/control-points.json
```

The capture harness isolates the full sculpture and foreground against a plain ground plane. Both versions use the current renderer, light and tonemapping. The promenade crop uses the 1280 × 1707 off-axis projection at (205, 692), 820 × 660 pixels. The closer inspection renders a 3840 × 5121 projection at (1420, 2400), 840 × 670 pixels. Both use the same eye and field as the South promenade camera. The twilight pose uses 18:27 IST on 5 January 2024. These are original renders. No photographic texture or projection enters the scene.
