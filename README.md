# Isha Yoga Center through time

An independent, explorable reconstruction of the public campus in the Velliangiri foothills near Coimbatore. The first view looks along the Dhyanalinga colonnade. The year changes around one camera, so a column, roof or tree can be compared against a fixed ridge. The early landscape is illustrative.

[![The actual browser view along the Dhyanalinga colonnade](renders/interface.png)](renders/interface.png)

## Start locally

Use Node 24 and npm. From the project directory run

```sh
npm ci
npm run dev
```

Open the address printed by Vite. For a production preview run `npm run build` and `npm run preview`. [Setup and reproduction](SETUP.md) includes browser tests, a standalone HTML build, camera capture, mesh export, terrain generation and CPU path tracing.

## Try these views

1. Open **Light and atmosphere** and choose **Morning**. Press **Compare** to reveal 1995 on the left. Drag the seam. Use the year at bottom left to set either date. Both sides use the same lens, sun and eye point.
2. Choose **History** to step through the stone-working study, the June 1999 consecration and the November public opening. Click the place name for architectural notes, sources and the two camera matches. The linked photographs are undated.
3. Choose **Explore** to visit Linga Bhairavi, the ponds, the halls or the outdoor Adiyogi. In **Viewing controls** select another angle. Try **A day at Isha** under History to visit ten moments drawn from a September 2026 timetable.
4. In **Viewing controls** enable the festival layer and choose 24 February 2017 at Adiyogi. Compare the garland with an ordinary day. Other festival entries carry notes where staging remains unknown.

Drag or swipe to turn. Tap paving or open ground to move up to 18 m. Tap a building for its record. Use **WASD** or arrows to walk, **Shift** for speed, and **Q/E** for altitude in flight. Scroll or use the zoom buttons. **R** resets the camera, **M** opens the map, **H** hides or restores controls. Sound starts muted. One bookmark stays in this browser. Served URLs preserve the camera, mode, time, weather, place and comparison settings. Use `?map=1` for the map and timeline alone.

| Link suffix | Scene |
| --- | --- |
| `/?hour=9&compare=0.5&past=1995-01-01` | [One place across time](renders/2026-12-14/compare-ui.png) |
| `/?v=2` | [Through the stone arch](renders/2026-12-14/threshold.png) |
| `/?v=4&hour=9` | [Linga Bhairavi exterior study](renders/2026-12-14/devi.png) |
| `/?v=6&hour=10` | [Adiyogi in its landscape](renders/2026-12-14/adiyogi.png) |
| `/?v=18&hour=8` | [Velliangiri terrain study](renders/2026-12-14/foothills.png) |

## Evidence and scope

The timeline runs from 1993 to 14 December 2026 in India. The latest dated historical publication used is 25 November 2026. The endpoint combines observations from different dates. A blank site can indicate missing evidence. Undated present-day scenery appears only at the endpoint. The model is unsuitable for physical navigation.

The [source index](data/source-index.json) includes both inspected evidence and unavailable leads. Its editable registers are `data/sources.json` and `data/*-sources.json`. Place IDs connect [27 records](data/landmarks.json), [routes](data/routes.json), [14 events](data/timeline.json), [8 modeled states](data/versions.json) and [daily stops](data/daily.json). The [research log](RESEARCH_LOG.md) explains contradictions. See the [accuracy audit](ACCURACY_AUDIT.md) for camera measurements, the [checkpoint](PROJECT_STATE.md) and [next work](NEXT_STEPS.md).

The [axial](renders/cycles/axial-film.png) and [threshold](renders/cycles/portal-film.png) Cycles images use the exported geometry with offline lighting and lens treatment. Browser captures show the real-time result. All are generated reconstructions. No archival photographs, proprietary map images, recordings or bystander likenesses are included.

## Credits

[Asset register](data/assets.json) · [Render checksums](renders/index.json) · [Geographic provenance](research/geo.md) · [MIT notice for secondary map source](research/isha-tour-MIT.txt).

Map information © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived geographic database is provided under ODbL 1.0. Keep the attribution and database with distributed maps.

Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.

Three.js, Lucide, DM Sans and Libre Caslon Display notices accompany the production build. The original project materials are provided to the owner for further work. No general public licence for the entire project is assumed.
