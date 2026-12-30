"""Arma el PDF de la guía y la hoja con el árbol, a partir de los mismos JSON que usa la web.

    python pdf.py carpeta_de_salida      # necesita Google Chrome
"""
import json
import math
import re
import subprocess
import sys
import tempfile
from base64 import b64encode
from html import escape
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
T = json.loads((RAIZ / "src/data/guia-tesis-textos.json").read_text(encoding="utf-8"))
E = json.loads((RAIZ / "src/data/guia-tesis.json").read_text(encoding="utf-8"))
P = T["pruebas"]
WEB = "kevinsiq.github.io"
PAGINA = dict(welch=4, mannwhitney=4, anova=4, kruskal=5, chi2=5, pairedt=6, wilcoxon=6, rmanova=6, friedman=7, mcnemar=7, cochran=7, pearson=8, spearman=8, linear=8, ordinal=9, logistic=9)

ARBOL = [
    ("Comparar grupos distintos", [("Un número", [("2 grupos", "welch"), ("3 o más", "anova")]), ("Del 1 al 5", [("2 grupos", "mannwhitney"), ("3 o más", "kruskal")]), ("Una categoría", [("2 o más", "chi2")])]),
    ("Comparar a las mismas personas", [("Un número", [("2 momentos", "pairedt"), ("3 o más", "rmanova")]), ("Del 1 al 5", [("2 momentos", "wilcoxon"), ("3 o más", "friedman")]), ("Sí o no", [("2 momentos", "mcnemar"), ("3 o más", "cochran")])]),
    ("Ver si dos variables se relacionan", [("Dos números", [("", "pearson")]), ("Alguna del 1 al 5", [("", "spearman")]), ("Dos categorías", [("", "chi2")])]),
    ("Explicar un resultado con varias variables", [("Un número", [("", "linear")]), ("Del 1 al 5", [("", "ordinal")]), ("Sí o no", [("", "logistic")])]),
]


def arbol(paginas, alto=38):
    """Árbol horizontal en SVG: pregunta, medida, grupos y prueba."""
    salto = 14
    y, piezas, lineas = 34, [], []
    curva = lambda x1, y1, x2, y2: f'<path d="M{x1} {y1:.0f}H{x1 + 16}V{y2:.0f}H{x2}"/>'
    for titulo, medidas in ARBOL:
        centros = []
        for medida, hojas in medidas:
            ys = []
            for grupos, prueba in hojas:
                ys.append(y)
                pag = f'<text class="pg" x="752" y="{y + 5}" text-anchor="end">p. {PAGINA[prueba]}</text>' if paginas else ""
                piezas.append(f'<rect class="hoja" x="510" y="{y - 15}" width="250" height="30" rx="8"/><text class="b" x="522" y="{y + 5}">{P[prueba]["nombre"].replace(" de independencia", "")}</text>{pag}')
                if grupos:
                    piezas.append(f'<text class="g" x="402" y="{y - 5}">{grupos}</text>')
                y += alto
            c = sum(ys) / len(ys)
            centros.append(c)
            piezas.append(f'<rect class="medida" x="238" y="{c - 15:.0f}" width="140" height="30" rx="15"/><text x="308" y="{c + 5:.0f}" text-anchor="middle">{medida}</text>')
            lineas += [curva(378, c, 510, k) if k != c else f'<path d="M378 {c:.0f}H510"/>' for k in ys]
        c = sum(centros) / len(centros)
        pal, filas = titulo.split(), [""]
        for w in pal:
            if len(filas[-1]) + len(w) > 19:
                filas.append("")
            filas[-1] = (filas[-1] + " " + w).strip()
        h = 24 + 18 * len(filas)
        piezas.append(f'<rect class="meta" x="0" y="{c - h / 2:.0f}" width="180" height="{h}" rx="10"/>' + "".join(f'<text class="m" x="90" y="{c - (len(filas) - 1) * 9 + i * 18 + 5:.0f}" text-anchor="middle">{f}</text>' for i, f in enumerate(filas)))
        lineas += [curva(180, c, 238, k) if abs(k - c) > 1 else f'<path d="M180 {c:.0f}H238"/>' for k in centros]
        y += salto
    cab = "".join(f'<text class="c" x="{x}" y="8" text-anchor="middle">{t}</text>' for x, t in ((90, "¿Qué quieres hacer?"), (308, "¿Qué mides?"), (436, "¿Cuántos?"), (635, "Tu prueba")))
    return f'<svg class="arbol" viewBox="0 -8 760 {y - salto - 8}"><g class="l">{"".join(lineas)}</g>{cab}{"".join(piezas)}</svg>'


