# A day at Isha

The [ten moments](../data/daily.json) follow a **September 2026** timetable in Indian Standard Time. They sample scheduled activities across several locations. A viewer may jump from the first dinner sitting to the evening projection ten minutes later. This sequence makes no claim that someone could finish the meal and cover that distance in time.

## Evidence

The primary record for this study is [Isha Day, 13 September 2026](https://github.com/aliscie2/isha-day/blob/7b2a5175ae4e0d1659de87313294bd33c15c2f0f/app.js#L1-L38), indexed as `isha-day-2026`. Its [HTML](https://github.com/aliscie2/isha-day/blob/7b2a5175ae4e0d1659de87313294bd33c15c2f0f/index.html) identifies the clock as Coimbatore time. The project specifies Asia/Kolkata. The Git commit date fixes the version inspected. Its author gives neither a date range of validity nor an official noticeboard photograph.

The exact times in the data are the times published in that version. Each entry links to its start time. Its `hour` represents decimal hours after midnight. Round `hour × 60` to the nearest whole minute for display.

| Observation | Independent check and limit |
| --- | --- |
| Dhyanalinga, 06:00–20:30 | The [September Sahayata record](https://github.com/srikanth-karamala/isha-sahayata/blob/ad0f0c4f98068b5f01fe4752cc68ed7bbe107bce/lib/ashram-knowledge.ts#L152-L173) gives the same opening and closing hours. It attributes the times to published information and cautions about seasonal changes. |
| Bhiksha Hall, first sittings at 09:50 and 18:50 | [Sahayata’s dining entry](https://github.com/srikanth-karamala/isha-sahayata/blob/ad0f0c4f98068b5f01fe4752cc68ed7bbe107bce/lib/ashram-knowledge.ts#L225-L237) independently lists all six sittings and records an on-site check on 20 September. The author leaves visitor eligibility open. |
| Guru Pooja, arati and Nada Aradhana | A [second project](https://github.com/srikanth-karamala/isha-sahayata/blob/ad0f0c4f98068b5f01fe4752cc68ed7bbe107bce/lib/ashram-knowledge.ts#L175-L184) names these activities without fixing times. Their clock times, Aumkar initiation and the Adiyogi projection window rely on Isha Day alone. |
| Kalabhairava, two different morning times | The [5 March announcement](https://github.com/kanthkaushikkrishna11/sadhguru-wisdom/blob/be223f43011da2d04d326570777b0dc4b85ebd8e/data/content.json#L11009-L11016) lists 06:00. Isha Day lists 06:30. The secondary sources agree about noon and 18:00. The March announcement appears separately on the history timeline. |

This study uses the model’s present-day view to illustrate daylight at each time. Building geometry, weather, attendance, performances and projected imagery have no independent observation attached to the selected hour. The schedule is unsuitable for planning a visit.

## Verification

Checked 14 December 2026 IST. The pinned JavaScript timetable has SHA-256 `ddf7fd6ed041fe45a65331ae0dc26c50d9e334d161bba027cd34e6c0663e4e28`. The Sahayata TypeScript file has SHA-256 `0b8c8a96a52f5eb445c14b098f311ee539ac64a02ada0743a7e32fcc09110544`. Read both as text. The app contains original summaries and a selection of factual times. No external JavaScript is executed by the reconstruction.
