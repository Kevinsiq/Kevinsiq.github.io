# ¿Qué opinan mis clientes?

Demo: [opiniones-de-clientes](https://kevinsiq.github.io/lab/opiniones-de-clientes/). Regresión logística sobre palabras. Acierta el 92 % en 1.278 opiniones no vistas, y el 96 % cuando aparta las dudosas.

```bash
pip install numpy pandas scikit-learn
python modelo.py ES-data-v2.txt AR-data-v1.txt
```

Escribe `src/data/opiniones-demo.json` y `opiniones-modelo.json`, que usa `src/lib/opinions.ts`. Los textos no se suben. Datos de alttal (CC BY 2.0): [España](https://huggingface.co/datasets/alttal/SA_opiniones_indumentaria_ES_Espanya) y [Argentina](https://huggingface.co/datasets/alttal/SA_opiniones_indumentaria_ES_Argentina).
