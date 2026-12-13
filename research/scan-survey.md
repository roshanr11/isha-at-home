# Stone, paving and lime finishes at Dhyanalinga

Material study for the approach and threshold, 14 December 2026 IST. The initial visual comparison used revision `a26948a`. The [night approach](dhyanalinga.md) shows large areas of continuous paving, faint internal grain in the posts, and darker rough stone at the sides of the entrance. In the [closer photograph](../data/dhyanalinga-sources.json) the raking light picks out individual, irregular faces inside the doorway. The photos do not establish the mineral species or an unlit colour.

**First choices.** Use Charlotte Baglioni’s *Granite Tile* for the muted, directional grey grain of an individual dressed slab. For the more fractured returns try a single face of Rob Tuytel’s *Sandstone Blocks 05*. Keep the joints in the mesh. A hard sun or grazing lamp is the most informative way to test the normals. For the broad central paving, test the continuous *Rock Surface* at restrained strength before imposing a new grid of joints. Use *Red Plaster Weathered* for colour variation on a wall, with the much subtler colour field of *Clay Plaster* as the control.

These are reusable samples of surfaces elsewhere. **None is a scan of Isha.** The maps are processed PBR assets. No raw exposure set, physical stone sample from the site or surveyed scale for its paving was obtained. Sources listed here are candidates. The [asset inventory](../data/assets.json) identifies delivered files.

## Verified licence and provenance

