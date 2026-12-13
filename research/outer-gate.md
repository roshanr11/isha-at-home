# The Sarva Dharma pillar and outer court

14 December 2026 IST · [Model](../src/outer-gate.ts) · [Camera fit](../scripts/fit-pillar.py) · [Rendering and passage checks](../scripts/study-pillar.mjs)

The [2011 photograph of the entrance](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-sarva-dharma-sthamba.jpg) shows a broad monolith with a rounded head standing directly on the paved court. To its right, two partially opened wooden doors sit in a deep moulded stone frame. On the left, steps and a low railing lead the eye toward a roofed passage. These three silhouettes were missing in the previous model. The photograph supplies a recoverable viewpoint from the northeast of the stone, looking southwest.

## Evidence and date

The image credits Swami Chitranga in EXIF and bears a 2011 Isha Foundation copyright notice. The original and digitized timestamps both give 29 June 2011 at 16:52:46. There is no time zone. The camera clock is unverified and the file records a 30 July 2013 edit. Premkumar Masilamani's account is dated 4 September 2013. Two archived copies of the same image have identical bytes. See [prem-pillar and prem-2013](../data/dating-sources.json) for the locations, hash and rights.

The study enables this court and its collisions on 29 June 2011. This is an observation boundary. The construction date remains unknown. The later account supplies a separate date for showing the inner relief gallery. The 2011 angle gives little information about what lay behind the door. Consequently, the distant background through the leaves is underdetermined in the early view.

