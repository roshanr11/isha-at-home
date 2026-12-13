# A January evening at the foot of Velliangiri

The [Adiyogi and Yogeshwar Linga photograph](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/adiyoginew.jpg) has an original camera timestamp of 5 January 2024, 18:27:03 IST. The first view of the comparison looked like afternoon cumulus above a lit statue. The old threshold switched straight to night when the sun fell about five degrees below the horizon. Between the local mountain sunset and that switch the direction changed, yet the clouds remained white. The photograph instead shows indigo above the crown, a mauve transition and a few much brighter warm cloud edges.

The [source record](../data/dating-sources.json) is `sojourn-adiyogi`. The file was processed after capture, so the color measurements below are a visual check on this particular developed image. They establish neither an absolute exposure nor the weather on other dates. No pixels from the photograph are distributed, projected onto the scene or used to generate assets.

Open the January twilight viewpoint with `?v=28&date=2024-01-05&solarDate=2024-01-05&hour=18.45`.

## Local geometry

The recorded instant rounds to 18.45 decimal hours. The [exact date option](../src/solar.ts) uses an IST civil day, east longitude 76.7351°, north latitude 10.9778°, and the 82.5° E standard meridian. It calculates the apparent solar longitude, equation of time, declination and geometric hour angle. The ordinary month control still uses its representative 15th. The date of the lighting observation is independent of the historical layer, so both halves of a timeline comparison share the same direction.

