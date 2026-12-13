# Three views into the stone tanks

[Chandrakund](../renders/tanks/chandra-after.jpg) · [Suryakund from above](../renders/tanks/surya-after.jpg) · [Suryakund across the steps](../renders/tanks/wide-after.jpg)

These are detail studies of the public photographs. Each view uses actual geometry within the campus model. The three photographs informed both the camera and the materials. A fourth, independent view is still needed. Neither tank has a survey tying its interior to the mapped exterior.

## What can be dated

| Register and external source | Observation | Limit |
| --- | --- | --- |
| [prem-chandra](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-chandrakund.jpg) | Camera clock 6 September 2009. One submerged form and extended base, shallow shelf, reddish waterline, large rough blocks with warm joints and a darker left return. | Nikon D3X, 14 mm, 13 seconds just before 6 a.m. Swami Chitranga credited in EXIF. File edited in 2017. A later caption supplies the current name. |
| [prem-surya](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-suryakund.jpg) | Camera clock 2 April 2013. Broad bank of stairs, a red-wrapped square column, a few slim posts, large vertically dressed blocks, falling sheet, turquoise submerged treads and amber pool. | Canon EOS 350D, 18 mm at 12:37 p.m. The published dimensions differ from the EXIF dimensions. File edited in 2015. |
| [sojourn-surya](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/teerthakunda.jpg) | Red cloth and stepped base seen from the side, falling water crossing four large courses, narrow clerestory, pale supports, tiled soffit, raised curved roof and sun emblem. | No capture date. The matching column and waterfall support identification. The roof date remains unknown. |
| [prem-2013](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/english/blog/_posts/2013/2013-09-04-my-experience-with-dhyanalinga.md) | The visitor reports two tanks, three lingas in Surya Kund, artificial falls, five feet of water and construction thirty feet below grade. | Post dated 4 September 2013. First verified copy September 2024. The author credits the photographs to the internet. The depths are visitor estimates. |

See the [register](../data/dating-sources.json) for hashes, credits, clock uncertainty and archived copies. Image rights remain with their owners. The project stores the links, measurements and original renders. No reference pixels, recognizable visitors or changing areas appear in these assets. The dates in the [version file](../data/versions.json) are camera evidence with unresolved clocks. Construction dates and the precise historical use of each space remain open.

## Fitting the cameras

[The fit](../scripts/fit-tanks.py) minimizes weighted reprojection residuals of manually read anchors with a small pose prior. The provisional coordinate system starts at the waterline, with the long wall along local X, vertical Y and the stairs ascending toward positive Z. Scale, heading, wall thickness, image crop and viewpoint are coupled. The published files lack a recoverable lens and crop calibration. The solver varies vertical field of view and holds roll at zero. In particular the Surya yaw reached its search boundary.

| Image | Eyes above water and vertical field | Residuals in pixels | Visible checks on the revised frame |
| --- | --- | --- | --- |
| Chandra 1000 × 600 | 1.50 m, 47.64° | Median 15.5, maximum 83.7 across 11 original controls | Water corner near (311,255) against (300,258). Shelf reaches the right edge at about y529 against y530. Near pier stops higher in the frame. |
| Surya 1051 × 699 | 11.51 m, 44.13° | Median 12.9, maximum 43.3 across 11 controls | Far water corner near (864,139) against (867,148). First exposed step meets the far wall around (517,119) against (510,115). The near drape spreads farther down the plinth. |
| Wide 735 × 441 | 6.55 m, 55.15° | Median 18.4, maximum 64.4 across 12 controls | Ceiling sun near (278,36) against (279,35). Falls centered near x355 against x359. Foot of the falls around y271 against y286. The foreground stair occupies more of the lower right. |

These are in-sample radial errors from the first geometric hypotheses with the selected camera. They do not measure geographic accuracy. A low wide-angle fit at 5.53 m grazed the bank. Raising the camera and steepening the pitch to −0.145 radians brought the overhead detail into the frame and cleared the treads. After locking the cameras I adjusted the lower courses, near return, amber shelf, column and beam position. Each JPEG uses its corresponding image size.

## Model and remaining discrepancies

