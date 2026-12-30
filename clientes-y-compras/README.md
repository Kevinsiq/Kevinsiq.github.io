# Tipos de clientes y productos que se compran juntos

Demos: [tipos-de-clientes](https://kevinsiq.github.io/lab/tipos-de-clientes/) y [que-se-compra-junto](https://kevinsiq.github.io/lab/que-se-compra-junto/).

Se aprende con nueve meses de ventas y se comprueba con los tres siguientes:

- Cuatro grupos de clientes (K-means): volvió el 94 % de los fieles y el 38 % de los alejados.
- Tres sugerencias por producto: al menos una acierta el 54 % de las veces, frente al 32 % de sugerir lo más vendido.

```bash
pip install numpy pandas scikit-learn openpyxl
python analisis.py "Online Retail.xlsx"   # escribe src/data/clientes-demo.json y canasta-demo.json
```

Datos: Chen, D. (2015), [Online Retail](https://doi.org/10.24432/C5BW33), UCI Machine Learning Repository (CC BY 4.0). El archivo no se sube.