I studied the [Meeus solar position treatment in SunCalc](https://github.com/mourner/suncalc/blob/e74c269603dc232d0b3c9d0b4cabe9d75be35c25/index.js) for apparent longitude, obliquity and time conventions, and compared the [Spencer approximations in pvlib](https://github.com/pvlib/pvlib-python/blob/b0261797e327be23a071d756a703b94e0faccda9/pvlib/solarposition.py) with its independent [NREL Solar Position Algorithm](https://github.com/pvlib/pvlib-python/blob/b0261797e327be23a071d756a703b94e0faccda9/pvlib/spa.py). The runtime uses a short equation-of-time calculation. The regression samples use NREL SPA without atmospheric refraction at 477.1 m, 960 mbar, 24 °C, ΔT 69.2 s, refraction parameter 0.5667°. The small error budget allows for the lower-order series and a geocentric direction in the renderer.

| Check | Result |
| --- | --- |
| Local sun at 18:27, geometric altitude and azimuth clockwise from north | −3.91845°, 247.69083° |
| NREL SPA at the same minute | −3.92362°, 247.69104° |
| Largest 3D angular separation over eight samples, 1995–2026 | 0.01283° or less |
| January selector at 18:27, representative day | −2.72015° |
| Approximate half-light at the plaza under the local western crest | 17:33 IST |
| Nominal flat-horizon sunset, centre −0.833° | 18:13 IST |
| End of civil twilight, centre −6° | 18:36 IST |
| End of nautical twilight, centre −12° | 19:02 IST |

The [two DEM horizon profiles](../data/terrain-horizon.json) supply elevations at one-degree bearing intervals. The direct beam uses linear interpolation by bearing and a smooth interpolation between the plaza and Dhyanalinga profiles near the shadow-map focus. The soft, approximately one-degree transition allows for local crest uncertainty, atmospheric refraction and the finite solar disc. This local estimate is also applied to distant terrain sharing the scene light. It cannot distinguish a summit in sunshine from a shaded valley at the same instant. No change was made to the measured terrain silhouette.

## Atmospheric appearance

* At low sun angles the [sky](../src/daylight.ts) gives the blue upper atmosphere and the long, more strongly scattered near-horizon rays different rates of darkening. The low eastern sky cools as the Earth's shadow rises. The atmosphere retains a brighter sunward sector. These gradients estimate scattering in scene-linear light and are tuned to the renderer's lens response.
* The original 1.34–2.04 km cumulus volume loses its direct light early. A simulated high sheet near 9.5 km can still catch grazing illumination when terrain and lower clouds are in shade. Its projected sample positions account for observer location. The sun's local elevation at the sample changes slightly along the curved Earth. Three filtered noise scales provide sheared, discontinuous wisps. The smallest scales fade near the horizon to reduce aliasing. The layer reuses the existing 64³ field without loading an image or another volume.
* Thin edges retain more red than thicker cloud masses. Illumination depends on viewing direction, solar direction and cloud density. Mist attenuates the color. Overcast removes the high sheet and cools the lower cloud layer. This is deterministic illustrative weather. Neither height nor cloud shape is a measurement of conditions at the time of capture.
* The [hills](../src/canopy-relief.ts) keep their spatially varying extinction while aerial perspective cools with the sky. A gradual handoff to the existing night shader removes the sudden change in haze. The [directional light](../src/sky.ts) hands over at zero intensity to the earlier night proxy during nautical twilight. The proxy is an artistic source opposite the sun, without a lunar ephemeris. Separate schedules for shrine and gallery lamps still apply.

## Image check

For comparison use the free lens solved for the sculpture and pavilion, world eye (585.9127, 2.1678, 645.5506) m, pitch 0.357639778 rad, yaw 0.02361962 rad, vertical field 54.2407°. The camera and exposure stayed fixed over the lighting passes. The reference's EXIF focal length of 34 mm is a constraint in the separate sculpture study. This free lens is a fit and does not establish the recorded camera's true pose.

The [lighting control](../renders/landscape-depth/twilight/before/match.png) loads the old sky, clouds and hill shading from commit `dedfaa5` alongside the same scene and sculpture as the [new render](../renders/landscape-depth/twilight/after/match.png). The control uses the old midmonth sun because that code predates the exact-date option. A second [new render with the original midmonth sun](../renders/landscape-depth/twilight/after/midmonth.png) isolates the difference made by the additional calendar information.

The [measurement script](../scripts/measure-sky.py) reads the hash-checked 3,200 × 2,135 source. It samples the outer fifth on both sides in strips 10% of image height, preserving the composition at each resolution. I used strips one through six to assess the visible sky. The next two cross the modeled ridge, which projects higher than the apparent horizon in the photograph. The statistic is mean absolute difference of the strip means across the three sRGB channels, on a 0–255 scale. This coarse measure checks tone and vertical color change. It cannot test the positions of individual clouds or establish geographic fidelity. This is the same reference used to tune the model.

The first lighting pass left broad rose tones high in the sky. The second reduced upper-level contrast, cooled the lower cloud undersides, sheared the high layer and suppressed fine textures near the horizon. The last pass further reduced warm scattering away from the sun. The open [westward view](../renders/landscape-depth/twilight/after/west.png) checks that the sky changes with bearing and that nearer and farther ridges retain different densities.

| Lighting comparison | Six sky strips | Two strips near the horizon |
| --- | ---: | ---: |
| Previous renderer, representative January | 86.96 | 47.96 |
| Updated renderer, representative January | 10.38 | 33.42 |
| Updated renderer, 5 January 2024 | 5.17 | 37.20 |

[Strip measurements](../renders/landscape-depth/twilight/strips.json) show a much closer upper sky. At the horizon the exact date still leaves a substantial discrepancy. The photo has a brighter background where the rendered north-facing lens sees dark hills well above the shoulders. Camera bearing, haze, the assumed pose and processing of the photograph remain plausible contributors. The unknowns do not justify shifting the DEM or compositing a painted background.

[17:36](../renders/landscape-depth/twilight/after/early.png) leaves the plaza shaded under a still-bright sky. [18:12](../renders/landscape-depth/twilight/after/sunset.png) retains light on the low cumulus. At [18:27](../renders/landscape-depth/twilight/after/match.png) the upper layer carries much of the remaining warm light, while [the same clock in rain](../renders/landscape-depth/twilight/after/monsoon.png) shows a cool, occluded horizon. At [18:37:30](../renders/landscape-depth/twilight/after/later.png) the last civil glow has receded. The ordinary [10:00](../renders/landscape-depth/twilight/after/defaultDay.png) and [20:00](../renders/landscape-depth/twilight/after/defaultNight.png) January controls have identical PNG SHA-256 values before and after the lighting changes. Repeating the dated 18:27 shot after visiting the other hours and rain also produced the same image. Full hashes, camera poses and directional light readbacks are in the [prior](../renders/landscape-depth/twilight/before/review.json) and [current](../renders/landscape-depth/twilight/after/review.json) capture reports. Duplicate PNGs are omitted.

## Cost and reproduction

Full scene captures on the shared machine included highly variable CPU contention and shader compilation. The [separate timing run](../renders/landscape-depth/twilight/sky-timing.json) alternated the two sky shaders at 384 × 216 on Chromium SwiftShader. Each used two warmup frames and nine timed draws, synchronized with a one-pixel readback. This isolates a whole frame of sky, with antialiasing and the film pass disabled. Individual samples varied substantially. The estimates below describe this small shader test only.

| IST | Prior median | New median |
| --- | ---: | ---: |
| 10:00 | 15 ms | 16 ms |
| 18:27 | 16 ms | 19 ms |
| 20:00 | 2 ms | 2 ms |

Use a checkout containing `dedfaa5`, with the existing Node, Playwright and Chromium setup. The optional photo scoring step requires Pillow, NumPy and the verified original in `.cache/dating`. The source register and the astronomy tests work offline. The optional fetch line populates an empty research cache from the pinned public sources.

```sh
node scripts/test-solar.mjs
node scripts/landscape-twilight.mjs defaultDay,defaultNight,match,west --before
node scripts/landscape-twilight.mjs match,west,midmonth,early,sunset,later,defaultNight,defaultDay,monsoon,repeat
node scripts/measure-sky.mjs
python3 scripts/check-dating.py --archive .cache/dating --fetch
python3 scripts/measure-sky.py .cache/landscape-twilight/before/match.png .cache/landscape-twilight/after/midmonth.png .cache/landscape-twilight/after/match.png
```
