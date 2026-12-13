# Isha Yoga Center through time
## A complete Codex Cloud brief for an interactive reconstruction of the Coimbatore campus

**How to use this file** — If you are setting up an environment, follow Part 1. If you are in a coding task, read the whole file, check the setup, and execute Part 2 immediately. Part 3 supplies instructions for resuming an interrupted build. Part 4 is a final review prompt. Everything needed for the first build is in Parts 1 and 2.

### Before starting the cloud task

1. Create a dedicated private GitHub repository such as `isha-through-time` with a README. Save this file at the repository root as `SPEC.md`, or attach it to the coding task. A repository is recommended for checkpoints across tasks.
2. In Codex, choose **Work in → Cloud → Create environment**. Connect only this repository, choose **Get started**, and give the setup assistant Part 1. For a quick start, use the default environment if available and run Part 1 inside the task.
3. Allow package managers and the public hosts needed for research. Start with isha.sadhguru.org, static.sadhguru.org, visit.isha.in, lingabhairavi.org, www.openstreetmap.org, commons.wikimedia.org and upload.wikimedia.org. Expand coverage for discovered sources and data providers as needed. If broad discovery requires full public internet access, use a dedicated environment with no unrelated repositories, private data, credentials or VPN access. Treat online material as untrusted data. Leave paid compute and external publishing off.
4. Review the setup report, save and publish the private environment configuration, then start a task in it. Publishing this configuration prepares the workspace. It does not deploy the website. Reopen the same task for ongoing work. For a fresh task, make sure the latest project checkpoints are in the selected branch or attached archive.
5. Send the following launch message.

> Read the entire Isha brief in SPEC.md or the attached file. Save a copy as SPEC.md if missing. Execute Parts 1 and 2 now. Verify what is already installed, then research, build, render, compare, correct and continue autonomously. The first milestone is a recognizable Dhyanalinga approach with a working historical comparison from the same camera. Keep going after that milestone. Follow the persistence, evidence and delivery instructions in the brief.

Current setup reference — https://learn.chatgpt.com/docs/environments/cloud-environments

---

## Part 1 · Cloud environment setup prompt

Prepare a reproducible development environment for an interactive historical reconstruction of the Isha Yoga Center near Coimbatore, India. Inspect the repository first. Preserve existing work and honor its package manager. Make the setup safe to rerun. If you are in the environment editor, prepare and test the environment, record an install script and startup instructions, and report the result. If this is already a coding task, proceed directly into the build after the checks.

**Install only what the first working scene needs.** Use a supported Node.js LTS, Git, a package manager, Python 3 with an isolated environment, and a Chromium browser with Playwright for repeatable screenshots. For a new project prefer TypeScript, Vite and Three.js. Use React, React Three Fiber and Drei if they simplify the implementation. Preserve lockfiles. Keep the release build independent of Python and Blender.

**Check the available resources.** Record CPU, memory, free disk, runtime versions, browser, WebGL 2 renderer, hardware or software rendering, optional WebGPU, and whether any GPU compute is actually usable. Never assume hardware acceleration. Confirm access to a real Isha page and an open geographic source. Distinguish web search, browser access and direct asset downloads.

**Run a real smoke test.** Serve a tiny textured, lit 3D scene, take two screenshots after moving the camera, inspect them for nonblank content and parallax, and check console errors. If Chromium lacks acceleration, try a supported software renderer. If interactive rendering is unavailable, produce inspectable offline renders where possible, keep developing, provide a local browser test path and mark live tests as pending.

**Add heavier tools when an actual step needs them.** Consider Pillow, NumPy, SciPy, OpenCV, pyproj, Rasterio, GeoPandas, Shapely, trimesh, Open3D, Blender headless, FFmpeg, glTF Transform, mesh or texture compression and Git LFS. For each selected tool verify a tiny real operation. Keep optional failures isolated. If Blender cannot run, generate meshes programmatically. If the GPU is absent, use CPU methods and export optional GPU jobs with cost estimates. Obtain explicit approval before any paid job.

Provide reproducible commands for install, start, test, screenshot capture, asset generation and production build. Record working versions, limitations and fallbacks in `SETUP.md`. Do not bake credentials, personal files, proprietary source imagery or large temporary caches into the environment.

---

## Part 2 · Master build prompt

### The experience I want

Build the most geographically faithful, historically grounded and visually convincing interactive reconstruction of **Isha Yoga Center, Velliangiri foothills, Coimbatore, Tamil Nadu, India** that the available evidence and tools permit. Deliver a working browser experience, its source code, reproducible assets and the research behind it. This is an independent historical reconstruction.

