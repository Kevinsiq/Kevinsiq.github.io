"""Pruebas difíciles para el modelo ya entrenado: ¿depende del fondo?, ¿qué dice de algo que no es una hoja?

    python pruebas.py carpeta   # después de modelo.py
"""

import json
import sys
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from sklearn.datasets import load_sample_images

import modelo as m

raiz = Path(sys.argv[1])
sitio = Path(__file__).parent.parent
red = m.Red(torch.load(raiz / "base/mobilenet_v3_small-047dcff4.pth", weights_only=True))
red.eval()
for b in red.cuerpo.modules():  # los pesos se guardaron con la normalización ya fundida en cada filtro
    if isinstance(b, torch.nn.Sequential) and len(b) > 1 and isinstance(b[1], torch.nn.BatchNorm2d):
        b[0], b[1] = torch.nn.utils.fusion.fuse_conv_bn_eval(b[0], b[1]), torch.nn.Identity()
red.load_state_dict(torch.load(raiz / "red.pt", weights_only=True))
ruta = sitio / "src/data/hojas-demo.json"
datos = json.loads(ruta.read_text(encoding="utf-8"))
r = datos["resultados"]
x, y, rutas = m.cargar(raiz, "test")
base = m.aplicar(red, x)[0].argmax(1)
acierto = lambda v: round(float((m.aplicar(red, v)[0].argmax(1) == y).float().mean()), 3)

# Cambiar el borde de cada foto por el de otra con distinta respuesta: la hoja sigue igual.
azar = np.random.default_rng(3)
otra = torch.tensor([azar.choice(np.flatnonzero(y.numpy() != k)) for k in y])
mezcla = x[otra].clone()
mezcla[:, :, 38:218, 38:218] = x[:, :, 38:218, 38:218]
r["final"] = {"completa": acierto(x), "borde_cambiado": acierto(mezcla), "solo_fondo": acierto(m.tapar(x, True)), "solo_centro": acierto(m.tapar(x, False))}

ajenas = [Image.fromarray(i) for i in load_sample_images().images]
ajenas += [Image.open(p).convert("RGB") for p in sorted((sitio / "src").rglob("*.*")) if p.suffix in (".png", ".jpg", ".webp")]
ajenas += [Image.new("RGB", (256, 256), c) for c in ("green", "white", "black", "brown")]
a = torch.stack([torch.from_numpy(np.array(i.resize((256, 256)))) for i in ajenas]).permute(0, 3, 1, 2)
d, s = m.aplicar(red, a)
calla = (s < r["parecido_minimo"]) | (d.softmax(1).max(1).values < r["umbral"])
r["ajenas"] = [int(calla.sum()), len(a)]
print(r["final"], "ajenas rechazadas", r["ajenas"], "parecidos", s.numpy().round(2))
ruta.write_text(json.dumps(datos) + "\n", encoding="utf-8")
(Path(__file__).parent / "resultados.json").write_text(json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

if len(sys.argv) > 2:  # píxeles y respuestas para comparar con la versión web
    p = torch.stack([torch.from_numpy(np.array(Image.open(f).convert("RGB").resize((224, 224), Image.LANCZOS))) for f in rutas])
    with torch.no_grad():
        q, _, t = red(((p.permute(0, 3, 1, 2).float() / 255) - m.MEDIA[:, None, None]) / m.DE[:, None, None])
    print("con otra reducción", round(float((q.argmax(1) == y).float().mean()), 3))
    (raiz / "web.bin").write_bytes(torch.cat([p, torch.full((*p.shape[:3], 1), 255, dtype=torch.uint8)], 3).numpy().tobytes())
    (raiz / "web.json").write_text(json.dumps({"p": q.softmax(1).tolist(), "s": t.tolist()}))
