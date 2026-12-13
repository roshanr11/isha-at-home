# Accuracy audit · 14 December 2026 IST

This is a visual reconstruction of selected public spaces. Every render in this project is generated. A close match at a fitted lens cannot establish a surveyed site plan. The [photographic register](data/dhyanalinga-sources.json) links the originals, records the dates by which copies existed and separates their rights from project assets.

## Dhyanalinga

| Camera | Actual web scene | Independent rendering of the same geometry |
| --- | --- | --- |
| Night approach | [1000 × 600](renders/2026-12-14/axial.png) | [Cycles with lens treatment](renders/cycles/axial-film.png) and [neutral render](renders/cycles/axial-night.png) |
| Stone arch | [1344 × 756](renders/2026-12-14/threshold.png) | [Cycles with lens treatment](renders/cycles/portal-film.png) and [neutral render](renders/cycles/portal-night.png) |
| 1.9 m lateral move | [Same time of day](renders/2026-12-14/lateral.png) | The nearest columns shift and more of the right return is visible. No calibrated photograph at this exact displacement was available. |

The [first blockout](renders/01-blockout.png) was replaced after inspecting the [night photograph](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg). The shell is elliptical over a drum. The provisional 76 ft starting span agrees with the dedicated Tamil account. The analytic profile and thickness are estimates. The opening sits under a modeled seven-part hood with a stone return, reliefs, elevated side aisles and a visible lit axis. Both the principal view and the [threshold photograph](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-239.jpeg) guided revisions. Neither is an independent test. The daylight garden image was too indistinct for a third calibrated pose.

| Projected feature | Earlier render or mesh | Later render or mesh | Approximate photo reading |
| --- | ---: | ---: | ---: |
| Top of hood, 1000 × 600, passes 02 and 04 | y 174 | y 213 | y 211 |
| Near posts at floor, same frames | 628 px apart | 636 px apart | 637 px apart |
| Inside width at y 378, 1344 × 756, before and after splaying the walls | 527.4 px | 643.2 px | 635 px |
| Inner arch top at x 672, same views | y 64.8 | y 42.5 | y 43 |
| Opening top at x 474 from the approach, 1000 × 600 | y 278.8 | y 279.1 | y 290 |

The first two rows are hand readings of archived frames. The last three use [triangle projection](scripts/cycles/measure.mjs) compared with manually identified photographic edges. Lens distortion and camera metadata are unknown. The earlier fixed-pose fit had 13.5 px radial RMS over twelve approximate column junctions, with 13.9 px on eight additional diagnostics. These measurements pertain to pass 04, not every later render. See the [camera data](research/dhyanalinga.md) and [aperture study](research/cycles.md). The current threshold's central crown and barrier feet remain approximately 17 and 22 px high. The arch's outer stones, bright floor reflection and regular dark bays differ from the photo. The carved relief scenes remain illustrative.

## Same lens across time

The [interactive wipe](renders/2026-12-14/compare-ui.png) and [unobstructed comparison](renders/comparison.png) use the same position, direction, field of view and 09:00 IST lighting. Four web captures show the [1995 illustrative clearing](renders/2026-12-14/early.png), [stone-working study](renders/2026-12-14/working.png), [June 1999 central form](renders/2026-12-14/core.png) and [present composite](renders/2026-12-14/present.png). Early trees, the boulders and stone isolation convey uncertainty. They cannot locate a gathering, establish the state of the roof or prove absence of other buildings.

The release tests traversed 15 stops twice, checked which layers should exist, compared the camera URL and required an identical canvas hash at the original pose. A previous intermittent difference along wall edges was traced to implicit texture derivatives inside a conditional. Explicit atlas sampling restored identical pixels. The date layers have independent collision and visibility rules. A viewer caught in new construction can retain the position for comparison or move out of it.

## Other areas

- **[Adiyogi](renders/2026-12-14/adiyogi.png)** uses 34.1376 m for 112 ft. The [sculpture review](research/adiyogi.md) covers the front, profile and oblique angles. The withheld off-axis image still suggests a roughly 35 px shrine offset in a 554 px frame. Side depth, hairstyle, individual assembly stages and the exact 2017 plaza configuration are uncertain.
- **[Linga Bhairavi](renders/2026-12-14/devi.png)** has a screened threshold, shaded forehall and triangular plan. Local tests cleared 1,273 approach samples, detected a lighting defect and verified nonnegative vertex colours after correction. The [exterior](research/devi.md) lacks a verified frontal and oblique photograph. Consecration and exterior geometry have separate confidence.
- **[Campus connections](research/geo.md)** use four reported OSM-derived anchors plus interpreted offsets. The model has a connected graph of 52 nodes and eight paths. A walk simulation sampled 20,610 positions, with a maximum step of 0.07 m along those centerlines. The 19 cameras were checked across 15 dates. There were 68 collision transition probes. Actual visitor access and path widths remain unverified. The [pond study](renders/2026-12-14/ponds.png) and [Spanda study](renders/context/2026-12-14-spanda-after.png) show illustrative secondary exteriors.
- **[Velliangiri](renders/2026-12-14/foothills.png)** uses a Copernicus surface with 55,721 triangles before skirts. Across 360 directions the mean mesh-to-raster angular deviation was 0.015°, maximum 0.284°. A photographic crest fit at Adiyogi gave 3.41 px mean absolute vertical error on 14 points. The separate 1920 × 1080 view gave 15.79 px mean and 69.22 px maximum on 18 points. The district edge cuts off part of the north. The campus is level. The [terrain report](research/terrain.md) explains the differences and the current canopy study. No summit is identified as the Seventh Hill without evidence.

## Browser and performance

Desktop testing used Chromium 156.0.8078.79 in Playwright on Linux, WebGL 2 with ANGLE Vulkan SwiftShader. The clean build and browser checks exercised the production assets, source references, time reversal, history, sharing, bookmarks, festival toggling, quiet mode, sound, comparison, weather, motion controls and daily stops. [Portrait](renders/mobile/01-portrait.jpg), [swipe](renders/mobile/03-wipe.jpg), [landscape](renders/mobile/04-landscape-link.jpg) and [map fallback](renders/mobile/08-fallback.jpg) used emulated touch, portrait 390 × 844 and landscape 740 × 390 at DPR 1 with reduced motion. The fallback test made WebGL unavailable. No physical phone or hardware GPU was tested.

The [benchmark](research/benchmark.json) records timing through a nonblank WebGL readback and six warmed drag samples. At 900 × 540, DPR 1, the final approach took 6.34 s from navigation to a verified frame and transferred 5.53 MB locally. The 432 × 259 movement buffer had a median sample time of 325 ms. JS heap used was 49.0 MB initially and 16.6 MB after movement. Heap snapshots depend on garbage collection and exclude GPU memory. Software walking is slow. Smooth hardware performance remains unverified.
