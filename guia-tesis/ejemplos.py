"""Un ejemplo resuelto por prueba para la guía de tesis. Datos inventados, cálculos reales.

    pip install numpy pandas scipy statsmodels
    python ejemplos.py      # escribe src/data/guia-tesis.json
"""
import itertools
import json
from pathlib import Path

import numpy as np
import pandas as pd
import statsmodels.formula.api as smf
from scipy import stats as st
from statsmodels.miscmodels.ordinal_model import OrderedModel
from statsmodels.stats.contingency_tables import cochrans_q, mcnemar
from statsmodels.stats.multitest import multipletests
from statsmodels.stats.outliers_influence import variance_inflation_factor

azar = np.random.default_rng


def n(x, d=2):
    return f"{x:.{d}f}".replace(".", ",").replace("-", "−")


def p(x):
    return "p < 0,001" if x < 0.001 else f"p = {n(x, 3)}"


def ic(a, b, d=2):
    return f"IC 95 % [{n(a, d)}; {n(b, d)}]"


def pct(x):
    return f"{int(x * 100 + 0.5)} %"


def likert(a, probs, k):
    return a.choice(np.arange(1, 6), size=k, p=probs)


def mitad(v):
    return n(np.median(v), 0 if np.median(v) % 1 == 0 else 1)


def welch():
    a = azar(4)
    x, y = a.normal(7.6, 1.2, 35).round(1), a.normal(6.7, 1.5, 38).round(1)
    r = st.ttest_ind(x, y, equal_var=False)
    c = r.confidence_interval()
    d = x.mean() - y.mean()
    return dict(
        tabla=[["Grupo", "n", "Media", "Desv. est."], ["Con tutoría", "35", n(x.mean()), n(x.std(ddof=1))], ["Sin tutoría", "38", n(y.mean()), n(y.std(ddof=1))]],
        p=r.pvalue,
        texto=f"El grupo con tutoría obtuvo una nota más alta (M = {n(x.mean())}, DE = {n(x.std(ddof=1))}) que el grupo sin tutoría (M = {n(y.mean())}, DE = {n(y.std(ddof=1))}). La diferencia fue de {n(d)} puntos, {ic(c.low, c.high)}, t({n(r.df, 1)}) = {n(r.statistic)}, {p(r.pvalue)}.",
    )


def mannwhitney(semilla=11):
    a = azar(semilla)
    x, y = likert(a, [.06, .14, .3, .32, .18], 42), likert(a, [.08, .18, .3, .28, .16], 45)
    r = st.mannwhitneyu(x, y)
    b = 2 * r.statistic / (len(x) * len(y)) - 1
    return dict(
        tabla=[["Jornada", "n", "Mediana", "De acuerdo (4 o 5)"], ["Matutina", "42", mitad(x), pct((x >= 4).mean())], ["Nocturna", "45", mitad(y), pct((y >= 4).mean())]],
        p=r.pvalue,
        texto=f"No se encontró una diferencia estadísticamente significativa en la satisfacción entre la jornada matutina (Mdn = {mitad(x)}) y la nocturna (Mdn = {mitad(y)}), U = {n(r.statistic, 1)}, {p(r.pvalue)}, correlación biserial de rangos = {n(b)}.",
    )


def anova(semilla=0):
    a = azar(semilla)
    g = {"Químico": a.normal(24.5, 3, 20), "Orgánico": a.normal(23.6, 3, 20), "Ninguno": a.normal(20.4, 3, 20)}
    v = list(g.values())
    r = st.f_oneway(*v)
    t = np.concatenate(v)
    eta = sum(len(x) * (x.mean() - t.mean()) ** 2 for x in v) / ((t - t.mean()) ** 2).sum()
    tk = st.tukey_hsd(*v).pvalue
    return dict(
        tabla=[["Abono", "n", "Media (kg)", "Desv. est."]] + [[k, "20", n(x.mean(), 1), n(x.std(ddof=1), 1)] for k, x in g.items()],
        p=r.pvalue,
        pares=[tk[0, 1], tk[0, 2], tk[1, 2]],
        texto=f"El rendimiento por parcela fue distinto según el abono, F(2, 57) = {n(r.statistic)}, {p(r.pvalue)}, η² = {n(eta)}. Según Tukey, las parcelas sin abono rindieron menos que las de abono químico ({p(tk[0, 2])}) y orgánico ({p(tk[1, 2])}). Entre estos dos no se encontró diferencia ({p(tk[0, 1])}).",
    )


