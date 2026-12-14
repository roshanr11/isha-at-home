# Accuracy audit · 14 December 2026 IST

## Current visual review

| Area | Strongest result | Largest remaining discrepancies |
|---|---|---|
| [Dhyanalinga](research/registration.md) | Twelve shaft junctions improved from 10.71 to 2.72 px radial RMS on the fitted 1000 × 600 view. Checks include the near arch and reverse view. | [Lighting and joint spacing improved](research/threshold-light.md). The outer return remains narrow, the dome lacks small irregular details and the copper return looks too sharp from above. |
| [Devi](research/devi-detail.md) | Rebuilt stone courses and indirect lighting. Six [before and after angles](renders/devi-detail) and both sides of 30 January 2010 are saved. | Entrance depth, scale and lamp positions remain inferred. A few bright brick-edge pixels persist at night. |
| [Adiyogi](research/adiyogi-detail.md) | South view landmark RMS decreased from 11.36 to 8.69 pixels on the tuning photograph. | Jewellery still projects low. The mountain is too saturated and the tree belt incomplete. |

[Current camera series](renders/registration) supersedes the older captures below. The 32.5 m Suryakund offset relates a point label to a secondary plan centre. The latter remains provisional. No dated planting survey establishes the early tree distribution.

This is a visual reconstruction of selected public spaces. Every render in this project is generated. A close match at a fitted lens cannot establish a surveyed site plan. The [photographic register](data/dhyanalinga-sources.json) links the originals, records the dates by which copies existed and separates their rights from project assets.

## Dhyanalinga

| Camera | Actual web scene | Earlier offline light and material study |
| --- | --- | --- |
| Night approach | [1000 × 600](renders/realism/approach.png) | [Cycles with lens treatment](renders/cycles/detail/calibrated-axial-film.png) and [neutral render](renders/cycles/detail/calibrated-axial-night.png) |
| Stone arch | [1344 × 756](renders/realism/threshold.png) | [Cycles with lens treatment](renders/cycles/detail/calibrated-portal-film.png) and [neutral render](renders/cycles/detail/calibrated-portal-night.png) |
| Wide chamber | [1000 × 600](renders/realism/chamber.png) | [Original geometry, same wide lens](renders/realism/wide-before.png) and [independent camera study](research/oblique-search.md) |
| 1.9 m lateral move | [Same time of day](renders/realism/lateral.png) | The nearest columns shift and more of the right return is visible. No calibrated photograph at this exact displacement was available. |

The [first blockout](renders/01-blockout.png) was replaced after inspecting the [night photograph](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg). The shell is elliptical over a drum. The provisional 76 ft starting span agrees with the dedicated Tamil account. The analytic profile and thickness are estimates. The opening sits under a modeled seven-part hood with a stone return, reliefs, elevated side aisles and a visible lit axis. Both the principal view and the [threshold photograph](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-239.jpeg) guided revisions. Neither is an independent test. The daylight garden image was too indistinct for a third calibrated pose.

| Projected feature | Earlier render or mesh | Later render or mesh | Approximate photo reading |
| --- | ---: | ---: | ---: |
| Top of hood, 1000 × 600, passes 02 and 04 | y 174 | y 213 | y 211 |
| Near posts at floor, same frames | 628 px apart | 636 px apart | 637 px apart |
| Inside width at y 378, 1344 × 756, before and after splaying the walls | 527.4 px | 643.2 px | 635 px |
| Inner arch top at x 672, same views | y 64.8 | y 42.5 | y 43 |
| Opening top at x 474 from the approach, 1000 × 600 | y 278.8 | y 285.8 | y 290 |