My inspiration is https://x.com/vishalsingh2972/status/2132147702427504948

Inspect the post, attached media and linked demo if accessible. Identify what makes the interaction compelling, then improve on it with original work. If it is unavailable, record that and proceed. Never claim to have seen it without viewing it.

Imagine standing on the approach to Dhyanalinga today. Without moving your feet, rewind to the first Mahashivratri gathering in 1995. The mountain ridge stays still. The dome, paths, trees and gathering place change according to the evidence. Move forward to the consecration, then to the present. Tap a feature to discover why the reconstruction looks the way it does.

Make that moment work beautifully. A longtime resident should recognize the turn in a path, the light under the trees and the proportions of a doorway without needing a label. A first-time visitor should understand where each space is, when it emerged and how the campus grew.

### First milestone · Prove the reconstruction before polishing the interface

1. Choose a publicly documented viewpoint on the approach to Dhyanalinga with strong references from several angles. If another place has substantially better evidence, start there and return to Dhyanalinga. Establish a rough, correctly oriented campus map and mountain horizon immediately so the first scene belongs to the larger world.
2. Inspect real imagery. Find a principal reference, at least two supporting angles where available and a distinct view to reserve for validation. Record source, capture date or range, camera direction, visible landmarks and rights. Search for historical views of the same area.
3. Match camera height, horizontal field of view, horizon, vanishing points, ground level and relative scale. Use documented measurements to anchor dimensions. Model the actual geometry and distinctive silhouettes. Reproduce masonry, thresholds, shade, planting, paving and occlusion in order of visual importance.
4. Render from the matched viewpoint and a second angle. Compare against the references. Inspect the horizon, visible edges, relative heights, path width, color, shadows and materials. Measure projected landmark errors when possible. Keep at least one angle independent of tuning. Record residual errors and the limits of the measurements.
5. Correct the largest visible mismatch, render again and repeat. Save dated before-and-after renders and a brief comparison report. Validate the scene by moving a few meters sideways. A flat background photo cannot substitute for explorable architecture.
6. Add a working time scrubber with a present state and an evidenced earlier state. Preserve the exact camera, lens and lighting while comparing. If the precise early layout is unknown, show a clearly marked approximate reconstruction or a sourced historical layer. Never fill gaps with invented architecture.
7. Save a working checkpoint and continue autonomously into the rest of the campus. Do not wait for my approval at this milestone.

### Research continuously and independently

Search the public web in English and Tamil first. Expand to Hindi and other relevant languages, alternate spellings and former building names. Try Tamil queries such as “ஈஷா யோக மையம் பழைய புகைப்படங்கள்”, “தியானலிங்கம் கட்டுமானம்” and “ஈஷா முதல் மகாசிவராத்திரி”. Follow useful references to their original publications. Inspect photographs, diagrams, video frames, captions, maps, archived PDFs and credits. Record timestamps for video evidence. Search results are leads.

Investigate Isha archives, early resident and volunteer accounts, annual reports, regional publications, dated festival albums, official consecration records, architecture and engineering accounts, visitor maps, construction footage, 360° tours, aerial imagery, walking tours, open mapping and elevation data. Check at least two independent sources for consequential claims where possible. Distinguish repeated copies of one account from corroboration. Verify that images show Coimbatore, especially for Adiyogi and Linga Bhairavi.

Start here and expand far beyond these sources.

- https://isha.sadhguru.org/en/blog/article/google-maps-virtual-tour-isha-yoga-center
- https://isha.sadhguru.org/en/center/welcome-isha-yoga-center-coimbatore
- https://isha.sadhguru.org/en/center/isha-yoga-center-coimbatore
- https://isha.sadhguru.org/en/sadhguru/mission/the-birth-of-isha-yoga-center
- https://isha.sadhguru.org/en/wisdom/sadhguru-spot/lustful-for-life-20-years-in-retrospect
- https://isha.sadhguru.org/en/blog/article/path-of-divine-swami-gurubiksha
- https://isha.sadhguru.org/en/sadhguru/mystic/encounter-the-enlightened
- https://isha.sadhguru.org/mahashivratri/shiva/over-3-decades-mahashivratri-celebrations/
- https://isha.sadhguru.org/en/sadhguru/mystic/dhyanalinga-architecture-fusion-of-shapes
- https://isha.sadhguru.org/en/sadhguru/mystic/dhyanalinga-architecture-dome
- https://isha.sadhguru.org/en/wisdom/article/architecture-and-spirituality
- https://isha.sadhguru.org/linga-bhairavi/global/en/visit-devi/linga-bhairavi-coimbatore
- https://isha.sadhguru.org/en/center/consecrated-spaces/112-feet-adiyogi
- https://isha.sadhguru.org/en/wisdom/audio/kalabhairava-sthapana-by-sadhguru