def juntos(t):
    """Evita que un número quede separado de su símbolo al final de una línea."""
    return re.sub(r" ([=<%]) ", "\u00a0\\1\u00a0", t).replace("IC 95 %", "IC\u00a095\u00a0%").replace(" %", "\u00a0%")


def muestra(N):
    """Encuesta para estimar un porcentaje, con 95 % de confianza y 5 puntos de margen."""
    n0 = 1.959964**2 * 0.25 / 0.05**2
    return math.ceil(n0 / (1 + (n0 - 1) / N) if N else n0)


def prueba(k):
    t, e = P[k], E[k]
    cab, *filas = e["tabla"]
    tabla = "<table><tr>" + "".join(f"<th>{c}</th>" for c in cab) + "</tr>" + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in f) + "</tr>" for f in filas) + "</table>"
    return f'''<article><h3>{t["nombre"]}</h3><p class="cuando">{t["cuando"]}</p>
<div class="dos"><div><p class="et">Ejemplo</p><p>{t["ejemplo"]}</p>{tabla}</div>
<div><p class="et">Revisa antes</p><p>{t["revisa"]}</p><p class="et">Ojo</p><p>{t["ojo"]}</p></div></div>
<div class="frase"><p class="et">Así se escribe</p><p>{juntos(e["texto"])}</p></div>
<p class="r"><span>En R</span><code>{escape(t["r"])}</code></p></article>'''


def pagina(n, cuerpo, clase=""):
    return f'<section class="{clase}">{cuerpo}<footer><span>{T["titulo"]}</span><span>{n}</span></footer></section>'


def pares(lista):
    return "".join(f"<h3>{a}</h3><p>{b}</p>" for a, b in lista)


