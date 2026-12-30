# ¿Qué tiene esta hoja?

Reconoce mancha angular y roya en hojas de fréjol. Demo: [¿Qué tiene esta hoja?](https://kevinsiq.github.io/lab/hojas-de-frejol/)

| En 128 fotos de prueba | Aciertos |
|---|---|
| Red ajustada (pesos de 8 bits, la que corre en la web) | 96 % (IC 95 %: 92 a 99) |
| La misma, con el borde de otra foto | 90 % |
| La misma, viendo solo el borde | 57 % |
| Solo colores (bosque aleatorio) | 79 % |

```bash
pip install torch torchvision scikit-learn pillow
python modelo.py carpeta     # entrena, mide y exporta (unos 2 minutos sin tarjeta gráfica)
python pruebas.py carpeta    # fondo e imágenes ajenas
python ejemplos.py carpeta   # fotos que se ven en la web
```

La carpeta lleva `fotos/train`, `fotos/validation`, `fotos/test` y `base/mobilenet_v3_small-047dcff4.pth` ([PyTorch](https://download.pytorch.org/models/mobilenet_v3_small-047dcff4.pth)).

## Datos

[ibean](https://github.com/AI-Lab-Makerere/ibean), Makerere AI Lab y NaCRRI, licencia MIT, Copyright (c) 2020 AIR Lab Makerere University. Descarga: https://huggingface.co/datasets/AI-Lab-Makerere/beans. Las seis fotos de `public/lab/hojas/` salen de ahí, reducidas a 320 px.

La licencia MIT de las fotos:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
