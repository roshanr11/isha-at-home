# Linga Bhairavi at Coimbatore

## Scope and evidence

The current exterior is an **illustrative** study. The [annotated overhead view](https://github.com/ehky2882/TRAVEL-GUIDED-TOUR/blob/e221e4480bb8f5cc3a2b362ff5bb89096da561e0/images/linga-bhairavi-temple-isha-yoga-center-blessedarch_hero.webp) in `devi-roof` shows a pale surface surrounding a dark triangular feature. The wider `dh-campus-aerial` provides a qualitative check on the cluster southwest of the dome, with the roof partly obscured. The underlying imagery providers, capture dates and redistribution rights are unknown. Neither aerial image was traced, packaged or used as a texture.

The principal architectural lead is `osm-campus`, lines 6069–6070, 6105–6146 and 6360–6414, together with the English and Tamil descriptions in `tour-locales`. These refer to a single AI-assisted secondary tour. They suggest a triangle behind a broad covered hall, a triangular roof light, pale walls under red masonry, dark posts on a carved plinth, timber lattice, front lamps and a central emblem. This geometry has no independent dimensional verification. The mesh and finishes are generated locally by `src/devi.ts`. See [the source notice](isha-tour-MIT.txt) and [geographic notes](geo.md).

| Claim | Evidence and limitations |
| --- | --- |
| Consecration | `ta-biography` places it on **30 January 2010**. The Tamil archive `ta-corpus` retains the month. The weak secondary sources `devi-puzzle` and `tour-locales` mention the year. No contemporary original event report has been obtained. |
| Earlier ritual photograph | `devi-ritual` shows a red-wrapped inclined shaft, basin, stepped pale stone and suspended garlands. The filename suggests 28 January 2010. The setting resembles an interior described by the secondary model. Both location and date are unconfirmed. No geometry or dated transition follows from it. |
| Adornment | The shrine close-up in `devi-sanctum` shows small lights, red cloth with gold edging and red and pale flowers. The credit points to a Coimbatore article. Other thumbnails in the set show different decoration. Interior details cannot establish what was displayed in the forecourt. |
| Thaipusam | `ta-corpus`, line 35506, describes a procession involving trays of sprouted grains. Its year and route are unresolved. No permanent festival installations have been inferred. |
| Earlier landscape | The date switch marks the available consecration record. Prior states omit the unverified construction sequence. Open ground signifies missing evidence. No completion date for the forehall, paths, planting or lamp towers has been established. |

The supplemental source records live in [devi-sources.json](../data/devi-sources.json). SHA-256 checksums there refer to the named files in the linked revisions. The publisher retains the rights to each reference. The release contains only original renderings.

## Model assumptions

The coordinate origin is the intersection of the entrance axis and the triangular enclosure's front wall. The axis toward the approach, local +Z, is provisionally 55.2° clockwise from north. The site position is inferred from relative offsets to the dome. The following lengths are model inputs in metres, with unquantified uncertainty.

| Feature | Local geometry |
| --- | --- |
| Enclosure | 23 m wide, 24 m deep toward −Z, about 7.4 m high. A dark opaque triangle within the pale roof suggests the skylight described in the secondary tour. The grille pattern remains conjectural. |
| Forehall | About 15 m square inside a projecting 19.56 m wide, 15.4 m deep canopy. Three transverse rows of posts, rectangular lattice at the rear sides, raised floor 0.60 m above the site plane. |
| Arrival | Three 0.18 m rises from 0.06 m paving. Proposed lamp stands at x = ±3.6 m and z = 19.6 m. The forecourt edge, slab sizes, planting, relief, lamp and flower patterns are illustrative. |
| Interior boundary | Closed threshold represented by an illustrative fabric screen. Colours refer to the secondary description. The screen prevents views into the unknown interior. The shrine and deity are excluded. |

## Render review on 14 December 2026 IST

The [render sequence](../renders/devi/2026-12-14) compares model revisions. These are synthetic studies, separate from historical photographs.

1. [Before](../renders/devi/2026-12-14/before.jpg) places the first triangular mass at the joined-wall origin. The red front elevation filled too little of the view and had no covered approach. The secondary plan prompted a wider triangle and deep forehall.
2. [Form](../renders/devi/2026-12-14/form.jpg) adds the canopy, stairs, pale lower walls and tall lamps. The trial produced heavy dark posts, thick lamp bases and a very dark threshold.
3. [Front](../renders/devi/2026-12-14/front.jpg) refines the bases, silhouettes, fabric, carved panels, shadow contacts and foliage. The three studies share eye (3, 1.65, 30), aim (0, 2.6, 14), vertical field of view 53°, 1280 × 800. The [side](../renders/devi/2026-12-14/side.jpg), [plan](../renders/devi/2026-12-14/plan.jpg) and [dusk](../renders/devi/2026-12-14/dusk.jpg) views check occlusion, geometry and lamp pools.
4. The integrated scene at 1024 × 640 shows the [morning](../renders/devi/2026-12-14/campus-am.jpg) and [night](../renders/devi/2026-12-14/campus-pm.jpg) forecourt. [Prior](../renders/devi/2026-12-14/campus-prior.jpg) uses the same pose and morning light at the 29 January 2010 timeline position. The meadow is an explicit evidence gap. Morning and prior keep the exposed left ridge aligned. The model cannot establish the actual scene that day.

Run `node scripts/test-devi.mjs` after installing project dependencies. The isolated review writes current captures to `.cache/devi/`. The first two revision images are retained records. Chromium using ANGLE SwiftShader returned no console errors. The camera repeated a byte-identical front JPG after side, overhead, distant and low-light views. The submitted triangle count, including shadow and ground passes, fell from 128,950 to 608 in the distant test. The script checked 1,273 samples from the proposed Nandi path to the screened entrance against local Devi colliders. The maximum step was 0.18 m. A separate integrated check found no collision on 300 samples from the forecourt camera to the screen. These checks validate walkability in the model only.

### Follow-up integrated review

At 1200 × 720 on 14 December IST, the [morning forecourt](../renders/devi/2026-12-14/review-court.jpg) showed the rear floor falling to black. A linear darkening factor became negative in the deepest rows, feeding invalid input to the lamp shader. The [revised view](../renders/devi/2026-12-14/refined-court.jpg) uses a bounded falloff with distance from the open sides. The [new portico test](../renders/devi/2026-12-14/refined-portico.jpg) shows the paving joints continuing up to the screen. The isolated test now asserts finite, nonnegative vertex colours throughout the model.

The [initial overhead view](../renders/devi/2026-12-14/review-air.jpg) and [revised overhead view](../renders/devi/2026-12-14/refined-air.jpg) show illustrative low planting along the edges. Clusters of instanced foliage replace the individual small palm-like shrubs. The gap for the Nandi path remains clear. In the integrated morning view, submissions including shadows fell from 581,823 to 563,893 triangles, with draw calls rising from 82 to 84. The isolated front test now submits 111,020 triangles across 24 calls. The distant test remains at 608 triangles. The route and repeat-image checks still passed.

Use `/?date=2026-12-14&v=4&hour=9` for the [initial](../renders/devi/2026-12-14/review-ui.jpg) and [revised](../renders/devi/2026-12-14/refined-ui.jpg) screen composition, and `/?date=2026-12-14&v=5&hour=15` for the overhead pose. The court and air captures hide the interface. This comparison checks rendering behaviour only. No new evidence for exterior geometry or planting was recovered.

### Surface and silhouette review

The next comparison holds the camera at 1280 × 800. The first three pairs use the integrated campus with the controls hidden. The other two isolate the building under the test lights.

| Camera | Earlier render | Revised render | Visible checks |
| --- | --- | --- | --- |
| Forecourt at 09:00, view 4 | [Earlier](../renders/devi/2026-12-14/baseline-front.jpg) | [Revised](../renders/devi/2026-12-14/materials-front.jpg) | Edge wear along the paving joints, continuous curved emblem, bevelled plinths, lamp contact shadows and finer canopy leaves. |
| Forecourt at 19:00, view 4 | [Earlier](../renders/devi/2026-12-14/baseline-night.jpg) | [Revised](../renders/devi/2026-12-14/materials-night.jpg) | Reflection of light at the lamp rims and falloff over the paving. |
| Roof at 15:00, view 5 | [Earlier](../renders/devi/2026-12-14/baseline-aerial.jpg) | [Revised](../renders/devi/2026-12-14/materials-aerial.jpg) | Clipped bars and continuous sloping edges along the triangular grille. |
| Portico | [Earlier](../renders/devi/2026-12-14/baseline-portico.jpg) | [Revised](../renders/devi/2026-12-14/materials-portico.jpg) | Chamfered stone, tapered timber posts, folded fabric and borders which follow the cloth. |
| Oblique from the left | [Earlier](../renders/devi/2026-12-14/baseline-side.jpg) | [Revised](../renders/devi/2026-12-14/materials-side.jpg) | Stair nosings, low planting, post bases and shadow contacts. |

The [intermediate portico render](../renders/devi/2026-12-14/refinement-portico.jpg) showed diagonal streaks on the plaster. Projecting the grain along the dominant plane and reducing its contrast kept the wall pale. The [intermediate plan](../renders/devi/2026-12-14/refinement-plan.jpg) showed obvious repetition on the roof and a stepped grille edge. A second, rotated texture scale and a [triangular mesh with clipped members](../renders/devi/2026-12-14/materials-plan.jpg) resolved the largest artifacts.

The updated `node scripts/test-devi.mjs` run passed all 1,273 route samples, the vertex-colour check and the repeated-image comparison. The isolated front render with the revised shared trees submitted 98,442 triangles in 21 calls including shadows. The far view submitted 608 in three calls. Tree geometry and neighbouring buildings also changed during the integrated review. The reflections use an analytic approximation of sky, trees and paving. The lighting and surface detail have no new photographic calibration. The dimensions, historical visibility rules and camera coordinates remain unchanged.

### A second aerial source, 14 December 2026 IST

The production forecourt was inspected at 900 × 540, view 4, 09:00 IST before editing. The largest unresolved differences are the relationship between the two roofs, the silhouette of the shaded entrance and the arrangement of the lamps and planting. Only the first received new visual evidence.

Public commit searches for “Linga Bhairavi”, “Linga Bhairavi Temple”, “லிங்க பைரவி”, “Dhyanalinga” and “Isha Yoga Center” recovered a [travel record](https://github.com/ehky2882/TRAVEL-GUIDED-TOUR/commit/4217465b97bcfab91baa3bab905ce056cf3385b4) containing a Coimbatore entry and a [1200 × 900 cover](https://github.com/ehky2882/TRAVEL-GUIDED-TOUR/blob/e221e4480bb8f5cc3a2b362ff5bb89096da561e0/images/linga-bhairavi-temple-isha-yoga-center-blessedarch_hero.webp). The listing credits @blessedarch. The cover was present by 13 September 2026. Its hash agrees across that revision and the 13 December mirror. This establishes the copy's presence only. The source record `devi-roof` identifies the file, hash, listing and [linked reel](https://www.instagram.com/reel/DUnwcFEj22H/). The reel itself was inaccessible. No timestamp from it is available.

The cover shows a light roof around a relatively small dark triangle, an adjoining grey rectangle, vegetation and a neighbouring run of barrel vaults. The same group is legible at lower resolution in the wider campus overview. That overview informed initial placement and may share the same imagery provider. It cannot serve as an independent camera test. The thick red triangles on the new cover are graphics. They extend outside visible roof edges and carry no dimensional weight. Trees hide the front edge on one side. The reddish cover beside the pale roof lacks a clear identity, so no additional structure was inferred. Neither travel pin was adopted as a survey control.

| Model property | [Before](../renders/devi/2026-12-14/roof-before.jpg) | [After](../renders/devi/2026-12-14/roof-after.jpg) |
| --- | --- | --- |
| Roof contrast | Both roofs brown | Pale enclosure and grey forehall |
| Dark central feature | 11.6 m wide, 11.93 m deep with a bright grille, disappeared in distant views | 10 m wide, 9.6 m deep with muted bars, dark centre retained during flight |
| Forehall cover | 16.56 m deep | 15.4 m deep, closer to the secondary account's nominal 15 m hall, retaining the original posts and paved apron |

These values are choices for the model. The change addresses the visible contrast and relative proportions without assigning metre measurements to the reference. The silhouette and orientation of the outer triangle remain unchanged. Both synthetic frames use the lighting and isolated ground in `scripts/test-devi.mjs`, 1000 × 750, an orthographic camera with left −40, right 40, top 30, bottom −30, near 0.1, far 500, eye (0, 65, −4), aim (0, 0, −4) and up (0, 0, −1). The pointed end faces the top of the frame. No scale, projection or error in pixels is claimed for the aerial source.

The [planting-off test](../renders/devi/2026-12-14/canopy-2010.jpg) and [planting-on test](../renders/devi/2026-12-14/canopy-present.jpg) use the isolated front camera at 960 × 600, vertical field of view 53°. They simulate the January 2010 chapter and present composite by switching the `devi-planting` group and matching `includePlanting` argument. In the former, the palm at local (−11.6, 14.3) no longer blocks movement. The closed entrance at (0, 0) remains blocked in both. All 1,273 route samples passed with maximum step 0.18 m. The exposed ground represents uncertainty about historical planting. The 2010 view cannot date the canopy, floor or decoration.

## Unresolved references

The official `isha-devi` page returned HTTP 403 from the cloud proxy. Searches on GitHub included “Linga Bhairavi”, “lingabhairavi”, “லிங்க பைரவி”, “लिंग भैरवी”, “Coimbatore” and “2010”. Reviewed the public shrine wallpaper credits and images, the Siddhiamup gallery, the Tamil records, a design-study PDF from shubhamdesigns/LingaBhairavi and vishwaraja/lingabhairavi devotional cards. The latter two provided no reliable exterior controls. Do not transfer material from Salem or Nepal.

The latest retry, including a second official-page request, again returned HTTP 403 from the proxy. Travel + Leisure Asia, lingabhairavi.org, Google search, Wikimedia Commons, Flickr, the Internet Archive search endpoint, Instagram and the linked YouTube thumbnail were also unreachable. Further inspection of [lokidotdev's section 5 images](https://github.com/lokidotdev/linga-bhairavi/tree/8315d3d0780ff67939bc006aa70edf32575c09c7/public/images/section5) found a carved stone surround in `place2.png` without a verified site caption. The [Sangha close-up](https://github.com/neelmani07/isha-sangha-frontend/blob/9cc7fcf8873684dfcb521746341effcec2a7bdf8/public/images/ashram/devi-linga-bhairavi.webp) and [three devotional portraits](https://github.com/ganeshramks/ganeshramks.github.io/tree/a17a5b4d83e4eb8ab6eb30ce029c0f57445563f5/projects/smk) cannot locate the approach. None of these images entered the reconstruction.

The highest-value next evidence is a dated full-width Coimbatore forecourt photograph, a left or right oblique showing how the roof meets the triangle and one withheld lateral angle. Check the wall colours, lamp count, roof-to-step depth ratio and canopy height first. Then locate a plan or reliable length reference and calibrate the camera against corresponding post bases and roof corners. No defensible photographic camera fit or residual is available yet.
