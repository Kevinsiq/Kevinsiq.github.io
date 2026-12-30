# ¿Funcionó el impuesto?

Efecto del impuesto al tabaco de California (1988) con control sintético. Demo: [¿Funcionó el impuesto?](https://kevinsiq.github.io/lab/impuesto-y-tabaco/)

| Método | Cajetillas por persona al año |
|---|---|
| Antes y después | −55,9 |
| Contra el promedio de 38 estados | −27,4 |
| Control sintético | −19,5 |

Pruebas: tercer cambio más brusco entre 39 estados (p = 0,08); impuesto falso en 1980, −3,2; al quitar un estado, de −20,5 a −17,9.

```bash
pip install numpy pandas scipy
python modelo.py tabaco.csv
```

## Datos

*The Tax Burden on Tobacco, 1970-2019*, Orzechowski y Walker, publicado por el CDC: https://data.cdc.gov/d/7nwe-3aj9. Licencia ODC-BY. Descarga el CSV de esa página; el programa espera estos nombres de columna, en minúsculas: `locationabbr`, `locationdesc`, `year`, `submeasuredesc`, `data_value`. La API los entrega así: https://data.cdc.gov/resource/7nwe-3aj9.csv?$limit=20000

Caso original: Abadie, Diamond y Hainmueller (2010), https://doi.org/10.1198/jasa.2009.ap08746.