def kruskal(semilla=0):
    a = azar(semilla)
    g = {"Ingeniería": likert(a, [.05, .1, .2, .35, .3], 40), "Derecho": likert(a, [.2, .3, .25, .17, .08], 38), "Medicina": likert(a, [.06, .12, .22, .35, .25], 41)}
    v = list(g.values())
    r = st.kruskal(*v)
    # Comparaciones de Dunn con corrección de Holm.
    t = np.concatenate(v)
    rk = st.rankdata(t)
    N = len(t)
    _, c = np.unique(t, return_counts=True)
    s2 = N * (N + 1) / 12 - (c**3 - c).sum() / (12 * (N - 1))
    lim = np.cumsum([0] + [len(x) for x in v])
    m = [rk[lim[i]: lim[i + 1]].mean() for i in range(3)]
    bruto = [2 * st.norm.sf(abs(m[i] - m[j]) / np.sqrt(s2 * (1 / len(v[i]) + 1 / len(v[j])))) for i, j in itertools.combinations(range(3), 2)]
    ph = multipletests(bruto, method="holm")[1]
    return dict(
        tabla=[["Carrera", "n", "Mediana", "De acuerdo (4 o 5)"]] + [[k, str(len(x)), mitad(x), pct((x >= 4).mean())] for k, x in g.items()],
        p=r.pvalue,
        pares=list(ph),
        texto=f"El acuerdo con las clases virtuales fue distinto según la carrera, H(2) = {n(r.statistic)}, {p(r.pvalue)}. Según las comparaciones de Dunn con corrección de Holm, en Derecho fue menor que en Ingeniería ({p(ph[0])}) y Medicina ({p(ph[2])}). Entre estas dos no se encontró diferencia ({p(ph[1])}).",
    )


def chi2():
    o = np.array([[48, 32], [72, 18]])
    r = st.chi2_contingency(o, correction=False)
    v = np.sqrt(r.statistic / o.sum())
    return dict(
        tabla=[["", "Aprobó", "No aprobó", "% que aprobó"], ["Trabaja", "48", "32", pct(48 / 80)], ["No trabaja", "72", "18", pct(72 / 90)]],
        p=r.pvalue,
        minimo=float(r.expected_freq.min()),
        texto=f"Aprobó el {pct(48 / 80)} de quienes trabajan y el {pct(72 / 90)} de quienes no trabajan. Las dos variables están asociadas, χ²(1, N = 170) = {n(r.statistic)}, {p(r.pvalue)}, V de Cramér = {n(v)}.",
    )


def pairedt():
    a = azar(6)
    x = a.normal(142, 11, 30).round()
    y = (x - a.normal(6, 9, 30)).round()
    d = y - x
    r = st.ttest_rel(y, x)
    c = r.confidence_interval()
    return dict(
        tabla=[["Momento", "n", "Media (mmHg)", "Desv. est."], ["Antes", "30", n(x.mean(), 1), n(x.std(ddof=1), 1)], ["Después", "30", n(y.mean(), 1), n(y.std(ddof=1), 1)]],
        p=r.pvalue,
        texto=f"La presión sistólica bajó en promedio {n(-d.mean(), 1)} mmHg después del programa, {ic(-c.high, -c.low, 1)}, t(29) = {n(-r.statistic)}, {p(r.pvalue)}.",
    )


def wilcoxon():
    a = azar(5)
    x = likert(a, [.03, .1, .25, .37, .25], 36)
    y = np.clip(x - a.choice([-1, 0, 1, 2], size=36, p=[.12, .36, .38, .14]), 1, 5)
    d = x - y
    z = d[d != 0]
    r = st.wilcoxon(x, y, method="approx", correction=False)
    rk = st.rankdata(abs(z))
    b = (rk[z > 0].sum() - rk[z < 0].sum()) / rk.sum()
    return dict(
        tabla=[["Cambio", "Personas"], ["Bajó su estrés", str((d > 0).sum())], ["Subió", str((d < 0).sum())], ["Quedó igual", str((d == 0).sum())]],
        p=r.pvalue,
        texto=f"El estrés percibido bajó después del taller (Mdn antes = {mitad(x)}, Mdn después = {mitad(y)}), W = {n(r.statistic, 1)}, {p(r.pvalue)}, correlación biserial de rangos = {n(b)}. De 36 personas, en {(d > 0).sum()} bajó, en {(d < 0).sum()} subió y en {(d == 0).sum()} no cambió.",
    )