The [Tamil article தியானலிங்கம்](https://github.com/velkadamban/Tamil-Corpus/blob/06b477783a6a99891e205c66a0c01f2a776c6119/Articles/Wikipedia/TamilWiki.7z) describes a fourteen-foot single stone bearing religious emblems. TamilRing also mentions the monolith on lines 112486–112489 and 299634–299635. These passages may share the same source. See [ta-dhyanalinga and ta-corpus](../data/sources.json) and [the archive notes](history.md). The figure of 14 ft gives 4.2672 m. I apply that height to the rounded stone, treating the small flame-like silhouette above it separately. A second measured height has yet to be established.

The [2019 close view of dark curved metalwork](https://github.com/shoobham84/shoobham84-dotfiles/blob/4458f1f850c8e6db486b47ec5b680ffcf1aacb92/rofi/images/Pic.4-Dhyanalingam-Entrance-640x389.jpg) has a pale square pier, a reddish soffit and a grid of dark rails. Similar curls appear on a shelter post in the left background of the 2011 view. I used the later image as a qualitative reference for the curved shafts, flattened tips and shadows. The file name is its only direct location cue. It supplies no registration to a specific post or independent calibration of the freestanding pillar. The photographer is unknown. The [dh-post19 record](../data/dating-sources.json) gives the iPhone 7 timestamp as 22 January 2019 at 10:17:19.

All local images below are generated. The external photographs have no established redistribution licence. They are absent from the model, texture maps and comparison images. The emblems are hand-modelled reliefs. Small flecks on the monolith use Amal Kumar’s [Rock Surface](https://polyhaven.com/a/rock_surface) under CC0 through the project’s [material conversion](../scripts/scans/compile.mjs). The [mineral survey](scan-survey.md) gives the licence and provenance. It represents similar grain, without establishing the mineral species at the site.

## Compare the same cameras

[Old pillar](../renders/outer-gate/pillar-before.jpg) · [Reconstructed court](../renders/outer-gate/pillar.jpg) · [Old displaced view](../renders/outer-gate/shift-before.jpg) · [New displaced view](../renders/outer-gate/shift.jpg) · [Door study](../renders/outer-gate/doors.jpg) · [Metalwork study](../renders/outer-gate/post.jpg) · [Steps and railing](../renders/outer-gate/steps.jpg)

[28 June 2011](../renders/outer-gate/campus-early.jpg) · [29 June 2011](../renders/outer-gate/campus-2011.jpg) · [4 September 2013](../renders/outer-gate/campus-2013.jpg)

The first two pairs isolate the old component from revision `a735ccc` and its replacement on identical ground under identical light. Empty sky or plain ground through these isolated openings carries no historical meaning. The three dated frames use the actual viewer, its terrain and the same camera. Open grass in the 28 June frame denotes missing earlier evidence. It supplies no proof of vacant land that day. For the fitted view select **Sarva Dharma pillar** at 690 × 524 or an integer multiple. The viewer query for the first recorded state is `?v=24&date=2011-06-29&hour=16.8796&solarDate=2011-06-29`.

1. The old shaft stood on four steps and had an octagonal section with a flat cap. The new rounded slab has a weathered foot, small recessed dots, a two-part circular emblem, an eight-spoke wheel and an upper branching relief with a crescent-like base. The broad face and its narrow return are visible. The rounded outline, relief depths and side forms are approximate. Both unobserved faces remain plain.
2. The first detailed render missed the small tip at the top and gave the bottom disc a double seam. A separate tapered tip and complementary curved surfaces resolve those differences. Vertical streaks now follow the carvings toward the base. Relief shapes, grain, runoff and darkening are original reconstructions. No engraving is transcribed.
3. The doorway study exposed a conflict between the projecting panels and the inner twisted roll. Offset pintles and revised door angles clear the stone. The carved registers are visible in three groups on each leaf. Their internal cells suggest depth only. The reference cannot establish the subject of each carving.
4. A narrower camera looking under the shelter showed open sky on one side of the first pier. Moving to the adjacent pier places roof planes behind both sides, as in the later photograph. Focusing the solar shadow map on that pier resolves curved shadows on the stone. They are softer and shorter than those in the reference. The number, curves and attachment of the small metal pieces remain estimates. The stair and rail return, depth of the covered passage and tree locations have no survey control.
5. In revision `d984045` the bottom step ran almost straight away from the camera. The reference instead shows a diagonal edge from (88, 389) to roughly (0, 435) in the 690 × 524 frame. Back-projecting those points to an assumed first tread 16 cm above the base plane gives local XZ endpoints near (−4.54, 40.59) and (−2.20, 41.36). The revised run lies 18.2° from local X. The second and third nosings align within about three pixels of their observed endpoints. On moving the lens 1.50 m along +Z, the lower corner shifts left to (52.66, 385.38) and the highest nosing just leaves the frame. A third camera faces the treads directly to check the junction with the rail. The photograph cuts off their continuation. The model stops at the visible run and assigns no destination to these steps.

## Camera solution and uncertainty

The original JPEG measures 690 × 524. The Nikon D3X records 16 mm but retained pixel dimensions indicate an edited frame. An uncropped 36 mm sensor width would imply about 307 px of image focal length. A regularized fit allows principal-point movement and small roll. The initial solution gives 378.18 px, principal point (345.01, 292.02) and RMS 6.61 px. A second solution imposes the level, centred viewer camera on that provisional geometry. It gives 403.70 px and RMS 7.52 px. This difference illustrates the importance of unknown crop, lens distortion and perspective adjustments.

| Adopted camera and placement | Value |
| --- | --- |
| Local frame | Origin at dome, +Z toward the approach, bearing 97.24° |
| Eye and aim in metres | (4.039, 1.741, 40.317) toward (0, 2.168, 37.984) |
| Fields at reference aspect | 65.967° vertical, 81.03° horizontal |
| Direction | Azimuth about 217.25°, elevation 5.23° |
| Horizon and two ground-axis vanishing points | Row 299, columns 111 and 1047 |
| Shaft footprint | About 1.28 × 1.30 m centred at (0, 38) on XZ |
| Portal | Approximately 1.88 × 3.13 m clear, 3.08 m wide at the casing, outer plane at z = 34.4 m |

The fitted shaft-to-frame separation is 3.61 m. I placed the shaft 1.40 m farther toward the approach than the old approximate centre at z = 36.6 m. This preserves the observed separation and keeps the two existing approach cameras, at z = 33.312 m, inside the threshold. The entire assembly could translate together without changing the fitted image. The local tie to the dome needs an independent ground measurement. A ±5% revision to the adopted height would shift a proportionally scaled 3.6 m separation by ±0.18 m and leave the image unchanged.

| Check using rounded viewer parameters and nominal architectural points | Result at 690 × 524 |
| --- | ---: |
| Ten shaft and relief controls, RMS | 5.27 px |
| Eight casing and opening controls, RMS | 10.05 px |
| All 18 points, RMS | 7.77 px |
| Four separate step controls used to place the stairs, RMS | 2.30 px |
| Horizontal shift of near base corner and wheel after moving the camera 1.50 m along +Z | +24.92 and +5.59 px |
| Same move, upper right casing and upper left aperture | −85.13 and −58.93 px |

These are fit residuals on manually read points in the construction photograph. The second camera tests depth and occlusion. An independent exterior image of the same stone and doorway remains the best missing check. In particular, the model's left ground-axis vanishing point differs by about 57 px horizontally from the loose line-convergence prior. The rail and paving may deviate from the main axes. The claim of accuracy is limited to the local view.

## Light and surface check

Assuming the camera clock used IST, the isolated view uses a solar altitude of about 25.70° and azimuth 290.64° on the recorded date. The campus comparison fixes the same 29 June 2011 solar position across all three dates. The isolated door study uses 09:00. The metalwork study uses the January 2019 timestamp with the same clock assumption. Weather and exposure remain unknown.

The first surface check showed an overly pale lower carving and dark, flat panels. Increased darkening near ground level, a cleaner upper stone and lighter panel recesses helped. For an optional measurement pass, give `scripts/fit-pillar.py` the local path to an authorized copy of `prem-pillar`. It verifies the SHA-256 in the source register and compares small fixed regions with `renders/outer-gate/pillar.jpg`. The following values are mean 8-bit JPEG luma using weights 0.2126, 0.7152 and 0.0722 on encoded RGB. They compare the final displayed tones. They cannot recover incident light or physical reflectance.

| Region | Photograph | Isolated reconstruction | Difference |
| --- | ---: | ---: | ---: |
| Upper relief | 190.0 | 165.2 | −24.8 |
| Shaft | 143.2 | 154.4 | +11.2 |
| Wheel | 134.3 | 132.9 | −1.4 |
| Lower relief | 105.1 | 105.8 | +0.7 |
| Foot | 76.0 | 64.4 | −11.6 |
| Casing | 73.4 | 77.5 | +4.1 |
| Timber | 78.2 | 65.4 | −12.8 |
| Paving | 105.9 | 120.8 | +14.9 |
| Shelter pier | 219.6 | 193.5 | −26.2 |
| Upper left sky | 107.0 | 203.4 | +96.4 |

The bright band of sunlight at the crown remains weaker in the reconstruction. The left pier is also too dark. The largest disagreement is a bright procedural cloud across the blue patch at upper left. The actual sky, exposure and editing history cannot be disentangled from the single JPEG. The idealized paving joints and symmetrical framing stay more regular than the photographed surfaces.

## Reproduce

Use the project Python environment with NumPy and SciPy. Pillow is only needed for the optional image measurements. The baseline uses Git history. Set `OUT=.cache/pillar-review` on a browser command to direct comparison renders outside the source tree.

```sh
.venv/bin/python scripts/fit-pillar.py
node scripts/study-pillar.mjs --check
node scripts/study-pillar.mjs --baseline
node scripts/study-pillar.mjs
node scripts/study-pillar.mjs --live
```

The projection check runs without a browser. The isolated browser test samples the doorway along the aisle and along a path curving around the stone. It tests a clear ray at 1.69 m eye height. Sixteen additional vertical rays check the ground height and collisions along the paving and treads. The live test checks twelve world collision points on each of the three dates. It uses the timeline in both directions and checks for an identical camera, solar date, clock and rendered frame on return. The pillar, jamb and left boundary block passage from 29 June 2011. The door axis, two inner gallery viewpoints and fitted exterior viewpoint remain accessible. The raised steps and passage are blocked in the walk simulation. The finer assembly switches to a simplified shell at 78 m.
