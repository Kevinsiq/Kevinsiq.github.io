"""Elige al azar las fotos de prueba que se ven en la web, y agrega una en la que el modelo falla.

    python ejemplos.py carpeta   # después de modelo.py
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

raiz, sitio = Path(sys.argv[1]), Path(__file__).parent.parent
d = np.load(raiz / "prueba.npz")
azar = np.random.default_rng(4)
elige = d["p"].argmax(1)
falla = azar.permutation(np.flatnonzero(elige != d["y"]))[:1]
otras = [i for k in range(3) for i in azar.permutation(np.flatnonzero((d["y"] == k) & (elige == k)))[:2]]
salida, carpeta = [], sitio / "public/lab/hojas"
carpeta.mkdir(parents=True, exist_ok=True)
for n, i in enumerate(azar.permutation([*otras[:5], *falla]), 1):
    Image.open(str(d["rutas"][i])).convert("RGB").resize((320, 320), Image.LANCZOS).save(carpeta / f"{n}.webp", quality=88)
    salida.append({"file": f"/lab/hojas/{n}.webp", "truth": int(d["y"][i])})
    print(n, Path(str(d["rutas"][i])).name, d["p"][i].round(2), round(float(d["parecido"][i]), 3))
(sitio / "src/data/hojas-ejemplos.json").write_text(json.dumps(salida) + "\n", encoding="utf-8")
