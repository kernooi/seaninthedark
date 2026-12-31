"""Offline test stimuli. No input photographs or external catalogues."""
import hashlib
import json
from pathlib import Path

import numpy as np
from astropy.wcs import WCS
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

out = Path("tests/fixtures")
out.mkdir(exist_ok=True, parents=True)
width, height = 1620, 1080
marks = [[809, 539], [98, 86], [1457, 113], [1502, 973], [116, 919], [1001, 299]]


def solution(ra, dec, angle, scale, parity):
    a = np.deg2rad(angle)
    c, s = np.cos(a)*scale, np.sin(a)*scale
    header = dict(NAXIS=2, NAXIS1=width, NAXIS2=height, RADESYS="ICRS",
                  CTYPE1="RA---TAN", CTYPE2="DEC--TAN", CUNIT1="deg", CUNIT2="deg",
                  CRVAL1=ra, CRVAL2=dec, CRPIX1=775.25, CRPIX2=508.125,
                  CD1_1=-c*parity, CD1_2=s, CD2_1=s*parity, CD2_2=c)
    # Browser samples start at the upper left. Astropy origin 1, first row at bottom.
    world = WCS(header).all_pix2world([[x+1, height-y] for x, y in marks], 1)
    return dict(wcs=header, references=[dict(x=x, y=y, ra=r, dec=d)
                                      for (x, y), (r, d) in zip(marks, world)])


def stimulus(index):
    rng = np.random.default_rng(485+index)
    y, x = np.mgrid[:height, :width].astype("f")/height
    rgb = np.zeros((height, width, 3), dtype="f")
    rgb[:] = [5, 8, 16]

    def noise(size, falloff=.68):
        result = x*0
        gain = 1
        while size > 1:
            seed = rng.normal(size=(round(height/size), round(width/size))).astype("f")
            result += gain*zoom(seed, (height/seed.shape[0], width/seed.shape[1]), order=3)
            size /= 2
            gain *= falloff
        return (result-result.mean())/result.std()

    def emit(flux, color):
        rgb[:] += flux[:, :, None]*np.array(color, dtype="f")

    n, m, dust = noise(142), noise(80, .75), noise(260)
    u, v = x+.042*n, y+.043*dust

    def cloud(a, b, w, h, slope=0):
        return np.exp(-((u-a)/w)**2-((v-b+slope*(u-a))/h)**2)

    if index < 2:
        # A turbulent emission shell, a lane of absorbing dust and a hot core.
        a = 1.01 if index == 0 else .8
        b = .46
        r = np.hypot((u-a)*.73, v-b+.35*(u-a))
        shell = np.exp(-((r-.224)/.10)**2)
        field = cloud(a, b, .47, .26, .48)
        edge = np.exp(-abs(r-.21+.018*m)*75)
        gas = (field*.76+shell*.36+edge*.65)*np.exp(.37*m+.22*n)
        gas *= .22+.78/(1+np.exp(3*(dust-.55)))
        emit(gas, [112, 29, 45] if not index else [22, 63, 107])
        emit(gas**2, [9, 12, 17] if not index else [15, 14, 8])
        emit(cloud(a+.04, b+.02, .24, .13, .52)*np.exp(-.38*m), [66, 58, 95])
        core = cloud(a, b, .102, .093)*np.exp(.41*n+.28*m)
        emit(core, [230, 128, 95] if not index else [245, 144, 57])
        emit(np.exp(-np.hypot(x-a, y-b)*31), [390, 406, 490])
        emit(cloud(a-.29, .61, .067, .068)*np.exp(-.55*m), [51, 74, 124])
        emit(cloud(a+.18, .28, .088, .07)*np.exp(-.43*n), [58, 61, 114])
        emit(np.exp(.47*dust+.19*m)*field, [14, 12, 18])
    else:
        band = cloud(.83, .43, 1, .15, -.65)
        emit(band*np.exp(.3*m-.3*dust), [63, 62, 75])
        emit(np.exp((y-1)*4), [170, 83, 34])
        emit(1-y, [7, 19, 46])

    for size, count, brightness in [(.51, 68000, 78), (.8, 3600, 340), (1.3, 319, 1380), (2, 26, 4800)]:
        points = np.zeros_like(rgb)
        colors = rng.choice([[.72,.8,1], [1,.8,.61], [.93,.94,1]], count)
        values = rng.random((count,1))**3*brightness*colors
        points[rng.integers(height,size=count),rng.integers(width,size=count)] = values
        rgb += gaussian_filter(points, (size, size, 0))
        if size >= 1:
            rgb += 1.5*gaussian_filter(points, (size*5, size*5, 0))

    if index < 2:
        for px, py in marks+[[591, 350], [749, 677], [1261, 552], [1356, 262]]:
            dx, dy = x*height-px, y*height-py
            # Isolated fiducial PSFs with a dark annulus for centroid measurement.
            d = np.hypot(dx, dy)
            rgb *= (1-.935*np.exp(-(d/18)**4))[:, :, None]
            emit(np.exp(-d/14), [50, 77, 123])
            emit(np.exp(-d/28)*(np.exp(-dy**2/.68)+np.exp(-dx**2/.68)), [102, 136, 189])
            emit(np.exp(-d**2/14), [505, 519, 535])
    else:
        ridge = .73+.09*np.sin(x*5)+.075*noise(120)[0]+.01*m[0]
        rgb[y > ridge] *= .14
        rgb[y > .88-.06*np.cos(x*5)+.03*n[0]] *= .08
    rgb += rng.normal(0, 2, x.shape)[:, :, None]
    return Image.fromarray(np.clip(rgb, 0, 255).astype("uint8"))


data = {}
for idx, (name, params) in enumerate([
    ("orion-wide", (84.4, -3.3, 23, .0051, 1)),
    ("orion-core", (83.83, -5.39, -12, .0024, -1)),
    ("night-ridge", None),
    ("wrap", (.08, 81, 43, .006, 1)),
]):
    record = solution(*params) if params else {}
    if idx < 3:
        path = out / (name+".jpg")
        image = stimulus(idx)
        image.save(path, quality=94, subsampling=0)
        image.resize((540,360), Image.Resampling.LANCZOS).save(out/(name+"-small.jpg"), quality=89)
        record["asset"] = dict(id=name+"-v1", digest=hashlib.sha256(path.read_bytes()).hexdigest(),
                               width=width, height=height)
    data[name] = record
(out/"fields.json").write_text(json.dumps(data, indent=2)+"\n", encoding="utf8")
