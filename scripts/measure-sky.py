"""Compare sky strips without shipping, tracing or altering the source photo."""
from pathlib import Path
import hashlib
import json
import sys
import numpy as np
from PIL import Image


def stats(path):
    rgb = np.asarray(Image.open(path).convert("RGB"))
    h, w = rgb.shape[:2]
    sides = np.concatenate([rgb[:, : w // 5], rgb[:, -(w // 5) :]], axis=1)
    return np.array([sides[i*h//10:(i+1)*h//10].mean((0, 1)) for i in range(8)])


source = next(x for x in json.loads(Path("data/dating-sources.json").read_text()) if x["id"] == "sojourn-adiyogi")
file = Path(".cache/dating", source["sha256"])
assert hashlib.sha256(file.read_bytes()).hexdigest() == source["sha256"]
photo = stats(file)
out = dict(reference=source["id"], sha256=source["sha256"], rgb=photo.round(2).tolist(), frames={})
for name in sys.argv[1:]:
    render = stats(name)
    residual = np.abs(render-photo)
    out["frames"][name] = {
        "rgb": render.round(2).tolist(),
        "skyMeanAbsoluteChannelError": round(float(residual[:6].mean()), 2),
        "horizonMeanAbsoluteChannelError": round(float(residual[6:].mean()), 2),
    }
print(json.dumps(out, indent=2))
