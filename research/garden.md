# Close palms and leafy branches

The largest visible change is on the palm trunks. Their previous brown, high-contrast rings have given way to light ridged bark with grey fibres. The hand-built coconut fronds now fold into a shallow V and carry finer, irregular leaflets. The planting coordinates, public paths, activation dates, distant woodland texture and triangle counts stay the same.

![Left, previous surface treatment. Right, revised. Five views of Nandi, the gate and the path.](../renders/garden/comparison.jpg)

The left column shows the previous materials and the right column shows the replacements. From the top, the rows show the 2012 grove behind Nandi, the two Sarpa openings, an upward view on the eastern path at 09:00 and 16:00, then the path at walking height. The first two cameras use the existing photograph studies. The other three are inspection views. The comparison contains renders only.

## Evidence

The [Nandi photograph](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-nandi.jpg) has a camera timestamp of 2 August 2012. Narrow ash-grey stems with patches of deeper green sit behind a few larger, drooping crowns. The [Sarpa gate](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/sarpavasal) has a succession of pale ridged stems through the left aperture and green canopy across the right. Its exact exposure date and time are unknown. See prem-nandi and sojourn-sarpa in data/dating-sources.json. Neither source grants a texture licence. No pixels from either site photograph enter the materials.

Two 1K texture sets pass provenance checks. The [licence](https://github.com/Poly-Haven/polyhaven.com/blob/f8edb680ff82bade8b80f5da859ddbe397b4e159/public/locales/en/license.json#L8-L14) and [API terms](https://github.com/Poly-Haven/Public-API/blob/a9237895924ecef0bc4eb4412e44d8571ef27330/ToS.md#L50) cover reuse and clarify the separate rules for the service. This study verifies archived copies of CC0 assets, without live API calls.

- [Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark) by Dimitrios Savva and Rico Cilliers supplies the weathered ridges. The joint albedo and occlusion input measures 1,024 by 2,048 pixels. The physical repeat is an estimate. The publisher record gives nominal square dimensions.
- [Island Tree 01](https://polyhaven.com/a/island_tree_01) by Rob Tuytel and Rico Cilliers supplies small coastal broadleaves. The public mirror calls its folder palm_leaves. Both publisher catalogues identify those exact bytes as Island Tree 01. The leaf shapes agree with the latter. These serve as proxies for fine broadleaf foliage. The precise species present at the site remain uncertain.
- The coconut blade is original. A curved pinna consists of two folded halves with a lighter midrib. Paired ranks vary in length and spacing, angle bias, retention and greenness along the rachis. Threefold supersampling keeps narrow negative spaces in the alpha mask. No asset is a survey of Isha plants.

The [source register](../data/garden-sources.json) gives the credits. The [compiler catalogue](../scripts/scans/garden.json) contains the source pages, author credits, pinned byte and metadata locations, Git blob IDs, SHA-256 hashes and publisher checksums for all four imported maps. Both archives must agree on the publisher's metadata for each required channel. The generator takes the red component of the packed ARM map as occlusion. Black surrounding the individual leaflets is keyed out before placing them on the secondary and tertiary stems. The normal blue channel supplies restrained neutral relief at the tiny silhouette scale. The bark and leaf roughness are interpretive. Textures are local WebP with unchanged diffuse dimensions and alpha-tested shadows on existing surfaces.

## Light

The [Khronos diffuse transmission discussion](https://github.com/KhronosGroup/glTF/blob/5fee79829eb718a9a62c5913de82ef0b02f81f05/extensions/2.0/Khronos/KHR_materials_diffuse_transmission/README.md) describes reflecting and transmitting diffuse energy into opposite hemispheres. A compact custom Three.js lighting function uses that principle in the existing Lambert pass. It keeps the curved geometry normals, estimates the unabsorbed fraction from card albedo and lights the front with 65 percent of that diffuse fraction. The rear receives up to 34.5 percent in red, 32 percent in green and 23 percent in blue. A small dielectric highlight uses a GGX distribution and Schlick visibility and Fresnel approximations, with an assumed roughness of 0.44 and F0 of 0.031. Shadows have already modulated incoming direct light. Existing indirect light continues unchanged. This is a thin-card approximation. No measured optical data, live transmission buffer, light transport through successive leaf layers or full glTF extension is claimed.

## Comparison measurements

The crop experiment uses 8-bit RGB as rendered and a fixed region in each of the two fitted views. Pixels with any channel at 197 or above are excluded independently from each image to reduce the influence of white sky. The reference files are resized to 800 × 600 and 735 × 552. Windows include the surrounding scenery. Exposure, colour balance, image compression and object placement differ. Treat these statistics as diagnostics for the selected views only.

| Region | Photograph mean RGB | Previous | Revised |
| --- | --- | --- | --- |
| Nandi, broad upper right frond | 73, 82, 41 | 86, 104, 35 | 79, 88, 38 |
| Nandi, slender crowns to left | 77, 82, 57 | 58, 79, 28 | 67, 75, 39 |
| Nandi, grey lower stems | 69, 70, 53 | 64, 69, 41 | 74, 77, 50 |
| Nandi, young plant and awning | 65, 92, 74 | 80, 94, 66 | 86, 102, 79 |
| Sarpa, ridged trunks on left | 100, 100, 81 | 80, 82, 51 | 82, 84, 60 |
| Sarpa, edge of path on right | 99, 97, 81 | 62, 76, 34 | 64, 76, 37 |

The first trial darkened Nandi’s left crown crop to 47, 59, 27. Rebalancing backlighting and the narrow palm tint recovered some of the missing variation between the tall stems and the foreground palms. A denser frond mesh in that trial was discarded. The final upper-right green excess fell from 21 to 6 levels. The 90th percentile of luma across the lower stems rose from 93 to 110, close to the photographed 109. The young plant and awning crop is farther from target in red and green. Through the left Sarpa opening the mean absolute luma difference between adjacent horizontal pixels rose from 17.5 to 20.1, with 32.1 in the photograph. Both passages still appear darker and less detailed than the reference. The spacing of individual stems and the difference between the inferred young trees and the actual ones remain visible sources of error.

## Resource cost and continuity

| Texture | Dimensions | WebP bytes | Derivation |
| --- | --- | ---: | --- |
| palm-scar | 384 × 768 | 87,184 | Palm Tree Bark colour and occlusion |
| twig | 512 × 512 | 52,122 | Island Tree 01 individual leaflets and authored branching |
| coconut | 384 × 1,024 | 110,368 | Procedural folded pinnae |

The three WebPs total 249,674 bytes, an increase of 47,226 bytes over the two earlier maps. Adding a single RGBA8 texture with mipmaps costs approximately 1.50 MiB before driver overhead. The stem material selects the palm map within the existing mixed stem draw. No new render pass is required. The old grove appears with Nandi on 2 August 2012, clears on the preceding day and gives way to the separate present-day planting on the final date. Returning from the modern views and 1 August to the archive camera reproduces its first image byte for byte. The seven capture pairs also have equal draw and triangle counts. The 1 August frame is identical before and after the material change.

The [isolated measurement](../scripts/bench-garden.mjs) renders roadside trees within 90 m of X 337, Z 235 with a directional light, hemispheric ambient light and a 512-pixel shadow map. It alternates two poses in a shared 512 × 320 Chromium SwiftShader context, reverses treatment order and waits for a pixel after each frame. Two warm-up pairs precede 12 measured pairs. Both treatments drew 22 calls and 34,890 triangles in one pose and 24 calls and 35,442 triangles in the other. Across two isolated trials and the final integrated check the median paired new-to-old time ratios were 0.687, 1.027 and 0.949. Shared CPU load was variable. This establishes neither a reliable speed change nor a whole-application frame rate.

## Replay

Run in the repository root. The material compiler downloads missing public archive files over HTTPS, verifies their digests and caches them under `.cache/garden`. It uses the same pinned Sharp environment as the [stone study](scan-survey.md). The application needs no source downloads. Drop `--check` to regenerate the three textures. Set `MATERIAL_OUTPUT` to an alternate directory for independent output.

```sh
npm ci --prefix scripts/scans
node scripts/scans/garden.mjs --check
node scripts/test-vegetation.mjs
node scripts/test-survey-route.mjs
node scripts/study-garden.mjs --baseline
node scripts/study-garden.mjs
node scripts/study-garden.mjs --plate
.venv/bin/python scripts/check-garden.py
node scripts/bench-garden.mjs
```

The capture and timing comparisons require Git object `36d8c36` for the previous three garden modules and two textures. Each capture starts a temporary Vite server, visits the seven cameras in sequence and writes local PNGs into `.cache/garden/review`. The plate option combines the five comparison crops. The read-only crop check also accepts `--nandi PATH` and `--sarpa PATH` for separately held references from the two source links. The project distributes no copies of those photographs.
