"""Check the independent dating register and optionally re-read its pinned copies.

No network requests by default. Use --archive with a local cache of objects
named by SHA-256. Use --fetch to populate missing objects from public GitHub.
Source copies remain outside the distributed application.
"""
import argparse
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parents[1]


def require(ok, label):
    if not ok:
        raise ValueError(label)


def public_raw(record):
    url = urlsplit(record["url"])
    match = re.fullmatch(r"/([\w.-]+/[\w.-]+)/blob/([a-f0-9]{40})/(.+)", url.path)
    require(url.scheme == "https" and url.netloc == "github.com" and match, record["url"])
    require(re.fullmatch(r"[a-f0-9]{64}", record["sha256"]), record["url"])
    return "https://raw.githubusercontent.com/" + "/".join(match.groups())


def verify_object(record, archive, fetch):
    url = public_raw(record)
    if archive is None:
        return
    path = archive / record["sha256"]
    if fetch and not path.exists():
        raw = subprocess.check_output(["curl", "--fail", "--silent", "--show-error",
                                       "--max-time", "40", "--proto", "=https", url])
        require(sha256(raw).hexdigest() == path.name, url)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    require(path.is_file(), f"Missing {path} for {url}")
    require(sha256(path.read_bytes()).hexdigest() == path.name, url)
    return path


def read_exif(path):
    from PIL import Image

    with Image.open(path) as image:
        exif = image.getexif()
        detail = exif.get_ifd(34665)
        return {
            "DateTimeOriginal": detail.get(36867),
            "DateTimeDigitized": detail.get(36868),
            "DateTime": exif.get(306),
            "model": exif.get(272),
            "focalLengthMm": float(detail[37386]) if 37386 in detail else None,
            "equivalent35Mm": detail.get(41989),
        }


def check_profile(path):
    """Count the horizontal courses in the low side-view reference."""
    from PIL import Image

    with Image.open(path) as photo:
        require(photo.size == (735, 488), "Unexpected profile framing")

        def peaks(x, high):
            # The red channel separates warm highlights from near-black grooves.
            samples = {y: sum(photo.getpixel((u, y))[0] for u in range(x - 5, x + 6))
                       for y in range(305, high)}
            return [y for y in range(308, high - 3)
                    if y == max(range(y - 3, y + 4), key=samples.__getitem__)]

        body = peaks(368, 430)
        extension = peaks(519, 353)
        require(len(body) == 7 and len(extension) == 3, (body, extension))
        print(f"Profile highlight rows, center {body}, extension {extension}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Check local files named by SHA-256")
    parser.add_argument("--fetch", action="store_true", help="Fetch missing pinned sources")
    args = parser.parse_args()
    archive = args.archive
    if args.fetch and archive is None:
        archive = ROOT / ".cache" / "dating"
    rows = json.loads((ROOT / "data/dating-sources.json").read_text(encoding="utf-8"))
    require(len(rows) == len({r["id"] for r in rows}), "Duplicate source ID")
    dates = {}
    for item in rows:
        name = item["id"]
        require(item["claims"] and item["locator"] and item["conflicts"] and item["rights"], name)
        path = verify_object(item, archive, args.fetch)
        earlier = verify_object(item["earlierCopy"], archive, args.fetch) if "earlierCopy" in item else None
        if "exif" in item:
            exif = item["exif"]
            original = exif["DateTimeOriginal"]
            require(original == exif["DateTimeDigitized"], name)
            stamp = datetime.strptime(original, "%Y:%m:%d %H:%M:%S") if original else None
            day = stamp.date().isoformat() if stamp else None
            require(item["captureDate"] == day and item["eventDate"] is None, name)
            require(item["captureDateBasis"] and item["publicationDate"] is None, name)
            if path:
                require(read_exif(path) == exif, name)
                if earlier:
                    require(read_exif(earlier)["DateTimeOriginal"] == original, name)
                if name == "sojourn-side":
                    check_profile(path)
            dates[name] = day
        elif name == "prem-2013" and path:
            for copy in (path, earlier):
                text = copy.read_text(encoding="utf-8")
                for marker in ("date: 2013-09-04", "Internet", "27 enclosures", "Surya Kund", "Chandra Kund"):
                    require(marker in text, f"{name} missing {marker}")
        elif name == "isha-tw-2019" and path:
            post = path.read_text(encoding="utf-8").splitlines()[322]
            require("20th" in post and "June 24, 2019 from 6 am IST" in post, name)
        elif name == "retreat-2017" and path:
            link = path.read_text(encoding="utf-8").splitlines()[200]
            require("@10.9779134,76.7359877,3a,75y,276.58h,90t" in link, name)
    require(dates == {
        "prem-chandra": "2009-09-06", "prem-pillar": "2011-06-29",
        "prem-nandi": "2012-08-02", "prem-surya": "2013-04-02",
        "prem-inner": None, "prem-devi": None,
        "sojourn-adiyogi": "2024-01-05",
        "dh-reverse09": "2009-09-04", "dh-post19": "2019-01-22",
        "dh-seated": None, "dh-ritual": None,
        **{f"sojourn-{name}": None for name in (
            "side", "surya", "nada", "trimurti", "sarpa", "kala", "divya",
            "naga", "devi", "shop", "gaushala",
        )},
    }, "Unexpected change in camera date evidence")
    print(f"Checked {len(rows)} dating records, seven camera dates and fifteen undated images.")
    if archive:
        print("Matched source SHA-256 digests, earlier copies and JPEG metadata.")


if __name__ == "__main__":
    main()