- Poly Haven’s own [English licence text](https://github.com/Poly-Haven/polyhaven.com/blob/f8edb680ff82bade8b80f5da859ddbe397b4e159/public/locales/en/license.json#L8-L14) assigns the assets to CC0 and permits sharing, commercial use and redistribution. Its [API terms, section 2.5](https://github.com/Poly-Haven/Public-API/blob/a9237895924ecef0bc4eb4412e44d8571ef27330/ToS.md) distinguish locally held assets from the live API service. This study uses archived asset bytes. It makes no live API calls in the application. The licence is [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). Keep author credit as provenance.
- The public [studio workflow overview](https://github.com/Poly-Haven/polyhaven.com/blob/f8edb680ff82bade8b80f5da859ddbe397b4e159/components/Courses/Photogrammetry.tsx#L105-L118) describes photographing surfaces, RAW colour calibration, reconstruction, baking, tiling and production of roughness and normal maps. This establishes a production method used by the library. Individual source records rarely document how each channel was derived. In particular, a roughness map is not proof of laboratory reflectance measurement.
- The environment refused direct connections to the Poly Haven website, API and downloads, ambientCG, CGBookcase and ShareTextures. Public GitHub repositories of the publisher and third parties were accessible. The downloaded records were checked against their pinned Git blobs. Source-page links below identify the original assets. The directly inspected records are linked separately. Only the identified CC0 maps are candidates for reuse. No licence is inferred for other files in those repositories or for the Isha photographs.

### Which archive supports each attribution?

| Material | Evidence checked |
| --- | --- |
| Granite Tile | [Artist, dimensions and description](https://github.com/Leon2k909/hc1/blob/9b9248b4a3ca927ca20a821db4c8f39422776714/Sources/Veridant/pool-coping-v3/info.json), [original 1K filenames, URLs and MD5](https://github.com/tukehub/vortex/blob/68dfefaeae65ab1c371a5787cb91ebd9ba4a5e22/tools/cc0_assets.lock.json#L567-L596) and [2K diffuse licence and hash record](https://github.com/dianbrown/blender-material-classification/blob/bb3366b1135a15f7dbe64da61571dcebaa4a861a/metadata/v3/license_evidence/stone_14.json). The 2K diffuse SHA-256 is `758f9b1cdce11bc6f6a805cdea18fb789639befe40608020ab6087c5c1cba1e5` in three copies. The 2K JPEG normal is byte-identical in [two](https://github.com/Calinou/godot-palace-2000/tree/38c70e7b87c696b4fa30aa76b7b8c9036bbd11e3/polyhaven) [archives](https://github.com/ogarridojimenez/Cocina3D/tree/c65fafb6c0246dcb05c8044e639c96521f34c120/public/textures/materials/granite). The 1K diffuse and normal agree with the MD5 record. |
| Granite Tile 04 | [Amal Kumar’s attribution and 2 m extent](https://github.com/ankitlinkesh/costa-marina/blob/a2973db3566f47952eec0ac2def287987e87b477/Game/Art/NapierMarina/textures/granite_tile_04/_info.json), [mirror credit](https://github.com/tukehub/vortex/blob/68dfefaeae65ab1c371a5787cb91ebd9ba4a5e22/godot/assets/CREDITS.txt) and [independent original digest](https://github.com/caiooliveirac/jogo-idiomas/blob/fb3915f672711b3783fd848af41c42d37b153d2d/public/texturas/CREDITOS.md). The archived diffuse matches the original 918,404-byte file. |
| Worn Tile Floor | [Publisher and map names](https://github.com/xssl9/ZERO_FRAME/blob/7bd7b71b767feeda37ab9e07cb5c5fcd7209cd1d/ASSET_CREDITS.md#L147-L161), [creator](https://github.com/PushForm/pushform-app/blob/70b9d00324799aac176ed052e795ccdb61c42a68/packages/commands/src/commands/material-textures/sources.json) and [2K source archive](https://github.com/MohiOnirban/underpass/blob/060ed4b3b64fdcc7d60b2bb59695b94131ae4971/tools/environment/sources.json). All three SHA-256 values also match [a second source register](https://github.com/subculture-collective/the-common-house/blob/e6d9526dcb18eddf907328de8e74a53a90f47fa9/docs/development/asset-provenance.json). |
| Rock Surface and Medieval Blocks 03 | [Woodland89 records](https://github.com/chobitsX/Twinverse/blob/8eea85f965115ab41f256b68cd62720650857d3b/assets/textures/woodland89/SOURCES.json#L121-L177) specify the artist, CC0, map URLs, dimensions and hashes for the first. [The quay stone record](https://github.com/WSINTRA/chore-a-gry/blob/fd90692f342c80217c5c0ac78e17be91493333ae/assets/textures/quay_granite/source.json) identifies the second as Rob Tuytel’s blocks despite the local folder name. |
| Sandstone Blocks 05 | [Publisher record and five original map hashes](https://github.com/blue45f/toonstudio/blob/c9b018fdc3f9e673998e93ea1c9c2e3adf816979/apps/web/public/assets/studio/cc0-20260906/assets/polyhaven-sandstone-blocks-05/SOURCE.json) preserved in a third-party archive. Diffuse, OpenGL normal, roughness, AO and displacement all match. The [three primary files](https://github.com/berkdemirokk/midnight-syndicate/tree/2aaee500f11faccff7808552e2190f8adc31a544/game/assets/textures/cc0/sandstone_blocks_05) include the original JPEG diffuse. |
| Other stone, masonry and plaster | [Credits, CC0 claims and source URLs](https://github.com/berkdemirokk/midnight-syndicate/blob/2aaee500f11faccff7808552e2190f8adc31a544/THIRD_PARTY_LICENSES.md) and [map records](https://github.com/berkdemirokk/midnight-syndicate/blob/2aaee500f11faccff7808552e2190f8adc31a544/tools/cc0_assets.json). Diffuse, OpenGL normal and roughness MD5 values match for Granite Tile 03, Brick Wall 006, Dark Brick Wall, Clay Plaster, Large Sandstone Blocks 01 and Sandstone Blocks 08. The [two continuous weathering sets](https://github.com/berkdemirokk/midnight-syndicate/tree/2aaee500f11faccff7808552e2190f8adc31a544/assets_src/third_party/facade_photo_cc0) have original filenames and explicit scan credits in the licence list. [Brick Wall 006 metadata](https://github.com/Leon2k909/hc1/blob/9b9248b4a3ca927ca20a821db4c8f39422776714/output/railhead/signal_box_reference/surface-info.json) confirms 3 m. |

## Surface comparisons

The table uses native map pixels and the full square patch, including grout. Y is mean linear luminance after sRGB decoding of the diffuse JPEG, with weights 0.2126, 0.7152 and 0.0722. Roughness is the median of the linear green channel. Normal tilt is the median and 95th percentile in degrees, computed as `atan2(hypot(nx, ny), nz)` after decoding the normal components to −1…1. Source extent in metres refers to the full texture. Blank extents have insufficient evidence. These are measurements of the downloaded maps, subject to encoding and artist choices.

| Poly Haven asset | Creator | px | m | Y | Roughness | Tilt ° | Best use or limitation |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Granite Tile](https://polyhaven.com/a/granite_tile) | Charlotte Baglioni | 2048 | 2.30 | .077 | .53 | 1.9 / 5.1 | Five slabs across, about 46 cm each. Grey striations change direction at the joints. |
| [Granite Tile 04](https://polyhaven.com/a/granite_tile_04) | Amal Kumar | 1024 | 2 | .137 | .77 | 1.6 / 5.4 | Warmer, weathered paving with narrow joints. |
| [Worn Tile Floor](https://polyhaven.com/a/worn_tile_floor) | Dimitrios Savva | 2048 | | .065 | .57 | 2.0 / 6.8 | Deeply stained ceramic. Strong dark grout risks making the axial court read as a checkerboard. |
| [Rock Surface](https://polyhaven.com/a/rock_surface) | Amal Kumar | 1024 | 2 | .125 | .84 | 8.3 / 21.2 | Continuous brown-grey grain with local pale inclusions. Reduce relief for worn paving. |
| [Granite Tile 03](https://polyhaven.com/a/granite_tile_03) | Charlotte Baglioni | 1024 | | .111 | .90 | 2.6 / 7.6 | Dense mineral speckle and very matte finish. A possible secondary grain layer. |
| [Medieval Blocks 03](https://polyhaven.com/a/medieval_blocks_03) | Rob Tuytel | 1024 | 2 | .154 | .94 | 20.9 / 51.2 | Larger rectangular courses, chipped dark mortar. Avoid duplicating existing modeled joints. |
| [Sandstone Blocks 05](https://polyhaven.com/a/sandstone_blocks_05) | Rob Tuytel | 2048 | 3 | .365 | .82 | 26.2 / 49.4 | Best pronounced split faces. The warm, pale diffuse requires exposure review beneath a tungsten wash. |
| [Large Sandstone Blocks 01](https://polyhaven.com/a/large_sandstone_blocks_01) | Rob Tuytel | 1024 | 3 | .250 | .88 | 11.5 / 28.6 | Weathered yellow and brown slabs. Large stains make repeats apparent. |
| [Sandstone Blocks 08](https://polyhaven.com/a/sandstone_blocks_08) | Rob Tuytel | 1024 | | .300 | .50 | 4.8 / 6.4 | Pale, dressed ashlar with low relief. |
| [Brick Wall 006](https://polyhaven.com/a/brick_wall_006) | Jan Burghardt | 1024 | 3 | .237 | .79 | 10.0 / 40.4 | Chipped old red masonry, irregular, scratched mortar. Test isolated brick faces beneath the existing curved bed lines. |
| [Dark Brick Wall](https://polyhaven.com/a/dark_brick_wall) | Dario Barresi and Dimitrios Savva | 1024 | | .092 | .82 | 16.4 / 45.0 | Very dark units against wide light mortar, poor match for the dome’s tight courses. |
| [Clay Plaster](https://polyhaven.com/a/clay_plaster) | Amal Kumar | 1024 | | .112 | .92 | 4.1 / 10.2 | Most subdued large-scale colour. |
| [Red Plaster Weathered](https://polyhaven.com/a/red_plaster_weathered) | Amal Kumar | 1024 | | .168 | .85 | 1.3 / 3.7 | Soft vertical wear, best for warmth and staining around the relief walls. |
| [Worn Rock Natural 01](https://polyhaven.com/a/worn_rock_natural_01) | Dimitrios Savva and Rob Tuytel | 1024 | | .292 | .85 | 7.3 / 21.0 | Continuous ochre mineral field. More appropriate as surface detail than as evidence for the colour of local stone. |

A contact print from the source maps also showed why several plausible filenames are poor substitutes. *Stone Tiles 02* has polygonal flagstones with broad mortar, *Granite Wall* has narrow rounded courses, and *Monastery Stone Floor* is irregular patchwork. These would change the paving layout. The *Brass Diya Lantern* [record](https://github.com/blue45f/toonstudio/blob/c9b018fdc3f9e673998e93ea1c9c2e3adf816979/apps/web/public/assets/studio/cc0-20260906/assets/polyhaven-brass-diya-lantern/SOURCE.json) identifies a hanging glass lantern by Bhargav Kubal. It does not match the low exposed lamps in the chamber.

## Lessons from heritage capture

1. [Smithsonian Digitization Program Office, Cook](https://github.com/Smithsonian/dpo-cook/blob/cb7ac0b611b8301eb3f2558e93466bdd82aa65be/docs/content/tasks/photogrammetry-tex/index.md) projects photographs using saved camera positions. Its [BakeMaps procedure](https://github.com/Smithsonian/dpo-cook/blob/cb7ac0b611b8301eb3f2558e93466bdd82aa65be/docs/content/tasks/bake-maps/index.md) transfers details from a high-resolution master to a UV-mapped display mesh. The relevant separation here is between silhouette and course depth in geometry, and finer pores in the maps. The reconstruction has no licensed on-site camera set to project.
2. [Marc Walton, NU-ACCESS](https://github.com/NU-ACCESS/ImageJ-Photometric-Stereo-Tools/blob/27e0b64a4d350831fbfd4965e99fe63f222dcab5/README.md) documents surface-normal recovery, gradient integration and directional relighting. [Hüseyin Erdoğan, University of Bologna](https://github.com/e-huseyin/rupemagnaviewer/blob/1ff57d76eae5875097182f2b2e20413acee85572/README.md) describes 11 field datasets for the Rupe Magna rock carvings, captured under 48 light positions in September 2025. Its CC BY 4.0 datasets remain outside this project. For the modeled reliefs, check the same depth under light from both sides. Fixed bright edges or immobile dark creases can indicate lighting baked into the colour channel.
3. [Xavier Aure Calvet, Chatrapathi Akula and Kyle Hirani’s method as summarized by the implementation](https://github.com/XaviAure/photogrammetry-rti-blend/blob/0fbee42bf5ca82e30d079ef1ef7d05919d1653fa/README.md) separates low-frequency form from high-frequency normal details. For a simulated post, preserve the modeled broad plane and bevels. Add the small-scale grain once, attenuating map relief if it already exists in displacement. No code from that implementation was used.

### Rendering checks

- [Khronos glTF material conventions](https://github.com/KhronosGroup/glTF/blob/5fee79829eb718a9a62c5913de82ef0b02f81f05/specification/2.0/Specification.adoc#L2711-L2737) distinguish sRGB colour from linear data. Decode colour once. Use non-colour data for OpenGL normals, roughness, AO and displacement. On an ARM image use red for occlusion, green for roughness, blue for metallic. [Occlusion affects indirect light](https://github.com/KhronosGroup/glTF/blob/5fee79829eb718a9a62c5913de82ef0b02f81f05/specification/2.0/Specification.adoc#L2858-L2890). A separate visibility bake may already include the same occlusion.
- Select the same crop, rotation and scale for all maps of a stone. For hand-rotated UVs rotate the tangent basis consistently. Avoid darkening the pale pillar face twice by applying a dark tint over a dark measured albedo. Compare in linear daylight before adjusting the night lights.
- At 2048², three uncompressed RGBA maps with full mip chains use about 64 MiB of texture memory. A 1024² trio takes about 16 MiB. For a detail visible in only a few tens of pixels, inspect the actual camera under motion before retaining 2K. Avoid chroma subsampling on tangent data where practical.

## Reproduce the archive check

Run the following Python block from the project root. It retrieves only missing files with curl, keeps them in the ignored `.cache/scans/repos` tree and checks each set. A group digest is SHA-256 of the concatenated **binary** SHA-256 digests of the files in listed order. The first three files are colour, OpenGL tangent normal and roughness or packed ARM. Optional files include AO or displacement. Both a fresh download and a second run using the local cache verified successfully. A script saved outside the repository can also take selected set keys as arguments.

```python
import hashlib, pathlib, subprocess, sys

cache = pathlib.Path('.cache/scans/repos')
repos = {
    'A': ('Calinou/godot-palace-2000', '38c70e7b87c696b4fa30aa76b7b8c9036bbd11e3'),
    'B': ('chris4life84/modulkonfigurator', 'fd197df9c41c4aa7b911dde9d33e168b5c8954c6'),
    'C': ('marcusforster13/ciep', '36966dc414a585b32e1c87718d386b6fa3f4b20a'),
    'D': ('tukehub/vortex', '68dfefaeae65ab1c371a5787cb91ebd9ba4a5e22'),
    'E': ('xssl9/ZERO_FRAME', '7bd7b71b767feeda37ab9e07cb5c5fcd7209cd1d'),
    'F': ('WSINTRA/chore-a-gry', 'fd90692f342c80217c5c0ac78e17be91493333ae'),
    'G': ('chobitsX/Twinverse', '8eea85f965115ab41f256b68cd62720650857d3b'),
    'H': ('berkdemirokk/midnight-syndicate', '2aaee500f11faccff7808552e2190f8adc31a544'),
    'I': ('blue45f/toonstudio', 'c9b018fdc3f9e673998e93ea1c9c2e3adf816979'),
}
maps = {
    'granite_tile': ('276d805943457da730138cf7ae81b2a59abb4a86ffe43513324cfc72c3887e18', [
        ('A', 'polyhaven',
         'granite_tile_diff_2k.jpg granite_tile_nor_gl_2k.jpg granite_tile_arm_2k.jpg'),
        ('B', 'public/textures/pbr/granite',
         'granite_tile_disp_2k.png'),
    ]),
    'granite_tile_1k': ('2422f8572c204f65c3f4c45c042022d1aa29942bc4c2e22ceb3573601e7c7b2c', [
        ('C', '04_ThreeJS/texturas_cc0/granilite',
         'granite_tile_diff_1k.jpg granite_tile_nor_gl_1k.jpg granite_tile_rough_1k.jpg granite_tile_disp_1k.png'),
    ]),
    'granite_tile_04': ('42aa702e8083c6054f7b88d29a81f2ef92a391e19243197203fd4ccd9e850d75', [
        ('D', 'godot/assets/textures/skanderbeg_tiles',
         'skanderbeg_tiles_diff_1k.jpg skanderbeg_tiles_nor_gl_1k.jpg skanderbeg_tiles_rough_1k.jpg'),
    ]),
    'worn_tile_floor': ('8041471b958cb7b81a69848597753049681f5173753cadc58edf112becde9681', [
        ('E', 'assets/polyhaven/textures/worn_tile_floor',
         'worn_tile_floor_diff_2k.jpg worn_tile_floor_nor_gl_2k.jpg worn_tile_floor_arm_2k.jpg'),
    ]),
    'medieval_blocks_03': ('77861a62876f8f604a904070f2768284ce1620b116fc5a6a1528798790d5293e', [
        ('F', 'assets/textures/quay_granite',
         'color.jpg normal.jpg rough.jpg ao.jpg'),
    ]),
    'rock_surface': ('b40b55b95e4b15a93e2d93b150bb866542e57b9a753fea32fa6e75f1caabc104', [
        ('G', 'assets/textures/woodland89',
         'rock_surface_diff_1k.jpg rock_surface_nor_gl_1k.jpg rock_surface_arm_1k.jpg'),
    ]),
    'granite_tile_03': ('078643d38356d87b88847b9582aa418f971f4803394cceca860031a743cc701f', [
        ('H', 'game/assets/textures/cc0/granite_tile_03',
         'basecolor.jpg normal.jpg roughness.jpg'),
    ]),
    'brick_wall_006': ('8b722b8b9f456a5ee2f4fe0068779abd1076d3cad61e0b5e73bdf97b129936de', [
        ('H', 'game/assets/textures/cc0/brick_wall_006',
         'basecolor.jpg normal.jpg roughness.jpg'),
    ]),
    'dark_brick_wall': ('c2e2a691df6b5f0d8f3d26473b462e766f42123e8436e405aff0567fe0c90e4c', [
        ('H', 'game/assets/textures/cc0/dark_brick_wall',
         'basecolor.jpg normal.jpg roughness.jpg'),
    ]),
    'clay_plaster': ('d7640d3b610e9494c72843fa8695a583241baf26d6692c7d7483c513c3dc655f', [
        ('H', 'game/assets/textures/cc0/clay_plaster',
         'basecolor.jpg normal.jpg roughness.jpg'),
    ]),
    'sandstone_blocks_05': ('a4cf9523362f2d523218fc6d3646eb2328fef71ea76586e1461770fe8c2ae8b2', [
        ('H', 'game/assets/textures/cc0/sandstone_blocks_05',
         'basecolor.jpg normal.jpg roughness.jpg'),
        ('I', 'apps/web/public/assets/studio/cc0-20260906/assets/polyhaven-sandstone-blocks-05',
         'sandstone_blocks_05_ao_2k.jpg sandstone_blocks_05_disp_2k.jpg'),
    ]),
    'large_sandstone_blocks_01': ('1cd787ec9c5f97ba3183ba9e24068e900db91ca1b8ab3cd16fb078a51f369e13', [
        ('H', 'game/assets/textures/cc0/large_sandstone_blocks_01',
         'basecolor.jpg normal.jpg roughness.jpg'),
    ]),
    'sandstone_blocks_08': ('2aa55a6f2098b1f277eca98cacce9f004aedc550d8ac1705fde5191cb52459a2', [
        ('H', 'game/assets/textures/cc0/sandstone_blocks_08',
         'basecolor.jpg normal.jpg roughness.jpg'),
    ]),
    'worn_rock_natural_01': ('9510bd9349488cd336140468883fe5e0c0b169b8fc5161b089964a0f43e8cf1c', [
        ('H', 'assets_src/third_party/facade_photo_cc0',
         'worn_rock_natural_01_diff_1k.jpg worn_rock_natural_01_nor_gl_1k.jpg worn_rock_natural_01_rough_1k.jpg'),
    ]),
    'red_plaster_weathered': ('2317d15213169767b9d42a60738f85081653d729ddf1c91f51b35fa7e29a4f38', [
        ('H', 'assets_src/third_party/facade_photo_cc0',
         'red_plaster_weathered_diff_1k.jpg red_plaster_weathered_nor_gl_1k.jpg red_plaster_weathered_rough_1k.jpg'),
    ]),
}

for slug in sys.argv[1:] or maps:
    expected, files = maps[slug]
    group = hashlib.sha256()
    for key, folder, names in files:
        repo, revision = repos[key]
        for name in names.split():
            path = cache / repo / folder / name
            if not path.is_file():
                path.parent.mkdir(parents=True, exist_ok=True)
                url = f'https://raw.githubusercontent.com/{repo}/{revision}/{folder}/{name}'
                content = subprocess.check_output(
                    ['curl', '-fsSL', '--max-time', '90', '--max-filesize', '15000000', url])
                path.write_bytes(content)
            group.update(hashlib.sha256(path.read_bytes()).digest())
    if group.hexdigest() != expected:
        sys.exit(f'{slug} failed verification. Inspect the cached files before use.')
    print(slug, 'verified')

```

## Shipped map processing

`npm ci --prefix scripts/scans` installs the optional CPU compiler separately from the runtime. `node scripts/scans/compile.mjs` validates every length and SHA-256 in [the input register](../scripts/scans/catalog.json), fetching only missing inputs. `node scripts/scans/compile.mjs --check` rebuilds in memory and compares output bytes. Use Node 24.22.3 and the recorded Sharp lockfile on Linux x64 for the same encoder. `MATERIAL_OUTPUT=.cache/scan-test` keeps experimental maps outside the build.

The texture pair has 1536 × 1536 samples. Each quarter contains a continuous patch or four individual stones. Coordinates are aligned between the colour and data maps. The 16-pixel borders wrap continuous surfaces and extend the edge of cut stones through four mip levels. The GLSL decoder uses linear unsigned tangent XY in red and green with roughness in blue, lossless WebP and no sRGB conversion on the data texture. The diffuse sheet is sRGB. Diffuse colour is normalized by approximate mean before tinting. Material selection and strength are interpretive.

The sandstone JPEG had a marked directional bias. Its mean X and Y on the test face near (860,460) were about 156/255. A power of 1.4 followed by normalizing the full vector centered both components to within one code before quantization. This is a correction inferred from the data, with no technical characterization of the original processing pipeline. The complete rock patch also supplies a neutral wear mask, retaining the legacy filename gneiss.webp so that existing solids and offline scripts use the replacement. The filename makes no claim about the stone species. The AI-generated gneiss master is present only in earlier revisions. The six illustrative reliefs are still generated.
