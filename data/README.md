# Studio star index

`hyg.bin` is adapted from [HYG 4.1 by David Nash](https://github.com/astronexus/HYG-Database/tree/main/hyg), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This derived index is distributed under the same license. It includes coordinates in degrees for the brightest 110,000 entries excluding the Sun, sorted by magnitude, plus a new lookup table for nearby star triangles.

The server reads the bundled binary during uploads. To rebuild from the uncompressed HYG 4.1 CSV, install NumPy and SciPy from `scripts/requirements.txt`, then run `python scripts/build-sky-index.py path/to/hyg.csv` from the project root. The format uses little-endian float32 RA and Dec pairs followed by 90,001 uint32 bin offsets and triangle triples of 24-bit star indices.
