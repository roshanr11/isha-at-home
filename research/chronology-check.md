# Checking dates against the landscape

The original 1995 view at camera 6 read “Adiyogi” alongside “1995 gathering”. The gathering site is unknown. The 2017 Dhyanalinga view carried the title of the Adiyogi unveiling. Both captions followed events or names outside the selected place and date.

The viewer now takes each place’s caption from its own [represented layers](../data/versions.json). Before a site has a model, its caption identifies the foothills and flags the unknown layout. The map limits markers to represented landmarks. A separate list lets visitors search by present-day name while retaining their date. An empty site indicates a gap in the reconstruction.

| Date | Interpretation |
| --- | --- |
| 1995 | Illustrative landscape. The optional festival notice explicitly leaves the location unverified. A year-only link selects 1 January as an annual chapter. |
| 1996 through 23 June 1999 | Illustrative carving study. The sculptors’ location and working dates are unresolved. |
| 24 June and 23 November 1999 | Central form, then a provisional dome at the public opening. Same-year comparisons give the day and month on each side. |
| 1 March 2018 | The earliest archive examined that describes the gallery, reliefs and entrance pillar. The colonnade and paving use later photographs. |
| 14 December 2026 | Present composite. The map draws two pond outlines and eight routes. All ten September timetable stops switch to this landscape, with September solar settings. |

In [TamilRing58M](https://github.com/ajithalbus/TamilCorpus/tree/c92f371464e028cd43ddad87b8de74180bb224a4/files), line 112488 describes a single-stone interfaith pillar. Line 112489 places six wall reliefs in the outer hall, three per side. Line 299635 locates the Sarva Dharma Stambha at the entrance. The archive date supplies an upper bound for the written account. The sources leave the construction dates open. The threshold and axial photographs were archived by January 2024 and July 2025 respectively. See the [source records](../data/dhyanalinga-sources.json) and [retrieval notes](history.md).

Run `node scripts/test-chronology.mjs` for the 390 × 844 Chromium map checks, or set `SITE` to a running preview URL ending in a slash. The checks cover the visible captions, dates, map geometry, navigation by current names, daily stops and camera continuity. The map test skips WebGL. Use `npm test` after a build for the rendered layers. Use `python3 scripts/check-history.py --archives DIRECTORY` with the local archive files to check the three Tamil passages and their source digests.
