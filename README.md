# Isha Yoga Center through time

An independent, explorable reconstruction of the public campus in the Velliangiri foothills near Coimbatore. The first view looks along the Dhyanalinga colonnade. The year changes around one camera, so a column, roof or tree can be compared against a fixed ridge. The early landscape is illustrative.

[![The actual browser view along the Dhyanalinga colonnade](renders/registration/rake-aisle.png)](renders/registration/rake-aisle.png)

The [threshold lighting review](research/threshold-light.md) compares the current build with two photographs. The [camera study](research/registration.md) covers the night approach, a 1.9 m side step and a second lens at the arch. The source archive includes sixteen browser captures for eight comparisons. The [third photographic angle](research/oblique-search.md) tests the chamber from a lower, wider lens. Run `node scripts/before-after.mjs` to generate the offline divider in `release/Compare.html`. The independent [Cycles studies](research/cycles-detail.md) record two earlier camera fits and model revisions.

## Start locally

Use Node 24 and npm. From the project directory run

```sh
npm ci
npm run dev
```

Open the address printed by Vite. For a production preview run `npm run build` and `npm run preview`. [Setup and reproduction](SETUP.md) includes browser tests, a standalone HTML build, camera capture, mesh export, terrain generation and CPU path tracing.

## Try these views

1. Open **Light and atmosphere** and choose **Morning**. Press **Compare** to reveal 1995 on the left. Drag the seam. Use the year at bottom left to set either date. Both sides use the same lens, sun and eye point.
2. Choose **History** to step through the stone-working study, the June 1999 consecration and the November public opening. Click the place name for architectural notes, sources and the three camera matches. The linked photographs are undated.
3. Choose **Explore** to visit Linga Bhairavi, the ponds, the halls or the outdoor Adiyogi. In **Viewing controls** select another angle. Try **A day at Isha** under History to visit ten moments drawn from a September 2026 timetable.
4. In **Viewing controls** enable the festival layer and choose 24 February 2017 at Adiyogi. Compare the garland with an ordinary day. Other festival entries carry notes where staging remains unknown.

Drag or swipe to turn. Tap paving or open ground to move up to 18 m. Tap a building for its record. Use **WASD** or arrows to walk, **Shift** for speed, and **Q/E** for altitude in flight. Scroll or use the zoom buttons. **R** resets the camera, **M** opens the map, **H** hides or restores controls. Sound starts muted. One bookmark stays in this browser. Served URLs preserve the camera, mode, time, weather, place and comparison settings. Use `?map=1` for the map and timeline alone.

| Link suffix | Scene |
| --- | --- |
| `/?hour=9&compare=0.5&past=1995-01-01` | [One place across time](renders/realism/wipe.png) |
| `/?v=2` | [Through the stone arch](renders/realism/threshold.png) |
| `/?v=19&hour=20` | [Chamber lights](renders/realism/chamber.png) from an [undated photograph](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha2.jpg) |
| `/?v=0&hour=9&date=1999-11-23` | [Dome study at the public opening](renders/realism/opening-after.png) |
| `/?v=10&hour=9` | [Walk across the ponds](renders/realism/bridge.png) |
| `/?v=4&hour=9` | [Linga Bhairavi exterior study](renders/realism/devi.png) |
| `/?v=6&hour=10` | [Adiyogi in its landscape](renders/realism/adiyogi.png) |
| `/?v=18&hour=8` | [Velliangiri terrain study](renders/canopy/foothills-after.png) |

## Evidence and scope

The special chamber lighting is confined to the present study at night in camera 19. It depicts one undated arrangement. The low camera is an observation position in flight mode. Ordinary walking stops at the visitor threshold.

The timeline runs from 1993 to 14 December 2026 in India. The latest dated historical publication used is 25 November 2026. The endpoint combines observations from different dates. A blank site can indicate missing evidence. Undated present-day scenery appears only at the endpoint. The model is unsuitable for physical navigation.

The [source index](data/source-index.json) contains 66 entries, including 14 leads and one indirect account. The [chronology review](research/chronology-check.md) explains the changes between eras. Its editable registers are `data/sources.json` and `data/*-sources.json`. Place IDs connect [27 records](data/landmarks.json), [routes](data/routes.json), [14 events](data/timeline.json), [9 modeled states](data/versions.json) and [daily stops](data/daily.json). The [research log](RESEARCH_LOG.md) explains contradictions. See the [accuracy audit](ACCURACY_AUDIT.md) for camera measurements, the [checkpoint](PROJECT_STATE.md) and [next work](NEXT_STEPS.md).

The [axial](renders/cycles/detail/calibrated-axial-film.png) and [threshold](renders/cycles/detail/calibrated-portal-film.png) Cycles images use earlier exported geometry with offline lighting and lens treatment. Browser captures show the real-time result. All are generated reconstructions. Two AI-generated material masters supply stone and carving detail. Their patterns and poses are illustrative. The AI appearance study in the research archive is never displayed in the walk. No archival photographs, proprietary map images, recordings or bystander likenesses are included.

## Credits

[Asset register](data/assets.json) · [Render checksums](renders/index.json) · [Geographic provenance](research/geo.md) · [MIT notice for secondary map source](research/isha-tour-MIT.txt).

Map information © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived geographic database is provided under ODbL 1.0. Keep the attribution and database with distributed maps.

Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.

Three.js, Lucide, DM Sans and Libre Caslon Display notices accompany the production build. The original project materials are provided to the owner for further work. No general public licence for the entire project is assumed.
