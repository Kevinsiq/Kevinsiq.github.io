"""Reconocer mancha angular y roya en hojas de fréjol con una red neuronal preentrenada.

    python modelo.py carpeta   # carpeta con fotos/train, fotos/validation, fotos/test y base/mobilenet_v3_small-047dcff4.pth

Se decide todo con «validation» y se mide una sola vez con «test». También se comprueba si el modelo
mira la hoja o el fondo, y cuándo conviene que responda «no estoy seguro».
"""

import json
import sys
import time
from pathlib import Path

import numpy as np
import torch
import torchvision as tv
from PIL import Image
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix

AQUI = Path(__file__).parent
CLASES = ["healthy", "angular_leaf_spot", "bean_rust"]
LADO, EPOCAS, LOTE = 224, 12, 32
MEDIA, DE = torch.tensor([0.485, 0.456, 0.406]), torch.tensor([0.229, 0.224, 0.225])


def cargar(raiz, parte):
    """Fotos como enteros de 0 a 255, completas y reducidas a 256 x 256."""
    rutas = sorted((raiz / "fotos" / parte).rglob("*.jpg"))
    y = torch.tensor([CLASES.index(r.parent.name) for r in rutas])
    x = torch.stack([torch.from_numpy(np.array(Image.open(r).convert("RGB").resize((256, 256), Image.BILINEAR))) for r in rutas])
    return x.permute(0, 3, 1, 2), y, rutas


def entrada(x):
    x = torch.nn.functional.interpolate(x.float() / 255, size=LADO, mode="bilinear", antialias=True, align_corners=False)
    return (x - MEDIA[:, None, None]) / DE[:, None, None]


class Red(torch.nn.Module):
    """MobileNetV3 pequeña con una sola capa final: así el mapa de «dónde miró» sale exacto de la propia red."""

    def __init__(self, pesos):
        super().__init__()
        base = tv.models.mobilenet_v3_small()
        base.load_state_dict(pesos)
        self.cuerpo = base.features
        self.final = torch.nn.Linear(576, 3)
        self.register_buffer("temperatura", torch.ones(1))
        self.register_buffer("centros", torch.zeros(3, 576))

    def forward(self, x):
        mapa = self.cuerpo(x)
        resumen = mapa.mean((2, 3))
        dice = self.final(resumen) / self.temperatura
        zonas = torch.einsum("nchw,kc->nkhw", mapa, self.final.weight)
        parecido = (torch.nn.functional.normalize(resumen, dim=1) @ self.centros.T).max(1).values
        return dice, zonas, parecido


@torch.no_grad()
def aplicar(red, x):
    red.eval()
    partes = [red(entrada(b)) for b in x.split(64)]
    return [torch.cat([p[i] for p in partes]) for i in (0, 2)]


@torch.no_grad()
def resumir(red, x):
    red.eval()
    return torch.cat([red.cuerpo(entrada(b)).mean((2, 3)) for b in x.split(64)])


def variar(x):
    """Gira, acerca, voltea y cambia la luz de cada foto, para que la red no memorice."""
    n = len(x)
    azar = lambda a, b: torch.empty(n).uniform_(a, b)
    giro, zoom = azar(-0.45, 0.45), azar(0.72, 1.0)
    voltea = torch.where(torch.rand(n) < 0.5, -1.0, 1.0)
    corre = 1 - zoom
    matriz = torch.stack([
        torch.stack([zoom * giro.cos() * voltea, -zoom * giro.sin(), azar(-1, 1) * corre], 1),
        torch.stack([zoom * giro.sin() * voltea, zoom * giro.cos(), azar(-1, 1) * corre], 1),
    ], 1)
    malla = torch.nn.functional.affine_grid(matriz, (n, 3, LADO, LADO), align_corners=False)
    x = torch.nn.functional.grid_sample(x.float() / 255, malla, padding_mode="reflection", align_corners=False)
    luz, contraste, color = (azar(0.75, 1.25)[:, None, None, None] for _ in range(3))
    x = x * luz
    x = (x - x.mean((1, 2, 3), keepdim=True)) * contraste + x.mean((1, 2, 3), keepdim=True)
    gris = x.mean(1, keepdim=True)
    x = ((x - gris) * color + gris).clamp(0, 1)
    return (x - MEDIA[:, None, None]) / DE[:, None, None]