fuentes = "".join(f"@font-face{{font-family:{f};font-weight:{w};src:url(data:font/woff2;base64,{b64encode((RAIZ / 'node_modules/@fontsource' / d / 'files' / f'{d}-latin-{w}-normal.woff2').read_bytes()).decode()})}}" for f, d, w in (("Plex", "ibm-plex-sans", 400), ("Plex", "ibm-plex-sans", 600), ("Mono", "ibm-plex-mono", 400)))
CSS = fuentes + """
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0}
body{font:400 10pt/1.42 Plex,'Segoe UI',Arial,sans-serif;color:#08131f;-webkit-print-color-adjust:exact}
section{position:relative;width:210mm;height:296.9mm;padding:13mm 17mm 17mm;page-break-after:always;overflow:hidden}
section:last-child{page-break-after:auto}
footer{position:absolute;left:17mm;right:17mm;bottom:8mm;display:flex;justify-content:space-between;color:#4a5c6b;font-size:8.5pt}
h2{font-size:21pt;line-height:1.1;letter-spacing:-.02em;margin-bottom:4mm}h3{font-size:12.5pt;line-height:1.2}
p+h3,ol+h3,ul+h3{margin-top:5mm}h3+p{margin-top:1mm}.txt{font-size:11pt}.txt h2+p{margin-bottom:5mm}
.mu{font-size:10.5pt;margin-top:3mm}.mu td,.mu th{padding:1.5mm 2mm 1.5mm 0}article{border-top:1px solid #cdd8e0;padding:2.8mm 0 3mm}h2+article{border:0;padding-top:0}
.cuando{color:#4a5c6b;margin-bottom:2mm}.dos{display:grid;grid-template-columns:1fr 1fr;gap:7mm}
.et{font-size:8.5pt;font-weight:600;color:#36506a}.dos .et:not(:first-child){margin-top:1.6mm}
table{border-collapse:collapse;width:100%;margin-top:1.5mm;font-size:9pt}th{text-align:left;color:#4a5c6b;font-weight:600}td,th{border-bottom:1px solid #cdd8e0;padding:.7mm 1.5mm .7mm 0}
.frase{background:#e8eff3;border-radius:2.5mm;padding:2.2mm 3.5mm;margin-top:2.6mm}
.r{margin-top:1.8mm;font-size:8.5pt;color:#4a5c6b}.r span{font-weight:600;margin-right:2mm}code{font-family:Mono,Consolas,monospace;color:#08131f}
.portada{background:#08131f;color:#e8eff3;padding:30mm 20mm}.portada h1{font-size:50pt;line-height:1;letter-spacing:-.04em;max-width:150mm;margin-top:52mm}
.portada .b1{font-size:15pt;line-height:1.4;max-width:135mm;margin-top:10mm;color:#aebdc9}.portada .quien{position:absolute;left:20mm;bottom:24mm;font-size:11.5pt;line-height:1.5}
.portada footer{display:none}.portada:before{content:'';position:absolute;inset:0;background:radial-gradient(60% 45% at 95% 12%,#5f7f98aa,transparent 75%)}.portada>*{position:relative}.portada .quien{position:absolute}
.pregs{counter-reset:a;display:grid;gap:3mm;margin-bottom:7mm;padding:0;list-style:none}.pregs li{counter-increment:a;display:grid;grid-template-columns:9mm 1fr;background:#e8eff3;border-radius:3mm;padding:3.5mm 4mm}.pregs li:before{content:counter(a);font-size:17pt;font-weight:600;color:#36506a;line-height:1.1}
.arbol{width:100%;font-size:13px;margin-top:2mm}.arbol text{fill:#08131f}.arbol .l path{fill:none;stroke:#aebdc9;stroke-width:1.5}.arbol .meta{fill:#08131f}.arbol .m{fill:#fff;font-weight:600}.arbol .medida{fill:#d9e4eb}.arbol .hoja{fill:#fff;stroke:#36506a;stroke-width:1.2}.arbol .b,.arbol .c{font-weight:600}.arbol .c{fill:#36506a}.arbol .g,.arbol .pg{font-size:11.5px;fill:#4a5c6b}
.caja{border:1.5px solid #36506a;border-radius:3mm;padding:4.5mm 5mm;margin-top:4mm;font-size:10.5pt}
ul,ol.n{padding-left:5mm}li{margin-bottom:1.2mm}.pregs li{margin:0}.fin{font-size:10.5pt}.fin h3{margin-top:5mm;margin-bottom:1.5mm}.mini{font-size:8.5pt;color:#4a5c6b}
.hoja1 .tres{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin-top:4mm;font-size:9.5pt}.hoja1 .tres div{background:#e8eff3;border-radius:3mm;padding:3mm 3.5mm}.hoja1 .tres b{display:block}
a{color:inherit;white-space:nowrap}
"""


def documento(titulo, cuerpo):
    return f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>{titulo}</title><style>{CSS}</style></head><body>{cuerpo}</body></html>'


def enlace(ruta=""):
    texto = f"{WEB}/{ruta}".rstrip("/")
    return f'<a href="https://{WEB}/{ruta}">{texto}</a>'


def tabla_muestra():
    casos = [("100", 100), ("500", 500), ("1.000", 1000), ("5.000", 5000), ("No la sé o es muy grande", 0)]
    return "<h3>¿A cuántas personas encuesto?</h3><p>Para estimar un porcentaje con 5 puntos de margen y 95 % de confianza, eligiendo al azar:</p><table class=mu><tr><th>Tu población</th>" + "".join(f"<td>{a}</td>" for a, _ in casos) + "</tr><tr><th>Encuestas</th>" + "".join(f"<td><b>{muestra(b)}</b></td>" for _, b in casos) + "</tr></table>"