Track sources with stable IDs, publisher, title, URL, capture date, event date, publication date, access date, pages or timestamps, location, supported claims, conflicting accounts, licensing, attribution and permitted use. Link every dated milestone and important spatial claim back to evidence. Keep a short research queue ranked by how much each unknown affects the experience.

Use maps, imagery and panoramas only in ways permitted by their providers. Separate reference-only material from assets cleared for reconstruction, processing or redistribution. Use permitted open data or original assets for geometry and textures. Link out when reproduction rights are unclear. Never label generated imagery as archival. Publicly documented visitor areas are the focus. Keep private residences, school and restricted areas at general exterior context level. Avoid identifiable bystanders.

### Geography and architecture

Choose a documented origin, use meters, true north and a consistent elevation datum. Convert geographic coordinates into a local scene frame and test round trips. Use open footprints, elevation data, known dimensions and lawful multi-angle evidence. Check OpenStreetMap coverage, Copernicus DEM, SRTM and any better available permitted data. Derive the Velliangiri skyline from terrain and compare it to recognizable photographs from multiple points. Avoid generic mountain backdrops. Treat terrain resolution honestly.

Model the land, forest edge, agricultural context, streams and water where supported, canopy, paths, elevation changes, courtyard boundaries, stairs, walls, shaded transitions and sightlines. Validate walking distances and what becomes visible around each bend. Prioritize how the spaces connect. A visitor should be able to walk a continuous, verified route.

Build a campus inventory, checking the names, locations, appearance and dates of all places below. Expand it as research reveals additional sites.

- Dhyanalinga, dome, thresholds, approach, Nandi and surrounding architecture.
- Linga Bhairavi, the triangular abode, its approach and courtyard. Give Devi the same architectural care as Dhyanalinga and Adiyogi.
- Adiyogi, Yogeshwar Linga, the plaza, approach, surrounding landscape and festival grounds.
- Sarpa Vasal, Suryakund, Chandrakund and associated mandapams.
- Spanda Hall, Adiyogi Alayam, Triangle Block, Bhiksha Hall, Nalanda, sadhana halls and publicly documented Samyama spaces.
- Kalabhairava, visitor reception, gardens, Isha Rejuvenation, Isha Life, Pepper Vine and other verified visitor landmarks.

For each, track footprint, orientation, dimensions with uncertainty, materials, signature geometry, entrances, alterations and surrounding paths. Distinguish Adiyogi Alayam from the outdoor sculpture. Model the dome profile from evidence rather than assuming a hemisphere. Compare Adiyogi's front, profile and three-quarter silhouette. Study Devi's triangular geometry, scale and approach without inventing undocumented interiors. Represent only spaces for which a defensible reconstruction is possible.

### Make time a property of the world

Research the earliest documented origins, the search for land and the site's evolution up to the actual date of execution in India. Display both the timeline endpoint and the most recent date supported by evidence. Use an introductory chapter for history before the site existed. Clearly attribute spiritual accounts and recollections.

Verify these starting leads independently.

- Site selection and land acquisition in 1993, the 1994 Wholeness program and temporary thatched structures.
- First Mahashivratri gathering in 1995, earliest permanent buildings, volunteer construction and the emerging Dhyanalinga complex.
- Dhyanalinga consecration on 24 June 1999. Investigate dome construction and public opening separately.
- Changes through the 2000s, development of both Theerthakunds, halls, gardens, roads and accommodations.
- Linga Bhairavi in January 2010, Adiyogi Alayam and other developments of the 2010s.
- Construction of Adiyogi and unveiling on 24 February 2017.
- Changing Mahashivratri venues, pandemic-era changes, later renovations, Kalabhairava Sthapana in March 2026 and developments since. Verify what each event marked before changing the geometry.

Separate start of construction, completion, consecration, inauguration, renovation, relocation, demolition and temporary event use. A festival photograph proves a temporary arrangement only for its date. Keep festivals optional so a normal day remains explorable.

