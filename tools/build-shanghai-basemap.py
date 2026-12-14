"""Build a small backup map from the public Shanghai OpenStreetMap PBF.

Usage: python tools/build-shanghai-basemap.py IN.osm.pbf OUT.json
Requires pyosmium (pip install osmium). Output coordinates are WGS84.
"""

import argparse
import json
from pathlib import Path

import osmium


PRIMARY = {"motorway", "trunk", "primary"}
SECONDARY = {"secondary", "tertiary"}
PLACES = {"上海市", "徐汇区", "黄浦区", "静安区", "浦东新区", "闵行区",
          "杨浦区", "虹口区", "普陀区", "长宁区", "宝山区", "嘉定区",
          "青浦区", "松江区", "金山区", "奉贤区", "崇明区"}


def simplified(points, tolerance):
    if len(points) < 3:
        return points
    first, last = points[0], points[-1]
    dy, dx = last[0] - first[0], last[1] - first[1]
    norm = dx * dx + dy * dy
    peak, at = 0, 0
    for index, (y, x) in enumerate(points[1:-1], 1):
        t = ((y - first[0]) * dy + (x - first[1]) * dx) / norm if norm else 0
        t = min(1, max(0, t))
        delta = (y - first[0] - t * dy) ** 2 + (x - first[1] - t * dx) ** 2
        if delta > peak:
            peak, at = delta, index
    if peak <= tolerance * tolerance:
        return [first, last]
    return simplified(points[:at + 1], tolerance)[:-1] + simplified(points[at:], tolerance)


class Basemap(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.lines = {"water": [], "primary": [], "secondary": []}
        self.labels = {}

    def node(self, node):
        name = node.tags.get("name:zh") or node.tags.get("name")
        if name in PLACES and node.tags.get("place") and node.location.valid():
            self.labels[name] = [round(node.location.lat, 5), round(node.location.lon, 5), name]

    def way(self, way):
        highway, waterway = way.tags.get("highway"), way.tags.get("waterway")
        if highway in PRIMARY:
            group = "primary"
        elif highway in SECONDARY:
            group = "secondary"
        elif waterway in {"river", "canal"} and way.tags.get("name"):
            group = "water"
        else:
            return
        points = [(node.lat, node.lon) for node in way.nodes if node.location.valid()]
        if len(points) < 2:
            return
        if highway in {"primary", "secondary", "tertiary"} and not any(
            31.11 <= lat <= 31.33 and 121.35 <= lng <= 121.62 for lat, lng in points
        ):
            return
        self.lines[group].append([[round(lat, 4), round(lng, 4)] for lat, lng in simplified(points, 0.00016)])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    map_data = Basemap()
    map_data.apply_file(str(args.input), locations=True, idx="flex_mem")
    result = {"source": "https://download.openstreetmap.fr/extracts/asia/china/",
              "license": "ODbL", "lines": map_data.lines, "labels": list(map_data.labels.values())}
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
