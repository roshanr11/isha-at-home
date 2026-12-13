# Checkpoint · 14 December 2026 IST

**Local branch** `work`. The final tested scene revision is `097c5d5`. The subsequent review commit adds documentation, render checksums, browser evidence and the release script. The delivered archive revision is recorded in `release/revision.txt` and can be checked with `git rev-parse HEAD`. All commits are local. Nothing has been pushed, merged or published.

## Restore and start

If the checkout is missing, extract `isha-source.zip` into an empty folder or use the complete local history with the following commands.

```sh
git clone --branch work checkpoints.bundle isha-at-home
cd isha-at-home
npm ci --cache=/tmp/npm-cache --no-audit --no-fund
npm run verify
npm run portable
npm test
npm run preview -- --host 0.0.0.0 --port 4173 --strictPort
```

For an already restored checkout, begin with `git status -sb` and skip the clone. Source zip users can run the project without Git. The bundle includes history and points its clone remote at the bundle file. It does not configure GitHub. See [setup](SETUP.md) for system browser selection, the one-document viewer, Python authoring and test commands.

The cloud setup draft contains npm installation, startup instructions and proposed research hosts. These settings require publication for future instances. The current instance retained its restricted network and SSH-only portal. The remote repository was initially empty. Keep the source archive or bundle available for a fresh task.

## Completed and checked

- A photograph-informed approach, lateral move, second threshold camera, versioned visibility and collisions, mouse and touch navigation, a map, field notes, historical chapters, a dated schedule, ordinary and festival states, seasonal light, weather and original optional sound.
- Original procedural architecture and sculpture, a modified Copernicus terrain surface, planted context, a current-only tree layer, a nearby reflective pond surface and a CPU-baked occlusion and illumination atlas. The two [Cycles views](research/cycles.md) use exported triangles. They are offline comparisons.
- 27 inventory entries, 19 viewpoints, eight connected paths, 14 historical events plus present, eight model states, ten schedule stops and 57 indexed records including leads. The detailed [research log](RESEARCH_LOG.md) and [accuracy audit](ACCURACY_AUDIT.md) identify sources and uncertainties.
- Clean npm installation, TypeScript production build and exact-match standalone document from a fresh extraction. The principal browser test went backward and forward through 30 timeline selections. The isolated document test passed after the server response with further networking disabled. The remaining suites checked map fallback, portrait and landscape touch, motion reduction, source links, audio toggles, travel, rain, solar month, orbit, flight, daily stops, camera matching, geometry and route connectivity. Scripted history replay matched the downloaded Tamil passages, four Coimbatore rows, transcript and channel metadata. See [performance data](research/benchmark.json).

## Unfinished and next action

The first release is limited by evidence. Missing items include a licensed early photograph at the same camera, independent as-built sections, a calibrated Devi exterior, verified construction stages for Adiyogi, surveyed site grades and routes, both tanks' chronology, detailed festival footprints and georeferenced visits to the remaining notes-only locations. Seven entries lack even a defensible point. No personal or restricted spaces were reconstructed. The model keeps the distant landscape stable and omits unsupported earlier context. CPU software rendering is slow. Actual mobile and laptop GPU performance is unknown.

The primary-source and web-search domains remained blocked despite retries. The Modal onboarding skill could not run in this host. No paid jobs ran. A further pass needs primary access or authorized reference uploads. The most valuable input is a dated oblique of the Dhyanalinga approach showing the stone arch, roof returns and ground. Start with `node scripts/cycles/export.mjs && node scripts/cycles/measure.mjs`, then compare the two fixed views with that new evidence before editing `src/dhyanalinga.ts`. Follow [the prioritized queue](NEXT_STEPS.md).

After a reviewed change run `npm run manifest`, commit the reviewed files and use `sh scripts/release.sh` on a clean branch. It creates the HTML, production zip, source zip, restorable Git bundle, revision and SHA-256 list under the ignored `release/` directory.
