# Dhyanalinga additional camera and archive search

Reviewed 14 December 2026 in India. This search found **one new interior view and two views across the lotus ponds**. The interior gives a useful test from nearer the shrine. The pond views establish the context east of the entrance. The covered passage from a few metres to either side of the original camera remains unverified. No new image has a reliable capture date.

## Which views can constrain the model?

| Source | What can be located | Limits |
| --- | --- | --- |
| [dh-inner-wide](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha2.jpg) · 1000 × 600 | From the entrance axis into the chamber, approximately west in the current site plan. The distinctive central stone, coils, flower basin, chained barrier, low platform and rear triangular openings also appear in [dh-portal-close](../data/dhyanalinga-sources.json). This frame includes the entire upper centre and a much wider section of the wall. | Different camera and illumination. Both carry Isha branding. Independence here concerns the angle and the measurements unavailable to the original model, with no claim of separate photographers. No physical lens or original publication date recovered. |
| [pond-bridge-photo](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha4.jpg) · 1600 × 500 | Low oblique across the water toward the western bank. A pale seated figure is seen from behind. An arched crossing with a slender dark rail passes behind it. Hedges, palms and a pale colonnade break the distant wall. | Broad banner with a faded left edge. The statue lacks an independently surveyed position. No evidence that the arched structure is a solid causeway across the whole pond. |
| [pond-court-photo](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/ashram-velliangiri.jpg) · 1000 × 570 | Higher and approximately westward across the ponds. The crossing, dark bull, tree, central screen and covered wings sit close to one projected axis. The central court differs in colour from the flanking paving. A dense green ridge rises well above the buildings. | The narrow central gap and thin railing are hard to resolve. The trees and screen obscure the approach. These images do not establish a direct open sightline from the water to the hood, the age of the crossing or a route currently open to visitors. |