def rmanova():
    a = azar(7)
    k, m = 28, 3
    base = a.normal(50, 8, k)
    Y = np.column_stack([base + a.normal(q, s, k) for q, s in ((0, 4), (4, 4.5), (5.5, 6))]).round()
    g = Y.mean()
    sc = k * ((Y.mean(0) - g) ** 2).sum()
    se = ((Y - Y.mean(1, keepdims=True) - Y.mean(0) + g) ** 2).sum()
    F = (sc / (m - 1)) / (se / ((m - 1) * (k - 1)))
    S = np.cov(Y.T)
    C = np.eye(m) - 1 / m
    D = C @ S @ C
    eps = np.trace(D) ** 2 / ((m - 1) * (D**2).sum())
    g1, g2 = eps * (m - 1), eps * (m - 1) * (k - 1)
    pv = st.f.sf(F, g1, g2)
    pares = multipletests([st.ttest_rel(Y[:, i], Y[:, j]).pvalue for i, j in itertools.combinations(range(3), 2)], method="holm")[1]
    return dict(
        tabla=[["Momento", "n", "Media", "Desv. est."]] + [[t, "28", n(Y[:, i].mean(), 1), n(Y[:, i].std(ddof=1), 1)] for i, t in enumerate(["Inicio", "Mes 3", "Mes 6"])],
        p=pv,
        pares=list(pares),
        F=F,
        Y=Y.tolist(),
        texto=f"El puntaje de lectura cambió entre los tres momentos, F({n(g1)}; {n(g2)}) = {n(F)}, {p(pv)}, η² parcial = {n(sc / (sc + se))}, con corrección de Greenhouse-Geisser. Con corrección de Holm, subió del inicio al mes 3 ({p(pares[0])}) y al mes 6 ({p(pares[1])}). Entre el mes 3 y el 6 no se encontró cambio ({p(pares[2])}).",
    )


def friedman():
    a = azar(9)
    base = a.normal(0, 0.8, 32)
    Y = np.column_stack([np.clip(np.round(3 + base + a.normal(q, 0.8, 32)), 1, 5) for q in (-0.7, 0.2, 0.5)]).astype(int)
    r = st.friedmanchisquare(*Y.T)
    w = r.statistic / (32 * 2)
    pares = multipletests([st.wilcoxon(Y[:, i], Y[:, j], method="approx").pvalue for i, j in itertools.combinations(range(3), 2)], method="holm")[1]
    return dict(
        tabla=[["Momento", "n", "Mediana", "De acuerdo (4 o 5)"]] + [[t, "32", mitad(Y[:, i]), pct((Y[:, i] >= 4).mean())] for i, t in enumerate(["Semana 1", "Semana 4", "Semana 8"])],
        p=r.pvalue,
        pares=list(pares),
        texto=f"La confianza para hablar en inglés cambió durante el curso, χ²(2) = {n(r.statistic)}, {p(r.pvalue)}, W de Kendall = {n(w)}. Según Wilcoxon con corrección de Holm, fue menor en la semana 1 que en la 4 ({p(pares[0])}) y en la 8 ({p(pares[1])}). Entre la 4 y la 8 no se encontró diferencia ({p(pares[2])}).",
    )


def mcnemar_():
    o = [[34, 6], [19, 41]]  # filas: antes sí, no; columnas: después sí, no
    r = mcnemar(o, exact=True)
    return dict(
        tabla=[["", "Después: sí", "Después: no"], ["Antes: sí", "34", "6"], ["Antes: no", "19", "41"]],
        p=float(r.pvalue),
        texto=f"El uso del casco pasó del {pct(.40)} al {pct(.53)} después de la campaña. De las 25 personas que cambiaron, 19 empezaron a usarlo y 6 lo dejaron, McNemar exacta, {p(r.pvalue)}, N = 100.",
    )


