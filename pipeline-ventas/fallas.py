"""¿Y si un paso falla? Tres accidentes comunes, con y sin protección. Usa el mismo pipeline.

    python fallas.py
"""
import pandas as pd

from pipeline import AQUI, bronze, controles, gold, silver

ESPERADOS = {p.name for p in (AQUI / "datos").glob("*.csv")}
MAXIMO = 50  # Ningún producto de la cafetería cuesta más que esto ni se vende en más unidades.


def publicar(b, protegido=True):
    """El total que saldría en el reporte. Con protección, se detiene si algo no cuadra."""
    if protegido:
        faltan = ESPERADOS - set(b.archivo)
        if faltan:
            raise ValueError("no llegó " + ", ".join(sorted(faltan)))
    s, aparte = silver(b)
    if protegido and (s[["cantidad", "precio"]] > MAXIMO).any().any():
        raise ValueError("hay precios o cantidades fuera de rango")
    g = gold(s)
    if protegido:
        controles(b, s, aparte, g)
    return float(s.monto.sum())


def sin_llave(b):
    """Carga que solo agrega filas al final, sin mirar si la venta ya estaba."""
    s, _ = silver(b)
    mitad = s.head(len(s) // 2)
    return float(pd.concat([mitad, s]).monto.sum())


def sin_punto(b):
    """La web cambió su formato: el precio llega en centavos."""
    b = b.copy()
    w = b.archivo == "web.csv"
    b.loc[w, "precio"] = b.loc[w, "precio"].str.replace(".", "", regex=False)
    return b


if __name__ == "__main__":
    b = bronze()
    bien = publicar(b)
    print("correcto", round(bien, 2))
    print("sin el archivo de la web", round(publicar(b[b.archivo != "web.csv"], False), 2))
    print("cortado a la mitad y repetido, sin llave", round(sin_llave(b), 2))
    # Con llave: volver a cargar todo sobre lo ya cargado no cambia el total.
    assert abs(publicar(pd.concat([b.head(len(b) // 2), b], ignore_index=True)) - bien) < 0.01
    print("precio en centavos", round(publicar(sin_punto(b), False), 2))
    for malo in (b[b.archivo != "web.csv"], sin_punto(b)):
        try:
            publicar(malo)
            raise SystemExit("La protección no detuvo el pipeline")
        except ValueError as e:
            print("detenido:", e)
