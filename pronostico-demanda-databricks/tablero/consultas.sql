-- 1. Ventas semanales y pronóstico (gráfico de líneas: semana, unidades, serie)
WITH elegidos AS (SELECT DISTINCT producto FROM workspace.demanda.pronostico)
SELECT semana, sum(unidades) AS unidades, 'Real' AS serie
FROM workspace.demanda.demanda_semanal JOIN elegidos USING (producto)
GROUP BY semana
UNION ALL
SELECT semana, sum(modelo_total), 'Pronóstico' FROM workspace.demanda.pronostico GROUP BY semana
ORDER BY semana;

-- 2. Error por método (barras: metodo, wape)
SELECT metodo, round(100 * wape, 1) AS wape, round(100 * sesgo, 1) AS sesgo
FROM workspace.demanda.metricas ORDER BY wape;

-- 3. Limpieza de datos (barras: paso, filas)
SELECT paso, filas FROM workspace.demanda.calidad ORDER BY paso;

-- 4. Productos con más demanda esperada (tabla)
SELECT p.nombre, round(sum(f.modelo_total)) AS proximas_4_semanas
FROM workspace.demanda.pronostico f JOIN workspace.demanda.productos p USING (producto)
GROUP BY p.nombre ORDER BY proximas_4_semanas DESC LIMIT 15;
