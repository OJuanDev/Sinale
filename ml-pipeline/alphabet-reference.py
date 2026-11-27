"""Export a representative 3D pose for each letter from the public LibraSign CSVs."""
import csv
import json
import statistics
import sys
from pathlib import Path

source = Path(sys.argv[1])
output = Path(sys.argv[2])
poses = {}
for letter in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
    normalized = []
    with (source / f"{letter}.csv").open() as handle:
        for row in csv.reader(handle):
            x = [float(value) * 4 / 3 for value in row[::3]]
            y = list(map(float, row[1::3]))
            z = [float(value) * 4 / 3 for value in row[2::3]]
            width, height = max(x) - min(x), max(y) - min(y)
            scale = 105 / max(width, height)
            normalized.append([
                [round(77 + (a - (max(x) + min(x)) / 2) * scale),
                 round(81 + (b - (max(y) + min(y)) / 2) * scale),
                 round((c - z[0]) * scale)]
                for a, b, c in zip(x, y, z)
            ])
    center = [[statistics.median(pose[i][axis] for pose in normalized)
               for axis in range(3)] for i in range(21)]
    poses[letter] = min(normalized, key=lambda pose: sum(
        weight * (a - b) ** 2
        for point, reference in zip(pose, center)
        for a, b, weight in zip(point, reference, (1, 1, 0.35))
    ))
output.write_text(json.dumps(poses, separators=(",", ":")) + "\n")
