"""Build Studio's HYG 4.1 triangle lookup. See data/README.md."""
import csv
import itertools
import sys
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

with open(sys.argv[1], encoding="utf8") as f:
    rows = [(float(r["mag"]), float(r["ra"])*15, float(r["dec"]))
            for r in csv.DictReader(f) if r["mag"] and r["id"] != "0"]
stars = np.array(sorted(rows)[:110000])[:, 1:]
a, b = np.radians(stars.T)
xyz = np.column_stack([np.cos(a)*np.cos(b), np.sin(a)*np.cos(b), np.sin(b)])
# Different magnitude limits cover sparse and crowded fields.
groups = []
for count in (4000, 16000, 50000, len(stars)):
    neighbours = cKDTree(xyz[:count]).query(xyz[:count], k=7)[1]
    groups.extend(neighbours[:, [0, i, j]] for i, j in itertools.combinations(range(1, 7), 2))
ids = np.unique(np.sort(np.concatenate(groups), axis=1), axis=0)
edges = np.linalg.norm(xyz[ids[:, [1, 2, 0]]] - xyz[ids[:, [2, 0, 1]]], axis=2)
order = edges.argsort(axis=1)
ids = np.take_along_axis(ids, order, axis=1)
edges.sort(axis=1)
u, v = (edges[:, :2]/edges[:, 2:]).T
good = (u > .18) & (u+v > 1.06) & (edges[:, 2] > .004)
bins = np.minimum((u[good]*300).astype(int),299)*300 + np.minimum((v[good]*300).astype(int),299)
with Path("data/hyg.bin").open("wb") as f:
    stars.astype("<f4").tofile(f)
    np.searchsorted(np.sort(bins), np.arange(90001)).astype("<u4").tofile(f)
    # Three bytes per star ID.
    ids[good][bins.argsort()].astype("<u4").view("u1").reshape(-1,4)[:, :3].tofile(f)