def exportar(red, destino):
    """Guarda la red en enteros de 8 bits (con una escala por filtro) y deja en `red` esos mismos pesos.

    El archivo lleva primero los decimales (escala y sesgo de cada filtro, capa final y centros) y luego los enteros.
    """
    decimales, enteros, capas = [], [], []

    def conv(c, activa):
        w = c.weight.data
        escala = w.abs().amax((1, 2, 3)).clamp(min=1e-8) / 127
        q = (w / escala[:, None, None, None]).round().clamp(-127, 127)
        w.copy_(q * escala[:, None, None, None])
        decimales.extend([escala, c.bias.data])
        enteros.append(q.to(torch.int8).flatten())
        capas.append([c.in_channels, c.out_channels, c.kernel_size[0], c.stride[0], c.groups, activa])

    def bloque(b):
        """Convolución + normalización + activación."""
        b[0] = torch.nn.utils.fusion.fuse_conv_bn_eval(b[0], b[1])
        b[1] = torch.nn.Identity()
        conv(b[0], type(b[2]).__name__ if len(b) > 2 else "")

    red.eval()
    for parte in red.cuerpo:
        if not hasattr(parte, "block"):
            bloque(parte)
            continue
        if parte.use_res_connect:
            capas.append("guarda")
        for b in parte.block:
            if hasattr(b, "fc1"):
                capas.append("atencion")
                conv(b.fc1, "ReLU")
                conv(b.fc2, "Hardsigmoid")
            else:
                bloque(b)
        if parte.use_res_connect:
            capas.append("suma")
    decimales += [red.final.weight.data / red.temperatura, red.final.bias.data / red.temperatura, red.centros]
    f = torch.cat([d.detach().flatten() for d in decimales]).numpy().astype("<f4")
    destino.parent.mkdir(exist_ok=True)
    destino.write_bytes(f.tobytes() + torch.cat(enteros).numpy().tobytes())
    return {"capas": capas, "decimales": len(f)}