def guia():
    g = {x["id"]: x for x in T["grupos"]}
    art = lambda *ks: "".join(prueba(k) for k in ks)
    elegir = "kobalytics/que-prueba-uso/"
    return "".join([
        f'<section class="portada"><p>Guía gratuita</p><h1>{T["titulo"]}</h1><p class="b1">{T["bajada"]}</p><p class="quien"><b>Kevin Iza</b><br>Ingeniero estadístico<br>{enlace()}</p></section>',
        pagina(2, f'<h2>Tres preguntas eligen tu prueba</h2><ol class="pregs">{"".join(f"<li><div><b>{a}</b><br>{b}</div></li>" for a, b in T["preguntas"])}</ol><h2>Antes de elegir</h2>{pares(T["antes"])}{tabla_muestra()}', "txt"),
        pagina(3, f'<h2>El árbol: sigue tu respuesta</h2>{arbol(True, 44)}<div class="caja"><b>¿Tu número tiene valores extremos y pocos casos?</b> Usa la prueba de la fila «Del 1 al 5» de la misma rama. Trabajan con el orden y resisten mejor los extremos.<br><b>¿Prefieres que te guíe la web?</b> Responde las tres preguntas en {enlace(elegir)}</div>'),
        pagina(4, f'<h2>{g["comparar"]["titulo"]}</h2>{art("welch", "mannwhitney", "anova")}'),
        pagina(5, f'<h2>{g["comparar"]["titulo"]}</h2>{art("kruskal", "chi2")}<div class="caja"><h3>¿Por qué «con corrección»?</h3><p>Con tres grupos haces tres comparaciones, y con cinco, diez. Si no hay ninguna diferencia real, cada una tiene 5 % de riesgo de dar una falsa. Con diez, el riesgo de encontrar al menos una puede llegar al 40 %. Tukey, Holm o Bonferroni lo controlan. En tu tesis, di cuál usaste.</p></div>'),
        pagina(6, f'<h2>{g["momentos"]["titulo"]}</h2>{art("pairedt", "wilcoxon", "rmanova")}'),
        pagina(7, f'<h2>{g["momentos"]["titulo"]}</h2>{art("friedman", "mcnemar", "cochran")}'),
        pagina(8, f'<h2>{g["relacion"]["titulo"]}</h2>{art("pearson", "spearman")}<h2 style="margin-top:3mm">{g["explicar"]["titulo"]}</h2>{art("linear")}'),
        pagina(9, f'<h2>{g["explicar"]["titulo"]}</h2>{art("ordinal", "logistic")}<div class="caja"><h2 style="font-size:15pt;margin-bottom:3mm">Cómo leer el resultado</h2>{pares(T["leer"])}</div>'),
        pagina(10, f'<h2>Antes de entregar</h2><h3>Errores que un tribunal nota</h3><ul>{"".join(f"<li>{x}</li>" for x in T["errores"])}</ul><h3>Tu capítulo de resultados debe decir</h3><ul>{"".join(f"<li>{x}</li>" for x in T["lista"])}</ul><h3>Herramientas gratis</h3><p>Elige tu prueba y calcula tu muestra: {enlace(elegir)}<br>Revisa si tu cuestionario es fiable: {enlace("lab/analisis-de-cuestionario/")}</p><h3>Fuentes</h3>{"".join(f"<p class=mini>{x}</p>" for x in T["fuentes"])}<p class="mini" style="margin-top:4mm">{T["nota"]} Esta guía orienta; no reemplaza a tu tutor ni las normas de tu universidad.</p>', "fin"),
    ])


def hoja():
    tres = [("Si no hay diferencia", "Escribe «no se encontró», nunca «son iguales»."), ("Reporta siempre", "Cuánto, en qué dirección, el estadístico y p."), ("Relación no es causa", "Para hablar de causa importa cómo diseñaste el estudio.")]
    return f'<section class="hoja1"><h2>{T["titulo"]}</h2>{arbol(False, 46)}<div class="tres">{"".join(f"<div><b>{a}</b>{b}</div>" for a, b in tres)}</div><footer><span>Kevin Iza, ingeniero estadístico</span><span>{enlace()}</span></footer></section>'


if __name__ == "__main__":
    salida = Path(sys.argv[1]).resolve()
    salida.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        for nombre, titulo, cuerpo in (("guia-que-prueba-uso", T["titulo"], guia()), ("hoja-arbol-de-pruebas", "Árbol para elegir tu prueba", hoja())):
            html = Path(tmp) / f"{nombre}.html"
            html.write_text(documento(titulo, cuerpo), encoding="utf-8")
            subprocess.run([CHROME, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp}/p", "--no-pdf-header-footer", f"--print-to-pdf={salida / (nombre + '.pdf')}", html.as_uri()], check=True, capture_output=True, timeout=50)
