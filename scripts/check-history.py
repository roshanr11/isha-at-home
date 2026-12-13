"""Audit chronology and replay dated claims from local reference files.

Usage and archive paths are in research/history.md. No network requests.
"""
from datetime import date
from hashlib import file_digest
from pathlib import Path
import argparse
import json
import re
import tarfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]


def require(ok, message):
    if not ok:
        raise ValueError(message)


def index(name):
    rows = json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))
    result = {r["id"]: r for r in rows}
    require(len(rows) == len(result), f"Duplicate ID in {name}")
    return result


def check_links():
    previous = date.min
    for event in events.values():
        day = event["date"]
        require(len(day) == {"day": 10, "month": 7, "year": 4}[event["precision"]], day)
        current = date.fromisoformat((day + "-01-01")[:10])
        require(current > previous, f"Unexpected ordering at {day}")
        previous = current
        require(event["uncertainty"] and event["sources"], event["id"])
        for key in event["sources"] + event["leads"]:
            require(key in sources, f"Unknown source {key}")
        for key in event["sources"]:
            item = sources[key]
            require(item["accessed"] and item["claims"] and item["locator"], key)
            require(item["status"] != "lead", f"Unread source cited as evidence: {key}")
        if event["type"] == "publication":
            require(any(sources[k]["publicationDate"] == day for k in event["sources"]), day)
        if event["status"] == "documented":
            require(set(event["sources"]) - {"brief"}, f"Only a brief date: {day}")
    for version in index("versions.json").values():
        if version["event"] == "present":
            continue
        source_day = events[version["event"]]["date"]
        require(version["from"].startswith(source_day), version["id"])
    print(f'Checked {len(events)} events, source links, precision and geometry transitions.')


def digest(path, expected):
    with path.open("rb") as data:
        require(file_digest(data, "sha256").hexdigest() == expected, f"Hash mismatch for {path.name}")


def contains(text, needles, item):
    for part in needles:
        require(part in text, f"Missing marker in {item}: {part!r}")


def check_archives(folder):
    def checked(filename, source):
        path = folder / filename
        digest(path, sources[source]["sha256"])
        return path

    speech = checked("pm444.txt", "pm-2017").read_text(encoding="utf-8")
    contains(speech, ["Coimbatore", "112-feet face of Adiyogi", "Yogeshwar Linga", "unveiled"], "PM transcript")
    videos = json.loads(checked("content.json", "yt-kala").read_text(encoding="utf-8"))["videos"]
    for key, record in sources.items():
        if not key.startswith("yt-"):
            continue
        indices = [int(x) for x in re.findall(r"\d+", record["locator"].split(". Publication")[0])]
        require([videos[i]["url"] for i in indices] == record["videoPages"], key)
        require(videos[indices[0]]["date"] == record["publicationDate"], key)
    contains(videos[249]["description"], ["thatched shed in 1994"], "Wholeness")
    contains(videos[359]["description"], ["3 March"], "Sthapana")
    contains(videos[485]["description"], ["6:00 AM", "12:00 noon", "6:00 PM"], "arati schedule")
    contains(videos[39]["description"], ["Coimbatore", "Kartika Purnima"], "Maha Arati")
    print("Matched the transcript and channel metadata. No video frames inspected by this script.")

    rows = {2588870: "news-2017", 2849043: "news-adiyogi", 3089035: "news-msr", 3281600: "news-closure"}
    with zipfile.ZipFile(checked("dataset.zip", "news-2017")) as archive:
        with archive.open("india-news-headlines.csv") as headlines:
            for line_number, line in enumerate(headlines, 1):
                if line_number in rows:
                    key = rows.pop(line_number)
                    day = sources[key]["publicationDate"].replace("-", "")
                    require(line.startswith(f"{day},city.coimbatore,".encode()), key)
    require(not rows, "Missing newspaper rows")
    print("Matched four Coimbatore index rows by publication date.")

    with tarfile.open(checked("TamilRing58M.tar.gz", "ta-corpus"), "r|gz") as archive:
        entry = next(iter(archive))
        require(entry.name == "TamilRing58M" and entry.size == 1475830975, entry.name)
        targets = {
            23336: "யோகேஷ்வர லிங்கத்துக்கு",
            31443: "வடிவமைக்க இரண்டரை ஆண்டுகள்",
            32688: "ஆதியோகி சிவன்",
            35506: "லிங்கபைரவி",
            48439: "ஊத்துக்குளியிலிருந்து பெரிய பாறைகள்",
            48854: "ருத்ராட்சம் கொண்ட மாலை",
            112488: "ஒரே கல்லிலான சர்வமத தூண்",
            112489: "பக்கத்திற்கு மூன்றாக ஆறு சுவர் சிற்பங்கள்",
            299633: "நவம்பர்",
            299635: "நுழைவாயிலில் உள்ள சர்வ தர்ம ஸ்தம்பம்",
        }
        for line_number, line in enumerate(archive.extractfile(entry), 1):
            if line_number in targets:
                require(targets.pop(line_number).encode() in line, line_number)
            if not targets:
                break
        require(not targets, "Missing Tamil corpus lines")

    wiki = folder / "Tamil Wiki.txt"
    digest(wiki, "aa43eec37b5bbc2b7e9367906b197623b8c476b488cdea6dd2ca984437225f9d")
    with wiki.open("rb") as file:
        markers = {
            "ta-biography": ["1996-இல்", "23 ஜூன் 1999", "2010 ஜனவரி 30"],
            "ta-foundation": ["1992", "1994", "ஆதியோகி ஆலயம்"],
            "ta-dhyanalinga": ["சூன் 24, 1999", "நவம்பர் 23, 1999", "76 அடி விட்டமுள்ள", "14 அடி உயரமுள்ள"],
            "ta-adiyogi": ["24 பிப்ரவரி 2017", "112 அடி"],
        }
        for key, words in markers.items():
            offset = int(re.search(r"offset (\d+)", sources[key]["locator"])[1])
            file.seek(offset)
            article = file.read(50000).split(b"\r\n\r\n", 1)[0].decode()
            contains(article, words, key)
    print("Matched Tamil source passages, including the 23 and 24 June conflict.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, help="Folder with the five source files listed in research/history.md")
    args = parser.parse_args()
    sources = {}
    for path in sorted((ROOT / "data").glob("*sources.json")):
        group = index(path.name)
        require(not sources.keys() & group.keys(), f"Duplicate source in {path.name}")
        sources.update(group)
    events = index("timeline.json")
    check_links()
    if args.archives:
        check_archives(args.archives)