def entrenar(red, x, y, xv, yv):
    grupos = [{"params": red.cuerpo.parameters(), "lr": 4e-4}, {"params": red.final.parameters(), "lr": 3e-3}]
    paso = torch.optim.AdamW(grupos, weight_decay=0.02)
    pasos = EPOCAS * (len(x) // LOTE)
    ritmo = torch.optim.lr_scheduler.OneCycleLR(paso, [4e-4, 3e-3], total_steps=pasos, pct_start=0.2)
    mejor = (9.0, None)
    for epoca in range(EPOCAS):
        red.train()
        for ids in torch.randperm(len(x))[: len(x) // LOTE * LOTE].split(LOTE):
            perdida = torch.nn.functional.cross_entropy(red(variar(x[ids]).contiguous(memory_format=torch.channels_last))[0], y[ids], label_smoothing=0.05)
            paso.zero_grad()
            perdida.backward()
            paso.step()
            ritmo.step()
        dice = aplicar(red, xv)[0]
        error = torch.nn.functional.cross_entropy(dice, yv).item()
        print(epoca + 1, round(error, 3), round((dice.argmax(1) == yv).float().mean().item(), 3), flush=True)
        if error < mejor[0]:
            mejor = (error, {k: v.clone() for k, v in red.state_dict().items()})
    red.load_state_dict(mejor[1])


def colores(x):
    """Lo mínimo: cuánto hay de cada color, sin formas."""
    hsv = np.stack([np.array(Image.fromarray(i.permute(1, 2, 0).numpy()).convert("HSV")) for i in x])
    return np.stack([np.concatenate([np.histogram(i[..., c], 16, (0, 256))[0] for c in range(3)]) for i in hsv])


def tapar(x, centro):
    """Tapa el centro (queda el fondo) o el borde (queda la hoja). El recuadro central mide 70 % del lado."""
    a, b = 38, 218
    y = x.clone() if centro else torch.full_like(x, 124)
    if centro:
        y[:, :, a:b, a:b] = 124
    else:
        y[:, :, a:b, a:b] = x[:, :, a:b, a:b]
    return y


def intervalo(ok, vueltas=4000):
    azar = np.random.default_rng(1)
    ok = np.asarray(ok, float)
    return [round(float(v), 3) for v in np.percentile(azar.choice(ok, (vueltas, len(ok))).mean(1), [2.5, 97.5])]


def main(raiz):
    t = time.time()
    torch.manual_seed(7)
    torch.set_num_threads(6)  # con más núcleos esta red pequeña va más lenta
    (x, y, _), (xv, yv, _), (xp, yp, rutas) = (cargar(raiz, p) for p in ("train", "validation", "test"))
    pesos = torch.load(raiz / "base/mobilenet_v3_small-047dcff4.pth", weights_only=True)
    red = Red(pesos).to(memory_format=torch.channels_last)

    # ¿Cuánto se puede acertar sin ver la hoja? Misma red sin ajustar y el mismo clasificador para las tres versiones.
    pistas = {}
    for nombre, f in {"completa": lambda v: v, "solo_fondo": lambda v: tapar(v, True), "solo_centro": lambda v: tapar(v, False)}.items():
        a, b = (torch.nn.functional.normalize(resumir(red, f(v)), dim=1).numpy() for v in (x, xp))
        pistas[nombre] = round(LogisticRegression(C=30, max_iter=3000).fit(a, y).score(b, yp), 3)
    simple = RandomForestClassifier(500, random_state=0).fit(colores(x), y).score(colores(xp), yp)
    print(pistas, "colores", round(simple, 3), round(time.time() - t), "s", flush=True)

    entrenar(red, x, y, xv, yv)
    # Temperatura: que un 80 % signifique 80 %. Se ajusta con validación.
    dice = aplicar(red, xv)[0]
    opciones = torch.linspace(0.4, 3, 53)
    red.temperatura[:] = min(opciones, key=lambda k: torch.nn.functional.cross_entropy(dice / k, yv).item())
    r = torch.nn.functional.normalize(resumir(red, x), dim=1)
    red.centros[:] = torch.nn.functional.normalize(torch.stack([r[y == k].mean(0) for k in range(3)]), dim=1)

    dv, sv = aplicar(red, xv)
    pv = dv.softmax(1).max(1)
    bien = (pv.indices == yv).numpy()
    seguro = next((c for c in np.arange(0.4, 0.96, 0.05) if bien[pv.values.numpy() >= c].mean() >= 0.97), 0.95)
    ajeno = float(np.quantile(sv.numpy(), 0.01))

    # Desde aquí se usan los pesos de 8 bits: lo que se mide es lo que corre en la web.
    red_web = exportar(red, AQUI.parent / "public/modelos/hojas.bin")
    dp, sp = aplicar(red, xp)
    p = dp.softmax(1).numpy()
    ok = p.argmax(1) == yp.numpy()
    acepta = (p.max(1) >= seguro) & (sp.numpy() >= ajeno)
    enferma = yp.numpy() > 0
    resultados = {
        "fotos": [len(x), len(xv), len(xp)],
        "aciertos": round(float(ok.mean()), 3),
        "ic95": intervalo(ok),
        "aciertos_validacion": round(float(bien.mean()), 3),
        "colores": round(simple, 3),
        "pistas": pistas,
        "confusion": confusion_matrix(yp, p.argmax(1)).tolist(),
        "enferma_detectada": round(float((p.argmax(1) > 0)[enferma].mean()), 3),
        "sana_reconocida": round(float((p.argmax(1) == 0)[~enferma].mean()), 3),
        "umbral": round(float(seguro), 2),
        "parecido_minimo": round(ajeno, 3),
        "responde": round(float(acepta.mean()), 3),
        "aciertos_si_responde": round(float(ok[acepta].mean()), 3),
        "temperatura": round(red.temperatura.item(), 2),
    }
    torch.save(red.state_dict(), raiz / "red.pt")
    np.savez(raiz / "prueba.npz", p=p, parecido=sp.numpy(), y=yp.numpy(), rutas=[str(r) for r in rutas])
    (AQUI / "resultados.json").write_text(json.dumps(resultados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (AQUI.parent / "src/data/hojas-demo.json").write_text(json.dumps({**red_web, "resultados": resultados}) + "\n", encoding="utf-8")
    print(json.dumps(resultados, ensure_ascii=False), round(time.time() - t), "s")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
