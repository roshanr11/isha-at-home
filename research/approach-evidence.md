# Devi court, Sarpa Vasal and an additional chamber camera

Reviewed 14 December 2026 in India. The [two new records](../data/approach-sources.json) preserve the inspected files’ pinned links, SHA-256 digests, date limits and rights. No external photograph is packaged here.

**Exterior result.** No second identifiable photograph of the Sarpa Vasal façade or oblique view joining the Coimbatore Devi court to its triangular roof emerged from this search. No change to that geometry is supported. The evidence does establish a contemporary transport connection. The strongest additional photographic result is a view inside Dhyanalinga from the far side of the water surround.

## Sarpa Vasal and the approach

[Isha Sahayata, 20 September 2026](https://github.com/srikanth-karamala/isha-sahayata/blob/f87371a785d7be2ddb11017309541a62a093e97c/lib/ashram-knowledge.ts#L202-L222) records shuttle and bullock cart connections between Sarpa Vasal and Adiyogi. The same file [identifies the Velliangiri Foothills, Ishana Vihar Post, Coimbatore campus](https://github.com/srikanth-karamala/isha-sahayata/blob/f87371a785d7be2ddb11017309541a62a093e97c/lib/ashram-knowledge.ts#L117-L123). The source is an application that cites ashram information. The underlying service notice remains unverified.

Cross-checking the [23 September route table](https://github.com/srikanth-karamala/isha-sahayata/blob/a374687f319aa6cd8f87252d5650a5b7b6f02510/prisma/seed-shuttles.ts#L16-L45) resolves a possible misreading. Lines 18 and 41 name the direct pair. Line 23 lists Kalabhairava and Adiyogi separately. A comment about distances from Sarpa Vasal cannot establish a continuous three-stop route. This second file belongs to the same application and carries SHA-256 `989507f7ed7c2c32fcabb71f79ee5fa96d11626ddff2bd9d3062b2b89638d1b7`. Retain only the endpoint association. Keep the actual tracks, pedestrian paths, stop positions, opening dates and service frequency unresolved.

The existing [front view](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/sarpavasal) remains the control for the [gate study](sarpa.md). Neither transport record establishes how visitors approach its two passages.

## Devi court and roof

The existing [annotated aerial](https://github.com/ehky2882/TRAVEL-GUIDED-TOUR/blob/e221e4480bb8f5cc3a2b362ff5bb89096da561e0/images/linga-bhairavi-temple-isha-yoga-center-blessedarch_hero.webp) supplies a plan clue. The [interior close-up](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-linga-bhairavi-temple.jpg) provides no sightline to the roof. The apparent dark triangle in a pale area does not resolve the outer elevation, glazing, height, or the connection between the main volume and the forehall. Keep those aspects illustrative as in the [Devi study](devi.md).

A newly inspected red-tinted graphic with diamond lattice and a curved lintel resembles the previously reviewed, unlocated carved entrance. Its host is an Austrian yoga teaching site. No site caption, camera metadata or common exterior landmark establishes Coimbatore. The same problem applies to artwork and shrine close-ups. Repeated temple names, travel itineraries and captions from other branches were insufficient to identify this court. No geometry or colour was inferred from them.

## An independent interior view

[dh-backlit22](https://github.com/rjrahul007/isha-landing-page/blob/ff00e9c4587f850708da1af2a602c516a476d6b6/images/powerfullySpaces.avif) is a 480 × 480 image. The [page](https://github.com/rjrahul007/isha-landing-page/blob/ff00e9c4587f850708da1af2a602c516a476d6b6/index.html#L77-L84) labels the subject broadly as a consecrated space. The [README](https://github.com/rjrahul007/isha-landing-page/blob/ff00e9c4587f850708da1af2a602c516a476d6b6/README.md#L12-L16) credits all images to the Indian Isha website. No original photographer, capture date or geotag was found. The [earliest matching file](https://github.com/rjrahul007/isha-landing-page/blob/8ab3e7e01284af4d52ba873e5dcea0657d76a430/images/powerfullySpaces.avif) was committed at 19:22:40 UTC on 28 May 2022, already 29 May in India. Both copies have the same 3,308 bytes.

**Identification.** Compare the [dated opposite flank](../data/dating-sources.json) `dh-reverse09`, `sojourn-side` and `dh-seated`. Recurring features include the distinctive rounded shaft, a pale cloth band above stacked dark coils, the raised platform within a square water rim, triangular openings and a curving brick wall. Together they identify the Coimbatore chamber with substantially more confidence than the generic caption. The lack of a projecting head on the near side and the uninterrupted coils suggest a rear camera. Strong backlight limits what can be inferred about the opening beyond. The absolute orientation remains a hypothesis.

**Native image coordinates.** Read from the original square image without stretch, origin at the upper left. In a greyscale decode the central run below intensity 96 on the 0–255 scale provides a repeatable check of the shaft and coils. Ignore disconnected narrow strands at the sides. The belt and distant rim use visual readings with less distinct edges.

| Feature | Pixel observation |
| --- | --- |
| Crown | Centre near (234, 109) |
| Straight shaft | x = 203–264 at y = 170 and 204–265 at y = 240 |
| Pale cloth | y ≈ 205–216 at x = 234 |
| Coil stack | Top near y = 261, foot near y = 351. Left and right extents 139–330 at y = 270 and 138–331 at y = 330 |
| Front of the island in this view | (97, 360) and (371, 360) |
| Far rim | About (108, 339) and (365, 337) |
| Visible ends of near waterline | About (18, 365) and (455, 363) |

The exposed shaft ratio is approximately (261 − 109) / 62 = 2.45, consistent with the side views. A few pixels of edge uncertainty affect that estimate. Keep the island and rim points separate from the camera fit to test depth. See the [rear camera calculation](../scripts/fit-rear.py) and [projected checks](../data/rear-check.json). These results constrain a viewpoint under the assumed geometry. They cannot independently recover scale or lens calibration.

The portal photograph also surfaced in the search. Its [1 January 2024 revision](https://github.com/ashoksumaniya/landing-page/blob/1be598927a93d5402d9db53b401161aef00f26d2/images/wallpaper-239.jpeg) is byte-identical to `dh-portal-close`, SHA-256 `7adbf912012e7993f030353ada5c841bf36301bc10cc01be7230c695021ebd12`. This moves the known archive boundary six days earlier than the 7 January copy. It adds no independent camera.

## Search and verification

The public GitHub search covered repository descriptions, code, commit messages and issue reports. I also checked relevant trees for generically named image files, including AVIF and extensionless paths. The review included 82 image candidates across regional, product and travel pages. This count includes duplicate exposures, different encodings, illustrations and unrelated subjects. Only the new chamber view qualified for the photographic register. The secondary transport source qualified separately. Seventeen public GitLab project queries yielded no useful additional site photograph.

Search terms included `Sarpavasal`, `Sarpa Vaasal`, `Sarppavasal`, `சர்ப்ப வாசல்`, `சர்ப்பவாசல்`, `லிங்கபைரவி`, `பைரவி` with `தியானலிங்கம்`, `வெள்ளியங்கிரி`, `லிங்க` with `பைரவி` and `கோவில்`, `लिंग भैरवी`, `सर्प वासल`, `లింగ భైరవి`, `ಲಿಂಗ ಭೈರವಿ` and `ലിംഗ ഭൈരവി`. I checked nineteen Tamil text results for co-occurrence of local terms. The broader matches included literary and language-training corpora. English variants included procession, Pournami, triangular, forecourt, roof, courtyard, gate and portico.

Direct requests to the official Coimbatore page, lingabhairavi.org, Wikimedia Commons, Flickr, Internet Archive and the linked Instagram reel were blocked in this environment. No conclusion about their contents follows from the access failure. The most useful missing view would include a recognisable Coimbatore landmark and both the court edge and roof junction in one frame.

To verify an archived file, replace the host `github.com` with `raw.githubusercontent.com` in its pinned link, remove the `/blob` component and line fragment, and hash the original bytes with SHA-256. Both chamber revisions and the shuttle record were independently downloaded again and matched their recorded digests.