The [wedding archive commit](https://github.com/prakr/wedding_nov_coimbatore/commit/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9) labels its files as Isha website downloads. The images carry an Isha.Sadhguru.org mark. Its timestamp is 10 February 2026 at 22:20:50 UTC+01, which falls on **11 February in India**. The [Isha Sangha frontend archive commit](https://github.com/neelmani07/isha-sangha-frontend/commit/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c) is dated **24 October 2026 in India**. Its [photo credits](https://github.com/neelmani07/isha-sangha-frontend/blob/9cc7fcf8873684dfcb521746341effcec2a7bdf8/src/content/sitePhotos.ts) describe a lotus pond at the Velliangiri foothills and supply no named photographer for that image. These earlier copies produced the same SHA-256 digests as the copies in the [chamber](../data/dhyanalinga-sources.json) and [campus](../data/geo-sources.json) registers. A commit timestamp is a repository observation only.

Two further images of the gardens, [Spanda Hall stone columns](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/spanda-hall.jpg) and [off-axis pavilions](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha3.jpg), show projecting capitals, carved shafts and the depth of a plinth. The first archive names the Spanda garden. The second labels the [three shelters](spanda-bays.md) only as Isha Yoga Center. Their association with Spanda remains a hypothesis. They offer no basis for transferring those profiles or carvings to the Dhyanalinga entrance.

Photographer, original publication, event, capture date and redistribution rights remain unresolved for these files. Use links and visual comparison only. No image, crop, derived texture, recognisable bystander or downloaded page from these sources is packaged in this study.

## Why the first camera clipped the arch

The [initial rendering](../renders/realism/independent-before.png) used the existing geometry before the new photograph informed the model. The [eight points](../scripts/fit-interior.py) are on the central stone, wrap, coils and barrier posts. The unconstrained pinhole camera reproduces their projections well. It also sees the underside of the entrance at the top and sides where the real frame continues directly onto the dome.

With the local eye at y = 1.300 m, z = 12.128 m, the upper centre ray passes through the chamber-side arch face at z = 10.0145 m and y ≈ 3.264 m. The modeled underside at the axis is only 3.027 m high. The corner rays pass through that plane at x ≈ ±2.242 m against a half-width of 1.787 m. Moving only straight forward under the original lens requires at least 0.724 m. This is why a good fit to landmark centres alone can still yield an impossible frame.

[The clearance fit](../scripts/fit-clearance.py) uses the same eight points, soft L1 loss and centered pinhole model. It approximates the first course by an ellipse above the spring line. For each pitch, focal length and eye height it solves the projected upper corner ray against the curved underside, then keeps the camera at least 0.05 m forward of the limiting eye depth. This margin is along the axis. The check approximates the entrance and does not represent a full mesh intersection test. The [clear frame](../renders/realism/wide-before.png) and an additional live Chromium check at port 4173, 1000 × 600, show both corners unobstructed. No console errors were observed. The geometry was held fixed for this comparison.

| Quantity | Original fit | Clearance fit |
| --- | ---: | ---: |
| Eye above site datum, m | 1.300 | 1.255 |
| Local z, m | 12.128 | 11.079 |
| Focal length in pixels | 569.33 | 480.07 |
| Vertical field of view | 55.573° | 64.003° |
| Axial clearance, m | −0.724 | +0.050 |
| Eight fitting points, RMSE per coordinate | 4.00 px | 6.43 px |
| Six withheld points, RMSE per coordinate | 4.30 px | 10.55 px |

The second fit trades some central agreement for visibility. At the clear pose the modeled dome summit projects 24.7 px below the selected upper fitting reference, the rear floor joint 14.8 px too high and the front platform corners 12.8 px too high. The basin lip is within one vertical pixel. The inner shell's horizontal scale of 0.962 leaves its summit at y = 9.82 m. The reference point at y = 98 px is an estimate inside a partly occluded socket. The rounded gold-coloured underside extends to about y = 155 px. Its apparent centre and the physical summit need not coincide.

### Independent wall measurements

Fourteen base centres of triangular openings in the new image and four unclipped examples in the 1920 × 1080 threshold photograph were held out of both camera fits. The index assumes a central pair hidden behind the stone. Trial openings are at radius 11.02 m and y = 2.065 m, symmetrically arranged about the rear axis. A trial value of 31 means an angular step of 360°/31. The entrance interrupts the circle, so angular pitch alone cannot establish the number of physical cells.

| Equal steps per full turn | Initial interior horizontal RMSE | Clear interior horizontal RMSE | Fixed threshold horizontal RMSE |
| ---: | ---: | ---: | ---: |
| 28 | 67.58 px | 40.64 px | 29.57 px |
| 30 | 36.82 px | 11.04 px | 9.64 px |
| 31 | 23.51 px | **5.77 px** | **2.34 px** |
| 32 | 11.37 px | 15.64 px | 8.53 px |
| 33 | **1.61 px** | 26.06 px | 16.33 px |
| 34 | 10.42 px | 35.79 px | 23.77 px |

The two physically clear views favour a pitch near 11.61°. At that pitch the base centres still project 7–12 px high in the chamber view and 37–38 px high at the threshold. Both suggest checking the rear wall datum, floor geometry and lens model before moving the front sculpture. The apparent best pitch depends on camera position. Lens distortion, cropping, a different principal point or incorrect correspondence can also contribute. No slope or measured building height can be inferred from these errors alone.

The [revised drum](../src/dhyanalinga.ts) uses 28 openings at the inferred pitch of 360°/31. Those openings now serve as calibration points. A further independent test will require another angle or features kept separate from this adjustment. The live lateral camera at `?v=1&hour=20` also rendered successfully. It exercises occlusion and parallax between the columns but supplies no photographic ground truth.

### Reproduction

From the repository root, run the following in the project Python environment with NumPy and SciPy. No downloaded photograph is required. The [recorded output](clearance.json) includes all pixel readings, projections, residuals and both poses. Coordinates use the top-left origin and signed errors use projection minus observation.

```sh
.venv/bin/python scripts/fit-clearance.py > /tmp/dhyanalinga-clearance.json
```

At 1000 × 600, use this query for the clear view. The camera is an analytical position in the model. It conveys no permission to enter or photograph the site.

```text
?v=0&hour=20&mode=fly&cam=34.49045491,1.25533712,-28.10378674,0.30430294,1.44443449,64.00345087
```

## Date evidence and remaining search

- **By 1 March 2018**, the archived [Tamil corpus](history.md) describes the pillar and outside hall with three reliefs per side. A separate [Tamil article](../data/sources.json) describes 3 × 4 × 4 ft meditation recesses under தவக்குகைகள் and a 14 ft single-stone pillar under சர்வமத தூண். The relevant passage starts at byte 42,484,563 of the uncompressed Tamil Wiki.txt. It gives no recess count or axis order. The overlapping language may reflect a shared source. Neither the June 1999 consecration nor the November dedication establishes when the present hall was built.
- **31 August 2025** · [Anonymous community post, WhatsUpIsha](https://github.com/whatsupisha/iyc/blob/00901b645c6c36c0c2904df5cd608bc472436932/_posts/2025-08-31-pradakshina-folks-please-chant-yoga-yoga-yogeshwaraya-softly-opposite-dhyanlinga/index.md). The opening paragraph describes morning gatherings opposite Dhyanalinga before or after pradakshina. It gives no exact position, route boundary or construction date. SHA-256 `5588e7899b82261faf22657576bac78f1e478992d8d236390b0df74d93805239`.
- **18 September 2026 repository revision** · [A Weekend at Isha Yoga Center, Coimbatore](https://github.com/deepasiddh/dtechnicalwriter/blob/50a380dd782a26e7f378af5b2acf389798d70b9a/travelogue.html), second entry, temple paragraph. This visitor describes Nandi near the temple entrance and a metal body that looks like stone. Keep oxide and broad highlights subdued. The visit date is an unfilled placeholder. SHA-256 `02df49cedcbadf1c1fcfdbf7720d2df96be6d0e9be0201326015de38718fea01`.
- A [2020 visitor note](https://github.com/danieldreke/digitalnotes/blob/46c5bdfb31ee3dc73d16c9fcaa8c333b93da60ba/india/visit-isha-yoga-center.md) points to registration and accommodation pages. It contains no first-hand evidence of the threshold. The two visitor accounts above remain link-only textual evidence, with unknown visit dates and no reuse grant established.

Direct requests to Isha, the Auroville Earth Institute, Wikimedia Commons and its upload host, Internet Archive and Wayback, Flickr and general English and Tamil search returned proxy refusals. Those pages were not examined. A public GitHub metadata search covered repository descriptions, commit messages and issues, followed by direct inspection of candidate files at pinned commits. Queries included `dhyanalinga`, `dhyanlinga`, `dhyana linga`, `Isha Yoga Center`, `Isha Yoga Centre`, `Spanda Hall`, `தியானலிங்கம்`, `சத்குரு ஈஷா` and `ध्यानलिंग`. A pre-2019 commit-message search for the exact English name yielded no matches. The search was partial, with some metadata requests rate-limited. This says little about older images in archives with generic titles.

Highest priority remains an oblique exterior from the side of the arcade where three reliefs, successive posts and the hood overlap. Next seek a dated image or building drawing from 1999–2018 that distinguishes the chamber, pillar, wings, railings and roof. [An inspected photo catalogue](https://github.com/neelmani07/isha-sangha-frontend/blob/9cc7fcf8873684dfcb521746341effcec2a7bdf8/src/content/sitePhotos.ts) points to [the dome](https://commons.wikimedia.org/wiki/File:Dhyanalinga_Ellipsoidal_dome.JPG), [the entrance pillar](https://commons.wikimedia.org/wiki/File:Dhyanalinga_Sarva_Dharma_Sthamba.JPG) and [Nandi](https://commons.wikimedia.org/wiki/File:Isha_Yoga_Center_-_Bull.jpg). These three Commons records remain **uninspected leads**. Verify the original author, licence, capture metadata, precise site and sightline before relying on them.