def cochran():
    a = azar(12)
    base = a.normal(0, 1, 60)
    Y = np.column_stack([(base + a.normal(q, 1, 60) > 0).astype(int) for q in (-0.45, 0.35, 0.55)])
    r = cochrans_q(Y)
    pares = multipletests([mcnemar(pd.crosstab(Y[:, i], Y[:, j]).values, exact=True).pvalue for i, j in itertools.combinations(range(3), 2)], method="holm")[1]
    t = Y.mean(0)
    return dict(
        tabla=[["Momento", "n", "Desayunó"]] + [[m, "60", pct(t[i])] for i, m in enumerate(["Marzo", "Junio", "Septiembre"])],
        p=float(r.pvalue),
        pares=list(pares),
        texto=f"El porcentaje de estudiantes que desayuna cambió entre marzo ({pct(t[0])}), junio ({pct(t[1])}) y septiembre ({pct(t[2])}), Q(2) = {n(r.statistic)}, {p(r.pvalue)}, N = 60. Según McNemar con corrección de Holm, en marzo fue menor que en junio ({p(pares[0])}) y septiembre ({p(pares[1])}). Entre estos dos no se encontró diferencia ({p(pares[2])}).",
    )


def pearson():
    a = azar(1)
    x = a.uniform(1, 14, 60)
    y = np.clip(5 + 0.2 * x + a.normal(0, 1.1, 60), 0, 10)
    r = st.pearsonr(x, y)
    c = r.confidence_interval()
    return dict(
        tabla=[["Variable", "n", "Media", "Desv. est."], ["Horas de estudio", "60", n(x.mean(), 1), n(x.std(ddof=1), 1)], ["Nota", "60", n(y.mean(), 1), n(y.std(ddof=1), 1)]],
        p=r.pvalue,
        texto=f"Las horas de estudio y la nota tuvieron una relación positiva, r(58) = {n(r.statistic)}, {ic(c.low, c.high)}, {p(r.pvalue)}.",
    )


def spearman():
    a = azar(2)
    x = np.clip(a.exponential(18, 70), 1, 90).round()
    y = np.clip(np.round(4.8 - 0.75 * np.log(x) / np.log(4) + a.normal(0.3, 0.9, 70)), 1, 5)
    r = st.spearmanr(x, y)
    return dict(
        tabla=[["Variable", "n", "Mediana"], ["Minutos de espera", "70", mitad(x)], ["Satisfacción (1 a 5)", "70", mitad(y)]],
        p=r.pvalue,
        texto=f"A mayor tiempo de espera, menor satisfacción, ρ = {n(r.statistic)}, {p(r.pvalue)}, N = 70.",
    )


def linear():
    a = azar(3)
    k = 120
    d = pd.DataFrame(dict(horas=a.uniform(1, 14, k), asistencia=a.uniform(50, 100, k)))
    d["trabaja"] = a.integers(0, 2, k)
    d["nota"] = 2.6 + 0.12 * d.horas + 0.035 * d.asistencia - 0.5 * d.trabaja + a.normal(0, 1, k)
    m = smf.ols("nota ~ horas + asistencia + trabaja", d).fit()
    c = m.conf_int()
    vif = max(variance_inflation_factor(m.model.exog, i) for i in (1, 2, 3))
    fila = lambda t, v: [t, n(m.params[v]), f"{n(c[0][v])} a {n(c[1][v])}", p(m.pvalues[v]).replace("p = ", "").replace("p < ", "< ")]
    return dict(
        tabla=[["Variable", "Coeficiente", "IC 95 %", "p"], fila("Horas de estudio", "horas"), fila("Asistencia (%)", "asistencia"), fila("Trabaja", "trabaja")],
        p=m.f_pvalue,
        pares=[float(m.pvalues[v]) for v in ("horas", "asistencia", "trabaja")],
        vif=float(vif),
        texto=f"El modelo explicó el {pct(m.rsquared_adj)} de la variación de la nota (R² ajustado = {n(m.rsquared_adj)}), F(3, {int(m.df_resid)}) = {n(m.fvalue)}, {p(m.f_pvalue)}. Con igual asistencia y situación laboral, cada hora semanal más de estudio se asoció con {n(m.params['horas'])} puntos más, {ic(*c.loc['horas'])}, {p(m.pvalues['horas'])}.",
    )


