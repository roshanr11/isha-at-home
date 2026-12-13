# The ridge above Adiyogi’s shoulders

**Retain the elevation model and the existing solar geometry.** The 5 January photograph contains a broad, luminous background where two elevation grids independently predict hills. The difference exceeds the effects of elevation datum, Earth curvature, the flattened campus, the rendering boundary and the tested camera uncertainties. A loss of contrast along the sightline or during image processing is plausible. The photograph cannot establish which occurred.

This audit changes no runtime geometry, viewpoint, weather or lighting. The tests use the [January free lens](sojourn.md), the [calibration renders](landscape-twilight.md), the full-resolution surface index and the 4a85f18 sculpture control points. [All readings and numerical results](skyline-audit.json) are reproducible with [the audit script](../scripts/audit-skyline.py).

![Four skyline profiles with terrain-model predictions and measured crest points](skyline-audit.svg)

## Three other camera angles

Measurements are from the upper left of each source at native resolution. The elevation check projects the full terrain triangles, before the foreground geometry and illustrative tree tips. The first column of errors holds each sculpture camera fixed independently of the skyline. The second permits the camera to adjust to both the visible ridge and the sculpture. Positive vertical residuals in the numerical record place the model lower on screen.

| Photo and source | Visible samples | Fixed camera, mean absolute row error | Joint fit, mean absolute row error |
| --- | ---: | ---: | ---: |
| [Kovai front](https://github.com/sp-muthu10/Explore-Kovai/blob/90955535c52a0330dae666441d7e225031655713/public/images/Isha%20Yoga%20Center.jpg), 870 × 489 | 14 | 9.01 px | — |
| [TNXR, east of axis](https://github.com/SadhanKumar-07/tnxr.github.io/blob/50b05f5d0432b94e63934e657606dbc6e2c48632/Coimbatore/ImagesCOB/isha.jpg), 900 × 600 | 25 | 60.53 px | 7.00 px |
| [My-Yatra, west of axis](https://github.com/Muskangupta913/My-Yatra/blob/65631c4ca557ecb20c75541d22ac91e6760bcbdf/public/assets/images/coimbatore-attraction4-img.webp), 2048 × 1536 | 23 | 32.74 px | 9.55 px |

All three photographs show a distinct mountain edge. The two obliques have considerable camera uncertainty. In the eastern image the fixed silhouette is about 58 px high. A joint fit moves the eye closer and widens the vertical field from 29.00° to 39.20°. It increases the sculpture and roof landmark RMS from 6.79 to 8.14 px, and reaches the lower eye-height bound of 0.45 m. In the western image a 1.19 m eye and 58.91° field reduce landmark RMS from 33.25 to 31.68 px. These are sensitivity tests on known images, with no independent camera survey. The alternate poses are excluded from the application. See [the steel study](steel.md) for the image register and [the initial skyline study](terrain.md) for the earlier frontal fit and held-out crop.

## The January outlier

In the [3,200 × 2,135 dusk photograph](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/adiyoginew.jpg), apparent sky extends to row 1800 on each outer flank. I used eight clear side columns at 48, 164, 292, 422, 2820, 2920, 3060 and 3150 px. Row 1800 is a conservative visibility check. It lies above the tree line and makes no assumption about the true position of an obscured crest.

* **Camera and lens.** The selected view projects the crest at rows 1452–1494 on the left and 1601–1633 on the right. All eight [January camera and pavilion alternatives](../renders/sojourn/registration.json), including the nominal 34 mm lens and the shifted optical centers, place it between rows 1413 and 1679. Moving the same visible ridge points down to row 1800 by pitch alone takes an extra 4.18° to 8.93° and displaces the foreground too. Sweeping the unverified sculpture axis ±15° in 0.1° steps still leaves at least one ray obstructed by 6.86° in the best orientation.
* **Eye above the platform.** Re-fitting the other five camera parameters to 23 sculpture and shrine coordinates gives 10.43 px landmark RMS at the selected 2.17 m eye. At platform level the error rises to 36.29 px. Even 2 m below the base leaves the left ridge at rows 1709–1725. An extreme eye 5 m below the base clears the row test but increases RMS to 75.93 px. No such change of grade is established.
* **Sculpture height.** The nominal 112 ft corresponds to 34.14 m. As a stress test I scaled the vertical sculpture coordinates to 90% and 110%, keeping the pavilion in place and re-fitting the camera at the same height. Both cases increase RMS beyond 21 px. Both leave all eight crest readings above row 1670.

## Elevation and visibility

SRTM data courtesy of the U.S. Geological Survey. Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. Coimbatore source hashes and vertical datum assumptions are in the [terrain register](../data/terrain-sources.json) and [coverage review](landscape-depth.md).

I traced WGS84 geodesics from 10.9719639° N, 76.7404607° E at 0.1° bearing intervals. The rays sample each raw grid at 15 m steps from 350 m out to 27.5 km, with a spherical curvature correction. This is oversampling of approximately 30 m data. Copernicus uses its recorded UTM transform and SRTM uses the repeated integer-degree node. Each grid uses its own interpolated surface at the plaza, so any constant datum offset cancels. Over 801 bearings within 40° of true north the absolute altitude difference has median 0.030°, 95th percentile 0.136° and maximum 0.283°. The two products can share infill data, so this agreement does not establish survey accuracy.

The features below are angular extrema in the indicated search sectors, without inferred summit names.

| Sector and feature | Copernicus bearing / elevation | SRTM bearing / elevation | Copernicus point, lat / lon | Surface heights at that point, Copernicus / SRTM |
| --- | --- | --- | --- | --- |
| 14–27° crest | 21.7° / 6.984° | 21.0° / 6.987° | 11.027443 / 76.762809 | 1281 / 1262 m |
| 26–34° notch | 31.7° / 4.330° | 31.6° / 4.316° | 11.058529 / 76.794587 | 1331 / 1329 m |
| 34–42° crest | 37.8° / 5.614° | 37.6° / 5.598° | 11.054605 / 76.805360 | 1617 / 1612 m |
| 46–56° crest | 49.1° / 3.859° | 49.1° / 3.813° | 11.051000 / 76.832842 | 1384 / 1374 m |

The notch exchanges the controlling foreground and background ridge between samples. Its estimated range changes from 11.26 to 8.15 km even though apparent altitude agrees closely. The first crest has a 20 m local elevation disagreement. The matched features constrain an angular skyline more strongly than the elevation of a single tree-covered point.

At the origin and January eye the raw Copernicus surface reads 477.10 and 466.76 m. SRTM reads 476.86 and 468.34 m. Conversion from EGM96 to EGM2008 is approximately −0.35 and −0.33 m respectively. Restoring the lower measured plaza surface would raise the apparent hills another 0.05–0.10°. Earth curvature contributes 0.03–0.05°. Extending SRTM beyond the existing square changes none of the eight low-ray crest angles at the reported precision. The actual packed mesh projects within 0.14° of the raw grids at the sampled crest rays. To clear all intervening terrain without changing the view direction, the eight low rays require the eye to rise by **524–863 m** relative to Copernicus.

## Could haze or processing remove the edge?

The [measured contrast](skyline-audit.json) uses display luma, a small vertical Gaussian smoothing and samples 0.5% of image height above and below the edge. At the manually observed crests the median absolute steps are 44.30, 92.64 and 52.62 levels for front, east and west. In January I tested 89 side columns across the predicted crest. The median step is **4.03 levels** in the photograph, **67.92** in the [clear render](../renders/landscape-depth/twilight/after/match.png) and **15.70** in the [rain render](../renders/landscape-depth/twilight/after/monsoon.png). The strongest downward transition between 62% and 89.7% image height sits at a median native row of 1892 in the photograph, near the tree line. Only 7.9% of the columns put that edge within 2% of frame height of the predicted crest.

The clear shader transmits an estimated 70–83% of the green-channel terrain signal on these rays. Its rain setting transmits 1–10% before added airlight. A uniform extinction coefficient of about 0.26–0.49 per kilometre would suppress 95% of a distant surface signal over these slant distances. That can reduce contrast substantially. Whether airlight would blend into the background, whether near clouds obscure the hills and whether the scene actually had this optical depth remain unknown. Display contrast ratios after exposure adjustment do not directly measure atmospheric transmission.

The source XMP records a background mask with local exposure −0.075 and a global +2.18 EV adjustment. It also records conversion through DNG and TIFF, followed by two whole-document saves in Photoshop 25.6 before JPEG output. The embedded thumbnail matches the final composition. The file supplies no unprocessed horizon or evidence identifying a specific edit to it. There is no basis for declaring a sky replacement.

As a geographic check, a [separate geotagged photograph from Karnataka](https://github.com/amit-bhandari/photos/blob/e515ab8aa57a142edc1efc976774c24223611976/content/posts/adiyogi/adiyogi.jpg) has a prominent ridge. Its EXIF position is 13.486206° N, 77.709197° E and the recorded heading is 267° magnetic. The [N13E077 SRTM tile](https://github.com/fafa1899/SRTM/blob/d69b6026815f0a1f62ed9f39b0f0eabe599dda38/SRTM-GL1/Eurasia/N13E077.tif) gives a 7–8° ridge at true bearings 265–270° from that eye at assumed 1.65 m height. That broad western check does not require treating the phone compass as a true bearing. Substituting this site offers no simple explanation for an absent horizon. The retreat listing remains the location evidence for the January photo. The additional Karnataka photograph and tile were inspected on 14 December 2026 IST. The former is attributable to the amit-bhandari GitHub archive, with reuse rights unverified. The latter is USGS SRTM data mirrored by fafa1899. Both are linked for research only.

## Reproduction

Install [the terrain dependencies](../scripts/terrain-requirements.txt) and Pillow. A local run without options reads the mesh, camera records and hand observations. For the grid check use the three cached rasters described in [terrain.md](terrain.md). To include the photo and alternative-site checks, place the five external images linked above in a private local directory as `kovai-front.jpg`, `tnxr.jpg`, `musk.webp`, `jan.jpg` and `amit.jpg`, and the additional SRTM tile as `N13.tif`. Each file is SHA-256 checked. No external photographs are redistributed.

```sh
python3 scripts/audit-skyline.py
OPENBLAS_NUM_THREADS=1 python3 scripts/audit-skyline.py --grids \
  --photos .cache/skyline --other-site .cache/skyline \
  --chart research/skyline-audit.svg > research/skyline-audit.json
```
