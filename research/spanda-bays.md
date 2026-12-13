# Spanda garden shelters

[Matched view](../renders/context/spanda-bays-matched.png) · [Closer inspection](../renders/context/spanda-bays-near.png) · [Same lens in the 2019 layer](../renders/context/spanda-bays-prior.png) · [Reference](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha3.jpg)

The model tests a possible three-bay arrangement at the edge of the Spanda lawn. **The link to this garden, position, orientation, scale and extent are inferred.** Even the garden’s boundaries are unresolved. Only the present-day context shows the shelters. Their absence in the 2019 layer reflects an evidence gap. No construction date is claimed.

## What the photographs establish

| Observation | Source and limit |
| --- | --- |
| A pair of carved stone posts frames a grassy space with paths, palms and distant open structures. | [Photograph](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/spanda-hall.jpg) and [caption](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/src/content/sitePhotos.ts#L71-L75). The caption names Spanda Hall’s garden. It leaves the camera position open. |
| A low slab rests on straight stone piers above a patterned earthen-colored riser. Pale uprights break up a long wall across a lawn. | [Design portfolio image](https://github.com/vinaychilukuri/vinaychilukuri.github.io/blob/84d67f97a938902623a365f906707fc007445f01/assets/img/cases/isha-app/isha-spanda-hall.jpg), archived by 9 March 2020. The filename names Spanda Hall. [The design case study](https://github.com/vinaychilukuri/vinaychilukuri.github.io/blob/66ce67140d81c430d4fae50439a4125e68e85307/_cases/3%20-%20Isha-app.md#L135-L136) identifies Isha Yoga Center. The stated 2016–17 project year cannot date the photograph. This is a separate view with a different arrangement of posts. |
| Three reddish slabs form a high middle span and two lower projecting wings. A step is visible left of center. | [Off-axis photograph](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha3.jpg). The [host page](https://github.com/prakr/wedding_nov_coimbatore/blob/f35b6ccdb97a620145c97f262ef4de6e223a2525/index.html#L529-L551) names only Isha Yoga Center near Coimbatore and has a placeholder comment. [Secondary architectural notes](https://github.com/sadhgurum/isha-tour/blob/8bebdcdd4e1d4c55d083ce67f398fefa4ab0f937/src/tour.js#L7408-L7412) describe three carved, red-slab pavilions and an ochre boundary at Spanda. Those notes may derive from the same photograph. |

The [source register](../data/geo-sources.json) records both the evidence and the limitations. The three files are distinct exposures. Their photographers, capture dates and reuse rights remain unconfirmed. No photographic material is bundled.

## How the interpretation changed

The perspective check uses ten pairs of hand-read post feet and cap positions in the 1000 × 600 off-axis photograph. With the inner wing posts aligned to the tall posts, fitting a shared camera and bilateral layout gives 8.79 px RMS per coordinate. Allowing the wings to shift outward by 0.356 model units adds one degree of freedom. The same 40 scalar observations then give **3.48 px RMS**. The worst point is the partly obscured cap of the nearer tall right post at 12.10 px. Both estimates use the same observations for fitting and evaluation. The result describes an image-plane fit with flexible geometry and an assumed height, without independent validation.

The initial three four-post shelters also placed an extra shaft in the clear left opening. Sharing the inner rear corners with the taller center leaves ten distinct posts and preserves that gap. The bearing of the lower slab on the high post is conjectural. The [earlier two-post study](spanda-study.md) supplies a profile and abstract relief. The wings use plainer rolled brackets. The center keeps the projecting drops. The number and placement of panels, joints, paving cuts, tree and wall returns remain estimates.

The same local coordinates control the plates, step and collisions. The area between posts can be crossed. The columns change to a simpler silhouette beyond 79 model units. The separate full-resolution pair keeps its original camera and spacing.

## Position and remaining differences

In the hall frame the shelter origin lies at x = −23 and z = 47 with a quarter turn about local Y. The near platforms occupy about 9.1 by 5.6 model units. This placement leaves space around the existing lawn approach. The connecting path, planted edges and both returns of the wall extend beyond the photographed area. Moving the group 7.1 units toward the hall left more of the mountain obscured. The retained placement still shows taller trees through the openings and a darker ridge than the source. The stone panels are more regular, the roof edges cleaner and the left step shorter. The distant utility pole is omitted.

The fitted camera sits at (−3.7394, 1.3811, 40.6717) in the hall frame, looking toward (−23, 2.4329, 47.8535). The vertical field of view is 18.8137° and local roll is +0.00272 radians. Light at 10 am in March provides a daylight check. The photograph's optics, hour, month and atmospheric conditions remain unknown.

The six present-day walk probes covered a tall post, a wing post, the back wall, an open raised bay, the low step and a stretch of path. All six were level and clear in the September 2019 layer. The [route check](../scripts/test-navigation.mjs) passed 24,989 samples on nine paths. None of these tests establishes access to the real site.

## Principal hall exteriors

The [qualitative campus overview](https://github.com/srikanth-karamala/isha-sahayata/blob/ad0f0c4f98068b5f01fe4752cc68ed7bbe107bce/public/maps/campus.jpg) shows contrasting roof masses near the estimated hall locations. It supplies no secure column arrangement or entrance detail. No outline was traced. The new ground views cover the garden. They cannot establish the main Spanda Hall facade or its height.

The [Tamil material](history.md) identifies Adiyogi Alayam as a teaching hall. A [secondary description](https://github.com/sadhgurum/isha-tour/blob/8bebdcdd4e1d4c55d083ce67f398fefa4ab0f937/src/tour.js#L7325) mentions a raised middle, pale pink roof and serpent columns. The modeled arched envelope and front supports already indicate the broader form. Their exact shape, bay spacing and carving remain unresolved. Searches of public source archives in English, Tamil and Hindi found [a link to an Alayam thumbnail](https://github.com/sanny085/BholeNath-ReactNative/blob/667786ec87d6b64ef4358afa83fc8812be82c865/components/UpComingEvents.tsx#L22-L28). The linked image could not be retrieved. It carries no visual evidentiary weight here. Both principal hall envelopes remain unchanged pending identifiable ground photographs.

## Reproduce

From the repository root with NumPy, SciPy, the project dependencies and Chromium installed, run the following commands.

```sh
python3 scripts/fit-spanda.py
node scripts/capture-spanda-bays.mjs
node scripts/spanda-study.mjs --check
```

The [fit](../scripts/fit-spanda.py) contains the hand-picked correspondences and both models. The [capture script](../scripts/capture-spanda-bays.mjs) loads the dated scene, runs six surface and collision probes in both eras and saves the three views above. The closer view is a visual inspection of post shape and clearance. No matching closer photograph was found.