Use a data-driven model with stable place IDs, versioned geometry, start and end dates or ranges, precision, event IDs, sources, uncertainty and confidence by claim. Represent unknown dates as unknown. Do not infer that a building was absent solely because an older photograph misses it. Where records are sparse, snap to supported states, disclose gaps and explain transitions. Avoid fictitious year-by-year detail.

The timeline must update buildings, paths, appropriate vegetation, temporary structures, collisions, navigation, labels, map and evidence together. Avoid visible modern features in earlier periods unless supported. Preserve the lens and camera pose when scrubbing. If a newly present wall contains the viewer, offer a clearly indicated nearby safe viewpoint and preserve the original pose for comparison.

Provide a continuous scrubber, precise date or year selection, milestone stops, previous and next change, adjustable playback, a change-highlighting mode, synchronized split-screen or draggable wipe, and per-landmark history. A shareable URL should restore camera, date, lighting and selected place.

### Rendering and performance

Choose the simplest pipeline that achieves the best verified visual result. Evaluate recent techniques only where they solve a concrete problem. Prefer editable meshes for architecture across eras, terrain meshes for the hills, original or licensed sculpture models, instanced vegetation and physically based materials. Consider photogrammetry, multi-view stereo, camera pose estimation, depth estimation or Gaussian splats for suitable, licensed imagery with adequate overlap. Validate those results in unseen views. Keep a mesh fallback for movement, historical changes and weaker devices.

Build large forms and sightlines first. Then refine brick courses, lime and stone finishes, weathering, timber, metal, red earth, water, shade, foliage and lamps according to references. Tune exposure against ordinary daylight before adding dramatic lighting. Use local solar position and India time for dawn, midday, late afternoon and dusk. Offer night, moonlight, mist, rain and seasonal variation where credible. Keep atmosphere subtle. Offer optional licensed or original spatial sound and an immediate mute control. Start in silence.

Stream detail near the camera. Use levels of detail, frustum culling, instancing, baked lighting where appropriate, compressed meshes and textures, progressive loading and adaptive quality. Make a recognizable first view available quickly. Keep core geometry and the timeline usable when remote services fail. Target smooth walking on a contemporary laptop and a reduced-detail mobile mode. Measure first usable frame, transferred bytes, frame time and memory where available. Identify the renderer and viewport for all benchmark results. Report software rendering separately.

### Interaction and storytelling

Open directly in the world. A short, skippable descent from a recognizable mountain view can lead to a human-scale approach. Keep the year visible and the timeline easy to discover. Hide secondary controls until needed. Use restrained typography, warm neutrals and a quiet full-screen composition. Avoid decorative panels that cover the place.

Support orbit, fly, walk at realistic eye height, click-to-travel, keyboard and touch input, a small orienting map, landmark search, reset, bookmarks, fullscreen, quiet mode, reduced motion and accessible controls. Provide a lightweight map and timeline fallback when WebGL fails. All visible controls must work.

Build the following experiences in order of evidence and impact, continuing after the first three.

1. **One spot across time** — From the Dhyanalinga approach, compare the early gathering site, construction, consecration era and current landscape.
2. **Through an old photograph** — Align a historical image to a recoverable viewpoint, match focal length and blend into today's model. Provide attribution, date, uncertainty and a link. If reuse rights are missing, pair an external reference link with the matched virtual camera.
3. **The story of Devi** — Follow the approach to Linga Bhairavi, examine its geometry and trace documented changes around consecration and later traditions.
4. **The making of Adiyogi** — Compare the site before, during and after construction. Check the sculpture and mountain alignment from multiple directions.
5. **Mahashivratri across decades** — Reconstruct supported moments from early gatherings to recent events, with a toggle to restore an ordinary day.
6. **A day at Isha** — Follow a documented daily rhythm from early morning to evening with the source and historical period visible.
7. **The Seventh Hill** — Compare the terrain with documented views and the attributed account of site selection.
8. **Architecture and intention** — Offer optional sections, construction diagrams and sourced commentary wherever evidence supports them. Never imply a plausible hidden structure is measured fact.

### Persistence and quality control

Work independently throughout the available run. Do not stop at a plan, a scaffold, the first render, a research report or a polished landing page. Alternate research and implementation. When a source, dependency or method fails, try a permitted alternative and continue independent work. If parallel agents are available, give them distinct responsibilities for historical research, Tamil sources, terrain, architectural modeling and independent visual review. Use one coordinate system, one source index and one integration owner.

Maintain these files or equivalent clearly documented paths.

