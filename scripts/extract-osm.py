"""Reduce three published OpenStreetMap snapshots to the public study area.

Usage: python3 scripts/extract-osm.py [--check] [--from-dir .cache/osm]
Only the three pinned exports and the atlas provenance index are read.
"""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "data/geo-sources.json"
TARGET = ROOT / "data/osm-sample.json"
ATLAS = "bytamilan/waterbody-atlas/301b5bb0a42ab7002296835dfaa05c33e38ac54f/viewer/data/"
RAW = "https://raw.githubusercontent.com/"
INDEX_SHA = "129c46a2a0381cb7a0e5f50e5824c3ef389528a05fe14fd8001c6397c190ee99"
SELECTED = {
    "way/155640705": ("dhyanalinga", "Dhyanalinga"),
    "node/6027054271": ("devi", "Linga Bhairavi"),
    "node/6027054255": ("suryakund", "Suryakund"),
    "node/6027054273": ("chandrakund", "Chandra Kund"),
    "node/6027054252": ("naga-shrine", "Naga Shrine"),
}


def extract(input_dir):
    def read(path, sha):
        if input_dir:
            data = (input_dir / Path(path).name).read_bytes()
        else:
            with urlopen(RAW + path, timeout=45) as response:
                data = response.read(2500000)
        if hashlib.sha256(data).hexdigest() != sha:
            raise ValueError("Unexpected SHA-256 for " + path)
        return data.decode("utf-8-sig")

    records = {s["id"]: s for s in json.loads(REGISTRY.read_text())}

    def source(key):
        row = records[key]
        path = row["url"].split("github.com/")[1].replace("/blob/", "/").split("#")[0]
        return read(path, row["sha256"])

    index = json.loads(read(ATLAS + "index.json", INDEX_SHA))
    water = json.loads(source("osm-ponds"))
    monuments = json.loads(source("osm-nandi"))
    worship = csv.DictReader(io.StringIO(source("osm-shrines")))
    if "OpenStreetMap" not in index["source"] or "ODbL" not in monuments["osm3s"]["copyright"]:
        raise ValueError("Missing dataset attribution")

    ponds = {}
    for feature in water["features"]:
        if feature["id"] not in ["w640475162", "w640475164"]:
            continue
        props = feature["properties"]
        geom = feature["geometry"]
        if props["category"] != "pond" or geom["type"] != "Polygon" or len(geom["coordinates"]) != 1:
            raise ValueError("Unexpected water geometry")
        ring = geom["coordinates"][0]
        if ring[0] != ring[-1] or len(ring) < 4:
            raise ValueError("Unclosed ring")
        ponds["way/" + str(props["osm_id"])] = ring

    nandi = next(m for m in monuments["elements"] if m["type"] == "node" and m["id"] == 6027054256)
    if nandi["tags"]["name"] != "Nandi":
        raise ValueError("Unexpected monument")
    points = {
        "nandi": dict(source="osm-nandi", osm="node/6027054256", lat=nandi["lat"], lon=nandi["lon"])
    }
    for row in worship:
        if row["osm_id"] not in SELECTED:
            continue
        key, expected = SELECTED[row["osm_id"]]
        if row["name"] != expected or row["sources"] != "OpenStreetMap":
            raise ValueError("Expected single-source OSM record " + key)
        points[key] = dict(source="osm-shrines", osm=row["osm_id"],
                           lat=float(row["latitude"]), lon=float(row["longitude"]))
    if len(ponds) != 2 or len(points) != 1 + len(SELECTED):
        raise ValueError("Missing source records")
    return {
        "attribution": "© OpenStreetMap contributors, ODbL 1.0. See research/geo.md.",
        "pondSource": "osm-ponds",
        "pondAtlasGenerated": index["generated_utc"],
        "monumentsBase": monuments["osm3s"]["timestamp_osm_base"],
        "coordinates": "Pond rings in WGS84 longitude, latitude. Shrine coordinates denote points only.",
        "ponds": ponds,
        "points": points,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--from-dir", type=Path, help="Replay the four locally saved files by basename")
    parser.add_argument("--check", action="store_true", help="Reproduce, compare and leave files intact")
    options = parser.parse_args()
    text = json.dumps(extract(options.from_dir), indent=2, ensure_ascii=False) + "\n"
    if options.check:
        if TARGET.read_text() != text:
            raise ValueError("Stored sample differs from the pinned source extracts")
        print("Matched", TARGET)
    else:
        TARGET.write_text(text)
        print("Wrote", TARGET)
