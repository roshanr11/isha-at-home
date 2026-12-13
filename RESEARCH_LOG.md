# Research record

The latest pass compared [other heritage projects](research/prior-art.md), [photogrammetry practice](research/heritage-methods.md), [material scans](research/scan-survey.md) and [interactive renderers](research/startup.md). [Dated evidence and Tamil sources](research/early-audit.md) and [landscape measurements](research/landscape-distance.md) supplement the earlier record. See [the promenade](research/promenade.md) for how photographic observations change the camera and geometry.

One lead remains outside the date model. TamilRing58M line 32587, character offsets 16855–17475, describes a completed statue and an unveiling “tomorrow”. The inferred day is 23 February 2017. Verify publication and provenance before changing the 24 February visibility boundary.

Review date 14 December 2026 IST. All source IDs below resolve through [data/source-index.json](data/source-index.json). The register contains 142 records including the brief and unverified leads. The separate topic registers preserve stable IDs, attributions, locators, claims, date precision, conflicts, permissions and hashes where available. Run `npm run manifest` after editing a register. The app reads the same records at build time.

## What was accessible

The cloud proxy returned HTTP 403 for the [inspiration post](https://x.com/vishalsingh2972/status/2132147702427504948), so its media and any linked demo were unseen. The interaction design follows the written brief. Direct attempts at the official Isha architecture and historical pages, the Auroville Earth Institute, general search, Tamil Wikipedia, Wikimedia, the live OSM API and primary elevation hosts were blocked. A final elevated retry of the dome page, OSM extract and X post still failed at the proxy. The draft research allowlist is separate from current network access.

Permitted public GitHub searches and direct file retrieval yielded the following.

| Evidence | Result and reproducible record |
| --- | --- |
| English, Tamil and Hindi | [Historical research](research/history.md) lists search expressions, source paths, archive offsets, indexed channel descriptions, dated speeches and press headlines. Local replay matched the Tamil passages, transcript, four headline rows and YouTube metadata. No video footage or timestamps were verified. |
| Dhyanalinga photographs | [Night approach and stone threshold](research/dhyanalinga.md) identify distinct images by visual content and context. Both guided tuning. The remaining garden lead has too little detail for a calibrated independent test. No dated early view was found. |
| Campus geography | [Survey of candidate anchors](research/geo.md) documents an OSM-derived four-point set, a secondary interpreted plan and a low-resolution aerial check. Two sources have shared map ancestry. Relative agreement does not measure absolute error. No georeferenced satellite scene was licensed for use. |
| Velliangiri | [DEM provenance and angular fit](research/terrain.md) records the pinned district raster, grid, coverage gaps, datum assumption, mesh simplification and a photographic holdout. SRTM and a full unclipped GLO-30 tile remain unverified. |
| Linga Bhairavi | [Coimbatore attribution review](research/devi.md) distinguishes the 2010 account, ritual records, interior photographs and a low-confidence exterior interpretation. Images from other abodes cannot calibrate the Coimbatore forecourt. |
| Adiyogi | [Sculpture study](research/adiyogi.md) uses the unveiling speech, frontal and oblique photographic observations and a withheld off-axis check. The public unveiling dates a complete face. It cannot locate individual fabrication stages. |
| Daily rhythm | [September 2026 schedule](research/daily.md) connects ten observations to source lines and compares a second timetable. The two accounts differ on Kalabhairava's morning time. |
| Render validation | [Cycles audit](research/cycles.md) documents projection, lighting, material treatment, ray tracing, denoising and remaining differences. All scene pixels are generated. |

## Decisions that affect the timeline

The Tamil biography places land search in 1993 and registration in 1994. Some founding dates conflict. The 1994 thatch account constrains a material, with no defensible position or roof dimensions. The first gathering in 1995 remains provisional. No stage, building or attendees were invented for that year. Stone working uses an approximate position and representative period only.

The dedicated Tamil article gives 24 June 1999 and the biography gives 23 June. The timeline chooses the dedicated account and discloses the other. A separate 23 November opening triggers a later photographed exterior as a visual proxy. The dome, arcade and reliefs have no independently dated completion record here. The 2010 and 2017 changes use consecration and unveiling, with exteriors interpreted from later sources. Two halls enter by the March 2018 archive date. The corpus does not date their construction.

Closure reports, scheduled festivals, the March 2026 Kalabhairava event and a November 2026 upload can be visited as chapters. An announcement cannot fix a structure, attendance or a performance. The only explicit event object is the interpretive 2017 garland. The endpoint adds an undated composite context including the public paths, Nandi, ponds, other halls, gate and two tank studies. Earlier omission conveys uncertainty.

## Evidence policy

Only the derived geographic database, attributed terrain, original models, generated textures and licensed runtime dependencies ship as scene assets. Photographs and the campus overview were used for visual comparison. Copyright and capture date are separate fields. Link out where reuse permission is unclear. No source pixels were used in texture baking. There is no basis for photogrammetry or a splat reconstruction from a few unrelated, unlicensed views. Avoid extracting private layouts or identifiable people. See [next steps](NEXT_STEPS.md) for ranked reference needs.

## 14 December IST · Second lighting and camera study

The [second review](research/realism.md) used the existing two inspected, undated photographs and the Tamil text. No new archival claim is inferred from the additional detail. Model changes address the cap, roof pitches, outer returns, shoulder lighting, sill, stone crown and spacing between the barrier posts. The [threshold table](research/cycles-detail.md#threshold-comparison) records fitted pixel positions. The [fixed patch means](research/axial-light.json) record tone differences against the checked photograph. The separate AI image was created from the previous Cycles frame as a visual target. The two independently generated material masters provide original surface detail. All three are excluded from the evidence register. Original public photographs remain reference-only. No paid jobs or external publication occurred.

### Additional camera and chronology review · 14 December 2026 IST

Isha, Commons and search returned HTTP 403 at the network proxy even on the retry. The [third actual photograph](https://github.com/prakr/wedding_nov_coimbatore/blob/f35b6ccdb97a620145c97f262ef4de6e223a2525/assets/images/isha2.jpg) comes from a reachable repository. See [the first projection](research/interior-fit.json), [the camera clearance and pitch test](research/clearance.json) and the [untouched original mesh](renders/realism/independent-before.png). The capture date is unknown. The original mesh obscures the top corners. The revised camera passes through the visible channel under the entrance. The display remains a study of a photograph and conveys no visitor access rights.

The 1 March 2018 archive records the outside hall, three reliefs per side and a stone pillar. Neither the dedication nor the consecration account establishes these details for 1999. The [former opening view](renders/realism/opening-before.png) had imported the whole approach. The [revised opening](renders/realism/opening-after.png) shows a simplified dome proxy and inner form. A missing feature means unresolved evidence. March 2018 is an evidence cutoff, with no claim that the colonnade was built that day.

### Further archive results

The [new chamber camera](research/oblique-search.md), [pavilion measurements](research/adiyogi.md), [Devi roof](research/devi.md), [mapped ponds](research/geo.md) and [Nandi court](research/forecourt.md) informed changes in the live model. The latest source register includes the archive bounds and image hashes separately from capture dates. The vegetation and date-gating results are in [terrain](research/terrain.md) and [chronology](research/chronology-check.md).

A further [photograph labelled Spanda Hall](research/spanda-study.md) supports a freestanding stone post study. No defensible camera location connects these pillars to a particular hall entrance. The paired and oblique models remain separate from the mapped campus.
