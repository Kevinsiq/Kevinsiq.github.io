"""¿Cómo aprende un modelo? La misma red que src/lib/net.ts, con PyTorch.

    pip install numpy torch
    python red.py    # escribe src/data/red-demo.json

Dos entradas, dos capas de neuronas y una salida. Se repite 40 veces por caso para no fiarse de una sola.
"""
import json
from pathlib import Path

import numpy as np
import torch

PASOS, RITMO, N, NUEVOS = 600, 0.03, 60, 400


def puntos(a, forma, n, error):
    y = np.arange(n) % 2
    r = a.random(n)
    if forma == "lunas":
        t = np.pi * r
        x = np.column_stack([np.where(y, 1 - np.cos(t), np.cos(t)) - 0.5, np.where(y, 0.5 - np.sin(t), np.sin(t)) - 0.25])
    else:
        t = 2 * np.pi * r
        x = np.column_stack([np.cos(t), np.sin(t)]) * np.where(y, 0.35, 1.1)[:, None]
    x = x + a.normal(size=x.shape) * 0.16
    # `error`: parte de los ejemplos con la respuesta equivocada.
    return x, np.where(a.random(n) < error, 1 - y, y)


def entrenar(x, y, k, semilla, pasos=PASOS):
    g = torch.Generator().manual_seed(semilla)
    cap = [(2, k), (k, k), (k, 1)]
    W = [(torch.randn(s, e, generator=g, dtype=torch.float64) / e**0.5).requires_grad_() for e, s in cap]
    B = [torch.zeros(s, dtype=torch.float64, requires_grad=True) for _, s in cap]
    f = lambda x: (torch.tanh(torch.tanh(x @ W[0].T + B[0]) @ W[1].T + B[1]) @ W[2].T + B[2]).squeeze(1)
    X, Y = torch.tensor(x), torch.tensor(y, dtype=torch.float64)
    o = torch.optim.Adam(W + B, lr=RITMO)
    for _ in range(pasos):
        o.zero_grad()
        torch.nn.functional.binary_cross_entropy_with_logits(f(X), Y).backward()
        o.step()
    return lambda x: (f(torch.tensor(x)) > 0).detach().numpy()


if __name__ == "__main__":
    torch.set_num_threads(4)
    r = {}
    for forma in ("lunas", "anillo"):
        for error in (0, 0.15):
            for k in (1, 3, 10):
                v = []
                for s in range(40):
                    a = np.random.default_rng(s)
                    x, y = puntos(a, forma, N, error)
                    q, z = puntos(a, forma, NUEVOS, 0)
                    p = entrenar(x, y, k, s)
                    v.append([(p(x) == y).mean(), (p(q) == z).mean()])
                r[f"{forma}-{error}-{k}"] = [round(float(m), 3) for m in np.mean(v, 0)]
                print(forma, error, k, r[f"{forma}-{error}-{k}"], flush=True)
    (Path(__file__).parents[1] / "src/data/red-demo.json").write_text(json.dumps(r), encoding="utf-8")