The first two rows are hand readings of archived frames. The last three use [triangle projection](scripts/cycles/measure.mjs) compared with manually identified photographic edges. Lens distortion and camera metadata are unknown. The earlier fixed-pose fit had 13.5 px radial RMS over twelve approximate column junctions, with 13.9 px on eight additional diagnostics. These measurements pertain to pass 04, not every later render. See the [camera data](research/dhyanalinga.md) and [aperture study](research/cycles.md). The [new projection check](research/cycles-detail.md#threshold-comparison) moved the crown from y 116 to 133 and the barrier feet from y 439 to 460, against approximate readings of 133 and 461. Post spacing is 153 px. These are fitted image coordinates. They do not establish the height datum or real barrier position. The offline approach retains the earlier post spacing. The browser uses the new spacing at every camera. The new dressed rim brought the outer opening from y 279.1 to 285.8 without disturbing the threshold projection. The roof ends, rear wall recesses, individual relief designs and paving finish differ from the photo.

The [material and lighting review](research/realism.md) records the directional shadows, reflected camera, modeled masonry, six carved panels, copper and fitted light levels. The granite and carving atlases are AI-generated illustrations. The separate AI appearance study is excluded from all camera measurements and from the web experience. No source photograph is embedded in the reconstruction.

The [wide photograph and registration](research/oblique-search.md) supplied a third angle. At the revised entrance camera, the horizontal RMS error on 14 rear vent centres fell from 40.64 px to 5.77 px. Four separate points at the threshold went from 29.57 px to 2.34 px at the original 1920 × 1080 size. These points were withheld from the camera fit, then used to choose the new angular spacing. They cannot validate other dimensions. The vent bases still sit about 37–38 px high in the larger threshold photograph.

## Same lens across time

The [interactive wipe](renders/realism/wipe.png) and [previous comparison](renders/comparison.png) use the same position, direction, field of view and 09:00 IST lighting. Five web captures show the [1995 illustrative clearing](renders/realism/early.png), [stone-working study](renders/realism/working.png), [June 1999 central form](renders/realism/core.png), [November 1999 opening](renders/realism/opening-after.png) and [present composite](renders/realism/daylight.png). Early trees, the boulders and stone isolation convey uncertainty. They cannot locate a gathering, establish the state of the roof or prove absence of other buildings.

The [chronology audit](research/chronology-check.md) documents the late gallery gate, neutral early captions, 2018 archive and present-only planting and paths. The release tests traversed 15 stops twice, checked which layers should exist, compared the camera URL and required an identical canvas hash at the original pose. A previous intermittent difference along wall edges was traced to implicit texture derivatives inside a conditional. Explicit atlas sampling restored identical pixels. The revised shader also computes a continuous footprint before branching between stone materials. The date layers have independent collision and visibility rules. A viewer caught in new construction can retain the position for comparison or move out of it.

## Other areas

- **[Adiyogi](renders/realism/adiyogi.png)** uses 34.1376 m for 112 ft. The [sculpture review](research/adiyogi.md) covers the front, profile and oblique angles. A three-front fit moved the pavilion centre from 33 m to 25 m in front of the sculpture. In the unchanged 554 px off-axis camera, the finial shifted from x 345.6 to x 314.3 against x 310–312. Its vertical miss grew from 5.7 to 7.4 px. The other walk view misses by around 14 px. Side depth, hairstyle, individual assembly stages and the exact 2017 plaza configuration are uncertain.
- **[Linga Bhairavi](renders/realism/devi.png)** has a screened threshold, shaded forehall and triangular plan. Local tests cleared 1,273 approach samples, detected a lighting defect and verified nonnegative vertex colours after correction. An [aerial source](research/devi.md) supports a paler triangular roof, a smaller opening and a shorter grey forehall. The red graphic overlay has no dimensional value. A clear ground-level frontal and oblique pair remains missing. Consecration and exterior geometry have separate confidence.
- **[Campus connections](research/geo.md)** use three pinned map extracts, earlier OSM-derived anchors and interpreted offsets. OSM is a shared source, with no claim to survey precision. The graph has 56 connected nodes and eight paths. About 35 m of former route crossed mapped water. Moving the southern path and crossing leaves all 20,624 centreline samples clear, with a largest height step of 0.06 m. Tests cover 20 cameras across 15 dates, 72 collision transition probes and 1,009 shoreline checks. The [Nandi frontage](research/forecourt.md) now follows the pier spacing in a dated archive of an undated photograph. Actual visitor access and path widths remain unverified. The [pond study](renders/realism/bridge.png) and [Spanda study](renders/context/2026-12-14-spanda-after.png) show illustrative secondary exteriors.
- **[Velliangiri](renders/canopy/foothills-after.png)** uses a Copernicus surface with 55,721 triangles before skirts. Across 360 directions the mean mesh-to-raster angular deviation was 0.015°, maximum 0.284°. A photographic crest fit at Adiyogi gave 3.41 px mean absolute vertical error on 14 points. The separate 1920 × 1080 view gave 15.79 px mean and 69.22 px maximum on 18 points. The district edge cuts off part of the north. The campus is level. The [terrain report](research/terrain.md) explains the differences and the current canopy study. No summit is identified as the Seventh Hill without evidence.

## Browser and performance

Desktop testing used Chromium 156.0.8078.79 in Playwright on Linux, WebGL 2 with ANGLE Vulkan SwiftShader. The clean build and browser checks exercised the production assets, source references, time reversal, history, sharing, bookmarks, festival toggling, quiet mode, sound, comparison, weather, motion controls and daily stops. [Portrait](renders/mobile/01-portrait.jpg), [swipe](renders/mobile/03-wipe.jpg), [landscape](renders/mobile/04-landscape-link.jpg) and [map fallback](renders/mobile/08-fallback.jpg) used emulated touch, portrait 390 × 844 and landscape 740 × 390 at DPR 1 with reduced motion. The fallback test made WebGL unavailable. No physical phone or hardware GPU was tested.

The [benchmark](research/benchmark.json) records timing through a nonblank WebGL readback and six warmed drag samples. At 900 × 540, DPR 1, the final approach took 11.37 s from navigation to a verified frame and transferred 9.58 MB locally. The 432 × 259 movement buffer had a median sample time of 1,005 ms. JS heap used was 17.9 MB initially and 48.0 MB after movement. Heap snapshots depend on garbage collection and exclude GPU memory. Software walking is slow. Smooth hardware performance remains unverified.

### Architectural detail awaiting placement

A [separate study](research/spanda-study.md) reconstructs the two stone posts in a garden photograph labelled Spanda Hall. Refitting the camera reduced ten-point RMS from 14.1 to 8.4 px. The image supplies no verified position or scale. The study is included in the source archive only.