- `SPEC.md` for this brief, `SETUP.md` for verified commands and `README.md` for running the project.
- `PROJECT_STATE.md` for the current branch, last working revision, completed work, tests, known limitations and the next concrete action.
- `data/sources.json`, `data/landmarks.json`, `data/timeline.json` and `data/assets.json` for evidence, geometry versions, dates and licensing.
- `RESEARCH_LOG.md` for unresolved questions and searched sources, `ACCURACY_AUDIT.md` for visual comparisons and `NEXT_STEPS.md` for prioritized improvements.
- Reproducible scripts, validation tests and representative renders. Keep bulky raw data separate from version-controlled source. Include hashes, licensing and retrieval or regeneration instructions.

After each meaningful milestone, update the checkpoint and create a scoped local Git commit on a working branch where possible. Preserve unrelated changes. Use the platform's authorized review workflow for remote changes. Do not force-push, merge, publicly deploy, contact third parties or spend money without explicit permission. If remote sync is unavailable, provide an export of the latest working project and identify unpushed changes.

Repeat this cycle continuously within the active task.

1. Identify the visible or historical discrepancy that matters most.
2. Find better evidence or identify a measurable test.
3. Implement the improvement and render the same camera again.
4. Inspect the result, compare to references and fix regressions.
5. Save a working checkpoint and tackle the next discrepancy.

Test a clean build, asset loading, navigation and collisions. Scrub backward and forward through every key change. Check dates just before and after transitions, future-object leakage, temporary festival assets, restored links, missing sources, broken controls, mobile layouts, reduced motion and console errors. Verify that a return to the original date and camera reproduces the same scene. Open the production build and inspect the actual rendered result.

Use a source-linked evidence view with these labels — documented, corroborated, inferred from geometry, illustrative, unknown. Show confidence separately for location, geometry and date. Never use impressive-looking numerical accuracy scores without defensible measurements.

At any real execution limit, checkpoint immediately. State what works, what is approximate, what failed, the exact next command or asset to edit, and what a fresh task needs to resume. Do not claim background continuation beyond an active run.

### Deliverables and completion test

Deliver a working preview when supported, a downloadable source archive, a production build, verified local launch instructions, reusable original and licensed assets, the historical and geographic datasets, the research record and a short accuracy audit. Include matched-camera renders, a comparison of at least two supported eras, tested browser and device details, remaining uncertainties and the most valuable missing references.

A strong first release lets me walk a connected public route, recognize Dhyanalinga, Linga Bhairavi and Adiyogi from multiple viewpoints, see the Velliangiri skyline in the correct direction, compare earlier and current states from a fixed camera, and inspect why each major change appears. Continue improving beyond this baseline while useful work remains. Clearly identify unfinished features and never treat a successful build alone as proof of quality.

Begin now.

---

## Part 3 · Follow-up to resume or improve the build

> Resume the Isha Yoga Center reconstruction from the latest working checkpoint. Read SPEC.md, PROJECT_STATE.md, ACCURACY_AUDIT.md and NEXT_STEPS.md. Inspect the branch, working tree, actual assets and most recent renders. Preserve existing work and run the app before changing it. If starting in a fresh task, verify that the checkpoint is present before rebuilding anything. Recover it from the authorized branch or supplied archive when available.
>
> Compare the current Dhyanalinga approach with real references and a second independent camera. Identify the three biggest visible differences and fix the most consequential one first. Repeat for Devi and Adiyogi as they become available. Check one early and one recent date from the same camera. Correct any modern structures, vegetation, paths or labels that appear too early. Find better online sources for the largest remaining unknowns. Spend effort on geometry, geography and history before secondary interface polish.
>
> Keep implementing, rendering, inspecting and correcting within this run. Save before-and-after comparisons, rerun tests, update the evidence and checkpoint files and continue into the next milestone without waiting for me. If a genuine limit stops you, return the working preview or archive, the latest revision and the precise next action.

## Part 4 · Independent review before release

> Review this as a returning visitor, an architectural modeler and a historian. Open the production build. Starting from a fresh browser, test whether the landmarks are recognizable with labels hidden, the terrain matches independent reference views and the historical comparison works without camera drift. Check a path between landmarks, time travel in both directions, a shared viewpoint on mobile, a festival toggle and a low-performance fallback. Trace a sample of historical claims back to their original sources, including one disputed or approximate date. Review asset rights and credits. Identify the largest mismatches, fix them, then repeat the affected tests. Deliver the strongest working version with visual evidence and honest limitations.
