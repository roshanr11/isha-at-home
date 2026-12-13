# What a dated view can establish

Reviewed 14 December 2026 IST. These are primary accounts of how the projects are built. Their historical interpretations carry no authority for Isha. I checked the linked files at the indicated revisions and ran the camera experiment below. I did not run the other viewers or independently verify their surveys.

**The most useful distinction is between an object, a dated observation of it and the shape chosen to represent it.** At Dhyanalinga, the [June 1999 consecration and November public opening](../data/timeline.json) and the [2014 photograph of radial dome lighting](expansion.md) answer three different questions. Each deserves its own link and uncertainty statement.

## Dated layers and incomplete remains

- **Extended Matrix and EMviq.** The CNR-ISPC [reference chart, page 1](https://github.com/zalmoxes-laran/ExtendedMatrix/blob/55f30eb92d787f99911b3bf772cee06b9c1e0144/01_ReferenceSheets/EM_Reference_CHART_A.pdf) distinguishes an in-place fragment, a lost but documented feature, an extension supported by surviving fabric and a hypothesis drawn from analogy. A separate node represents a real object whose position is unknown. The [continuity code](https://github.com/phoenixbf/EMviq/blob/1883a4172b5218b0b879ef5137a0a1007b90c32b/src/EM.js#L558-L580) adds a feature to named periods through an explicit end. The [4D viewer](https://github.com/phoenixbf/EMviq/blob/1883a4172b5218b0b879ef5137a0a1007b90c32b/src/EMviq.js#L512-L545) switches both rendered groups and selectable proxies. For Isha, keep the [exclusive end convention](../src/years.ts). A dated observation can justify displaying a layer from that record onward as an assumption of continuity. An earlier gap remains unknown. A photograph of loose sculpture cannot place it in a particular bay.
- **Angkor Evidence Atlas, Cambodia.** This is a map prototype. An [Angkor Wat record](https://github.com/Ravenmoray/Angkor-evidence-atlas/blob/37d01eefaf4e51f35837eb8ddec0e092f7f2ba9c/data/records.json#L100-L115) distinguishes interpreted terrain patterns from individual house locations. Its [filter](https://github.com/Ravenmoray/Angkor-evidence-atlas/blob/37d01eefaf4e51f35837eb8ddec0e092f7f2ba9c/lib/evidence.mjs#L1-L12) separates evidence class from confidence and the [layer check](https://github.com/Ravenmoray/Angkor-evidence-atlas/blob/37d01eefaf4e51f35837eb8ddec0e092f7f2ba9c/lib/evidence.mjs#L41-L55) requires geometry status, permission and credit. Apply that distinction to the [2014 pond](expansion.md). Flowers and an uneven stone path are visible. The shoreline and camera station are unknown. Keep the present polygon out of the earlier map.
- **Kailasa Temple at Ellora, Maharashtra.** The [exterior study](https://github.com/sansynx/elloracaves/blob/7cbd61a456834a3aa404ae8c8df657528805568a/README.md#L21-L25) labels the carving sequence approximate. Its [stage update](https://github.com/sansynx/elloracaves/blob/7cbd61a456834a3aa404ae8c8df657528805568a/src/scene/quarry.ts#L125-L147) derives the surface from stored profiles. Its [test](https://github.com/sansynx/elloracaves/blob/7cbd61a456834a3aa404ae8c8df657528805568a/tests/model.test.mjs#L27-L51) rewinds and checks the complete vertex array. Borrow the reversibility check for the Isha date scrubber. Compare the original and restored geometry, active IDs, walkable surfaces and projected landmark coordinates. The reported eight months of Adiyogi fabrication supplies no intermediate silhouette.
- **Smithsonian Voyager.** The [state editor](https://github.com/Smithsonian/dpo-voyager/blob/875c886be64429101da48fa5842ae1b66c3df717/docs/content/story/usage/state-editor/index.md#L7-L23) records property changes and explicitly allows removing an unintended camera move. [Tour features](https://github.com/Smithsonian/dpo-voyager/blob/875c886be64429101da48fa5842ae1b66c3df717/docs/content/story/usage/tours-task/index.md#L62-L83) distinguish navigation, exposure, annotations, models and lights. A historical comparison should change only the dated layers. A guided tour may also change the camera. Verify both directions of the wipe using the same eye, orientation, projection, viewport and solar time. Test a lamp transition with a bright source beside the divider to expose light leaking into the other period.

A useful test of this distinction comes from outside temple studies. The [Muir Inlet viewer tests](https://github.com/iwyusdaz/glacier-time-machine/blob/0e71ffa00f234a68d6a2f1952b7acde1fbc04516/tests/unit/time-front.test.js#L17-L45) distinguish an observation year from a measured ice margin, check the text shown between observations, and require the date of the newer underlying imagery throughout. For the [Isha versions](../data/versions.json), check the day before, at and after a change. The first record of a pillar must leave the date of the gallery unresolved. Moving to 1995 should still identify the mountain model as a modern terrain estimate. A gap in evidence should never switch the caption to “confirmed absent.”

## Three-dimensional checks at temples

**Taipei Confucius Temple.** The independent Molen model’s [review](https://github.com/bendyline/molen/blob/9bfffd77326c5b2b78cdf0a85bf7eae9b10d7d34/content/worldgen/source/places/ws/wsq/taipei_confucius_temple/REVIEW.md#L3-L11) distinguishes mapped substructures, inferred walls and bridges, and unseen elevations. Its [geometry tests](https://github.com/bendyline/molen/blob/9bfffd77326c5b2b78cdf0a85bf7eae9b10d7d34/content/worldgen/source/places/ws/wsq/taipei_confucius_temple/verify-geometry.mjs#L116-L179) cast horizontal rays through gates and colonnades and vertical rays toward plinths and roof surfaces. [Ground probes](https://github.com/bendyline/molen/blob/9bfffd77326c5b2b78cdf0a85bf7eae9b10d7d34/content/worldgen/source/places/ws/wsq/taipei_confucius_temple/verify-geometry.mjs#L193-L224) sample each side and compare roof heights across detail levels. The author’s 1 m review grid interpolates a coarser terrain source. Sampling density and real terrain accuracy are different quantities.

For the Dhyanalinga axis, check a clear eye-height ray through each open portal and a blocked neighboring ray against the jamb. Cast down onto each landing and up under the arcade roof. Repeat across detail levels and dates when each structure is represented. Also sweep the visitor collision volume along the path. A single clear sight line can pass through a gap too narrow to walk through. For Nandi, test plinth contact at the corners with the original ground unchanged. Record any local grading separately.

**Hall of Prayer for Good Harvests, Beijing.** The [Chinese project account](https://github.com/gsyzuishuai666/temple-of-heaven-3d/blob/d03eabf54c5eb7ffdb720a3268ffcce4dbdaedbc/README.md#L22-L40) calls the result a structural illustration, 结构示意复原. Its [view definitions](https://github.com/gsyzuishuai666/temple-of-heaven-3d/blob/d03eabf54c5eb7ffdb720a3268ffcce4dbdaedbc/app.js#L1042-L1059) distinguish clipping, translucent roofs and exploded geometry. For a Dhyanalinga section, distinguish the observed inner profile from assumed wall thickness. Leave any unseen structural detail blank. Label the section as a diagram and restore the original comparison camera on exit.

## Outside photographs and camera fitting

1. **Group the source images.** The [Ellora photographic archive](https://github.com/binarybottle/elloracaves/blob/accb5092d8c67d8622d941a56d7874daad9fa299/frontend/src/app/explore/page.tsx#L398-L427) links alternate photographs, archival records and 3D models separately. Its [floor plan](https://github.com/binarybottle/elloracaves/blob/accb5092d8c67d8622d941a56d7874daad9fa299/frontend/src/components/cave/InteractiveFloorPlan.tsx#L258-L279) prioritizes corrected image markers over inherited coordinates. Similar views can be distinct exposures. Preserve an exposure ID for verified crops and a separate composition group for likely relatives. [TNXR and the wider Adiyogi image](expansion.md) count once. Keep both illuminated chamber images in one comparison group.
2. **Keep credit and time precision.** The Japanese Edo landscape project [Drawing from the Crowd](https://github.com/stesantschi/dftc_data/blob/8ecf1072ecf67c0e463827a5fcb8c01cb85648a4/README.md#L3-L7) links back to holding institutions. Its [curation record](https://github.com/stesantschi/dftc_data/blob/8ecf1072ecf67c0e463827a5fcb8c01cb85648a4/CURATION.md#L24-L38) treats location as an initial estimate and keeps the exact date empty when only a range is known. For Isha, pair a rights-restricted picture with its external link and a matching model camera. Distinguish an archive date from a shutter date. A cropped frame needs its own image dimensions and transformation.
3. **Constrain the pose.** [Smapshot](https://github.com/MediaComem/smapshot-georeferencer/blob/fbd96e8c9d4d2915de6a92cd9f743adbfd60c986/README.md#L13-L26) starts with a viewpoint and ground control points in a local east–north–up frame. Its [free solution](https://github.com/MediaComem/smapshot-georeferencer/blob/fbd96e8c9d4d2915de6a92cd9f743adbfd60c986/georeferencerUtils.py#L96-L126) fits position, angles and focal length. The [locked solution](https://github.com/MediaComem/smapshot-georeferencer/blob/fbd96e8c9d4d2915de6a92cd9f743adbfd60c986/georeferencerUtils.py#L334-L344) fixes the position. For [our camera fit](../scripts/fit-camera.py), use controls at multiple depths and heights, with primary ties on fixed architecture. Hold back an entire depth group, such as the rear alcoves. Repeated pillars can look interchangeable. Check their indices and compare the projected silhouette from a second viewpoint before accepting a low residual.
4. **Choose validation images before fitting.** FUNES lists [1,054 frames at Sri Mariamman Temple in Singapore](https://github.com/Funes-World/open-3d-architecture-dataset/blob/4e6167d630be3fe97bb7e543376ca9a49ac215cd/README.md#L103-L109) and distinguishes [archival files from processed pinhole frames](https://github.com/Funes-World/open-3d-architecture-dataset/blob/4e6167d630be3fe97bb7e543376ca9a49ac215cd/README.md#L49-L60). Its [builder](https://github.com/Funes-World/open-3d-architecture-dataset/blob/4e6167d630be3fe97bb7e543376ca9a49ac215cd/scripts/build_benchmark_pack.py#L399-L425) holds out every eighth sorted frame. Our much smaller archive needs whole viewpoints withheld, with related crops kept together. Freeze the geometry first. A pose fitted on part of a new picture can test that geometry on its other landmarks. Report pose-fit and check errors separately.

The [Archaeology Data Service archiving guide](https://github.com/uoy-ads/ads-guides-3dmodels/blob/6b60747d9b0c64fc80d4c8f46ff1cee2ac86a6da/content/3-Archiving.md#L204-L210) recommends documenting acquisition, processing and dependencies by component. A useful camera record preserves source ID, archive and exposure dates, credit, image size, crop transform, fixed versus fitted parameters, each control’s origin, fit or check assignment, and residuals. Add the mesh revision. This lets a later edit to a column or sill invalidate exactly the camera fits that relied on it.

## A crop can imitate a change in viewpoint

The [Valencia rephotography account](https://github.com/dpadillaor/sfmkit/blob/003dcc11d00cf666cc526e7b9e73a22f7e4fb604/README.md#L151-L160) describes a nearly flat façade where camera tilt and a shifted principal point produced similar projections. Its [solver](https://github.com/dpadillaor/sfmkit/blob/003dcc11d00cf666cc526e7b9e73a22f7e4fb604/packages/sfmkit/src/sfmkit/core/localize.py#L186-L195) permits changing the focal length and principal point when no calibration was supplied. Agreement between two estimators still leaves the real camera unknown.

I tested the effect with the existing synthetic camera. Remove the deliberate error in its one withheld point, crop 96 pixels from the left and 4 from the right, then fit the same points twice. The original optical center at x = 500 is now at x = 404. The narrower frame’s midpoint is 450. Shifting the input coordinates by 46 pixels expresses the measurements in the centered solver’s coordinates.

| Assumption | Yaw error | Eye displacement | Fit RMS | Withheld point error |
| --- | ---: | ---: | ---: | ---: |
| Treat the crop as centered | 6.0806° | 0.4896 scene units | 1.9620 px | 5.4535 px |
| Apply the known offset | 0.0000° | 0.0000 scene units | 0.0000 px | 0.0000 px |

These values describe the synthetic test only. Using the [measured frame relationships](expansion.md), a centered 1000 × 600 parent would imply trial principal points near **(404, 300)** for TNXR and **(321, 164)** for `dh-lit14`. The original cameras and their earlier crops remain unknown. Compare the native wider frame first. If using an off-center projection in the viewer, also account for the offset in the [depth reconstruction](../src/lens.ts).

Run the test from the repository root with NumPy and SciPy installed.

```sh
.venv/bin/python - <<'PY'
import runpy, numpy as np
api = runpy.run_path("scripts/fit-camera.py")
for correction in (0, 46):
    d = api["fixture"]()
    d["size"] = [900, 600]
    for p in d["landmarks"]:
        if p["holdout"]:
            p["uv"] = (np.array(p["uv"]) - [3, 4]).tolist()
        p["uv"][0] += correction - 96
    result = api["solve"](d)
    yaw = (result["bearing"] + 180) % 360 - 180
    eye = np.linalg.norm(np.array(result["eye"]) - [0, 2, 0])
    print([round(float(n), 4) for n in
           (yaw, eye, result["fit_rms_px"], result["holdout_rms_px"])])
PY
```

## Check the cited files

The following command fetches only the pinned source files cited above, checks the line ranges and prints a combined SHA-256 in URL order. The PDF locator refers to its single page. The checked set had **26 distinct files** and digest `79a83fbc907f3fa5e934bf3121a782113d348036a993c0d377d5807f90760c72`.

```sh
python3 - <<'PY'
from hashlib import sha256
from pathlib import Path
import re, subprocess
doc = Path("research/heritage-methods.md").read_text()
refs = re.findall(r"\((https://github\.com/[^#)\s]+/blob/[a-f0-9]{40}/[^#)\s]+)(?:#L(\d+)-L(\d+))?\)", doc)
digest = sha256()
for url in sorted({r[0] for r in refs}):
    raw = url.replace("github.com", "raw.githubusercontent.com").replace("/blob/", "/")
    body = subprocess.check_output(["curl", "-fsSL", "--max-time", "45", raw])
    for u, a, b in refs:
        if u == url and a:
            assert 1 <= int(a) <= int(b) <= len(body.splitlines()), u
    digest.update(url.encode() + b"\n" + sha256(body).digest())
print(digest.hexdigest())
PY
```
