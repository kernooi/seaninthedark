"""Measure centre and corner registration in browser pixels from check-survey.mjs."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

phone = "--phone" in sys.argv
root = Path(".cache/phone" if phone else ".cache/survey")
def highpass(file):
    a = np.asarray(Image.open(file).convert("L"), dtype=float)
    return gaussian_filter(a, 0.65) - gaussian_filter(a, 3.2)

for shape in (("portrait","landscape") if phone else ("desktop","portrait","landscape")):
    record=json.loads((root / (shape+".json")).read_text())
    corners=np.array(record["corners"])
    centre=corners.mean(axis=0)
    sky,photo=[highpass(root / f"{shape}-{a}.png") for a in (0,100)]
    # Square patches, fully inside the outline. Ignore the border and controls.
    short=min(np.linalg.norm(corners[i]-corners[(i+1)%4]) for i in range(4))
    radius=int(short*0.115)
    assert radius>=10
    for i,point in enumerate([centre,*corners]):
        x,y=np.rint(centre+0.62*(point-centre)).astype(int)
        def patch(img,dx=0,dy=0):
            return img[y-radius+dy:y+radius+dy,x-radius+dx:x+radius+dx].flatten()
        a=patch(photo)
        scores=np.array([[np.corrcoef(a,patch(sky,dx,dy))[0,1] for dx in range(-5,6)] for dy in range(-5,6)])
        j,k=np.unravel_index(np.argmax(scores),scores.shape)
        print(shape,i,x,y,"peak offset",k-5,j-5,"correlation",round(scores[j,k],3),flush=True)
        assert scores[j,k]>0.25 and np.hypot(j-5,k-5)<=1.5