* [Chandrakund](../src/tanks.ts) has an estimated 17.1 × 12.71 m cutout within the earlier plan. A 1.49 m pool under 7.56 m of drop places the floor approximately 9.05 m below grade. The visible near landing and exposed treads end before the upper route. The rest of this room is an inferred enclosure. The straight waterline, number of blocks and shadowed end of the shelf still differ from the photograph.
* Suryakund uses the existing 74 m shell estimate. The 31.6 × 22.54 m cutout includes the stairs. The [location register](../data/landmarks.json) gives a secondary estimate of 6.7 m for depth. The model interprets this as the drop to water. Another 1.52 m reaches the floor, about 0.9 m shallower than a literal thirty-foot drop. The datum of both published heights remains unclear. Thirty-eight upper steps and eight submerged treads close the working section. Counts, the interior heading, the three base positions and the detailed sun rays remain estimates. The roof lining and the exterior barrel share an axis. The high slit, rear walls and inactive stair boundaries simplify features outside the photographs.
* The [opening masks](../src/tank-openings.ts) cut the campus surface, the terrain below and their shadow casters only while the corresponding model is visible. [Collision checks](../src/campus.ts) block the study volumes separately from their first dated appearances. The interior level of detail is active within 42 m. The camera studies give no evidence for a continuous walking route through these structures.
* The [water shader](../src/tank-water.ts) intersects approximate reflected rays with four wall planes, uses the 0.02037 normal reflectance described in the [pond study](pond.md), and shares its ripple field. The actual treads and submerged forms show through the surface. There is no second reflection render. Transparent layering approximates absorption. The reflected mortar pattern simplifies the individual modeled joints. Thin folds, spray and ringing water near the waterfall are stationary.
* The sunlit opening, overhead shadow and warm highlights approximate the distribution in the high photograph. Their strength follows daylight, altitude and weather. The light pattern is in local metres. It cannot predict the path of a real shaft of sun across the year. The two Surya views use the same geometry. Earlier morning light makes the wide view cooler. Chandra uses 10 a.m. IST to make the courses legible. A 13-second exposure around dawn, unknown interior lights and edited JPEGs preclude an exposure match.

## Iterations and repeatability

The first two passes used the later campus with April daylight. The last two use the dated renderer. The earlier images record production work in progress, including an interim local floor cutout. Every frame records a modelling iteration.

| View | First mesh | Interior light | Dated pass | Revised |
| --- | --- | --- | --- | --- |
| Chandra | [Initial](../renders/tanks/chandra-initial.jpg) | [Light](../renders/tanks/chandra-light.jpg) | [Shelf](../renders/tanks/chandra-cut.jpg) | [Darker return, revised joints](../renders/tanks/chandra-after.jpg) |
| Surya | [Initial](../renders/tanks/surya-initial.jpg) | [Light](../renders/tanks/surya-light.jpg) | [Sun patch](../renders/tanks/surya-cut.jpg) | [Lower stair, restricted red highlight](../renders/tanks/surya-after.jpg) |
| Wide | [Initial](../renders/tanks/wide-initial.jpg) | [Light](../renders/tanks/wide-light.jpg) | [Cloth and posts](../renders/tanks/wide-cut.jpg) | [Vault and darker sheet](../renders/tanks/wide-after.jpg) |

The [intermediate highlight](../renders/tanks/surya-glare.jpg) washed over the entire red cloth. Restricting it to one face preserved the dark side visible from the high viewpoint. A few mean encoded RGB patches helped identify large errors in exposure or tint. Each 36 × 24 pixel patch is centered on the stated coordinates. All photographs were used for tuning.

| Position | Photograph | Interior light pass | Revised |
| --- | --- | --- | --- |
| Chandra left wall (162,172) | 69,47,21 | 141,108,75 | 74,47,19 |
| Chandra shelf (188,434) | 100,88,37 | 111,109,67 | 99,86,36 |
| Surya submerged tread (327,560) | 221,233,217 | 138,191,186 | 218,224,215 |
| Surya pool (548,389) | 227,201,128 | 236,216,169 | 228,196,124 |
| Wide upper wall (627,145) | 190,166,162 | 145,121,99 | 176,158,147 |

Run the fit from the repository root. Serve Vite and use the [capture script](../scripts/study-tanks.mjs) from a second terminal. Set `TANK_APP` for another loopback port. A final comma-separated subset such as `surya,wide` is optional.

```sh
.venv/bin/python scripts/fit-tanks.py
npm run dev -- --host 127.0.0.1 --port 5341
# In another terminal
node scripts/study-tanks.mjs review
```

The capture script renders the full integrated scene in Chromium, checks visibility and WebGL errors and prints the world coordinates, calendar, hour and lighting month. All three revised frames passed. The September 2009 and April 2013 frames use the camera dates above. The wide frame uses the current model snapshot and April lighting.