def ordinal():
    a = azar(4)
    k = 200
    d = pd.DataFrame(dict(espera=a.uniform(5, 60, k) / 10, digital=a.integers(0, 2, k)))
    z = -0.35 * d.espera + 0.8 * d.digital + a.logistic(0, 1, k)
    y = pd.Series(pd.cut(z, [-np.inf, -3, -1.6, -0.4, 1, np.inf], labels=[1, 2, 3, 4, 5]))
    m = OrderedModel(y, d, distr="logit").fit(method="bfgs", disp=0)
    c = np.exp(m.conf_int())
    o = np.exp(m.params)
    fila = lambda t, v: [t, n(o[v]), f"{n(c[0][v])} a {n(c[1][v])}", p(m.pvalues[v]).replace("p = ", "").replace("p < ", "< ")]
    return dict(
        tabla=[["Variable", "Odds ratio", "IC 95 %", "p"], fila("Espera (cada 10 min)", "espera"), fila("Turno digital", "digital")],
        p=float(m.pvalues["espera"]),
        pares=[float(m.pvalues["digital"])],
        texto=f"Con igual tipo de turno, cada 10 minutos más de espera se asociaron con menores posibilidades de dar una satisfacción más alta, OR = {n(o['espera'])}, {ic(*c.loc['espera'])}, {p(m.pvalues['espera'])}, N = 200.",
    )


def logistic():
    a = azar(5)
    k = 220
    d = pd.DataFrame(dict(horas=a.uniform(1, 14, k), trabaja=a.integers(0, 2, k)))
    d["aprueba"] = (a.uniform(size=k) < 1 / (1 + np.exp(-(-0.6 + 0.24 * d.horas - 0.8 * d.trabaja)))).astype(int)
    m = smf.logit("aprueba ~ horas + trabaja", d).fit(disp=0)
    c = np.exp(m.conf_int())
    o = np.exp(m.params)
    u = st.mannwhitneyu(m.predict()[d.aprueba == 1], m.predict()[d.aprueba == 0]).statistic
    auc = u / (d.aprueba.sum() * (k - d.aprueba.sum()))
    fila = lambda t, v: [t, n(o[v]), f"{n(c[0][v])} a {n(c[1][v])}", p(m.pvalues[v]).replace("p = ", "").replace("p < ", "< ")]
    return dict(
        tabla=[["Variable", "Odds ratio", "IC 95 %", "p"], fila("Horas de estudio", "horas"), fila("Trabaja", "trabaja")],
        p=float(m.pvalues["horas"]),
        pares=[float(m.pvalues["trabaja"])],
        menos=int(min(d.aprueba.sum(), k - d.aprueba.sum())),
        texto=f"Con igual situación laboral, cada hora semanal más de estudio se asoció con {n(o['horas'])} veces las posibilidades (odds) de aprobar, {ic(*c.loc['horas'])}, {p(m.pvalues['horas'])}. El modelo distinguió de forma aceptable entre quienes aprueban y quienes no (AUC = {n(auc)}), N = 220.",
    )


if __name__ == "__main__":
    todos = dict(welch=welch(), mannwhitney=mannwhitney(), anova=anova(), kruskal=kruskal(), chi2=chi2(), pairedt=pairedt(), wilcoxon=wilcoxon(), rmanova=rmanova(), friedman=friedman(), mcnemar=mcnemar_(), cochran=cochran(), pearson=pearson(), spearman=spearman(), linear=linear(), ordinal=ordinal(), logistic=logistic())
    for k, r in todos.items():
        print(f"\n{k}  p={r['p']:.4g}  pares={[round(float(x), 4) for x in r.get('pares', [])]}  {({q: r[q] for q in ('minimo', 'vif', 'menos') if q in r})}\n  {r['tabla'][1:]}\n  {r['texto']}")
    # Cada frase afirma qué pares difieren: si una semilla deja de cumplirlo, el programa se detiene.
    difieren = dict(anova=[0, 1, 1], kruskal=[1, 0, 1], rmanova=[1, 1, 0], friedman=[1, 1, 0], cochran=[1, 1, 0])
    for k, v in difieren.items():
        assert [int(x < 0.05) for x in todos[k]["pares"]] == v, k
    assert all((r["p"] < 0.05) == (k != "mannwhitney") for k, r in todos.items())
    Y = np.array(todos["rmanova"]["Y"])
    from statsmodels.stats.anova import AnovaRM
    t = pd.DataFrame([(i, j, Y[i, j]) for i in range(28) for j in range(3)], columns=["s", "m", "y"])
    assert abs(AnovaRM(t, "y", "s", within=["m"]).fit().anova_table["F Value"].iloc[0] - todos["rmanova"]["F"]) < 1e-6
    salida = {k: {"tabla": r["tabla"], "texto": r["texto"]} for k, r in todos.items()}
    (Path(__file__).parents[1] / "src/data/guia-tesis.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
