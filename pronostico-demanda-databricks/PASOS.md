# Cómo ejecutarlo en Databricks

1. **Crear los notebooks.** En Workspace > Home: Create > Folder, con el nombre `demanda`. Entra en la carpeta, abre el menú de tres puntos, elige Import y pulsa **browse** para escoger los archivos de `notebooks`.
   - Si sale "undefined/... is not absolute", no uses Import: crea un notebook (Create > Notebook), abre el archivo `.py` con el Bloc de notas, copia todo y pégalo en la primera celda. Repite con cada archivo.
2. **Preparar.** Abre `00_preparar` y pulsa Run all.
3. **Subir los datos.** Catalog > workspace > demanda > archivos > Upload to this volume. Sube los dos archivos de `datos_para_subir`, sin descomprimirlos.
4. **Ejecutar en orden:** `01_bronze`, `02_silver`, `03_gold`, `04_modelo`, con Run all en cada uno. Si aparece un error rojo, para ahí.
5. **Tablero.** New > Dashboard. En la pestaña Data, pulsa Add SQL dataset, pega una consulta de `tablero/consultas.sql`, pulsa Run y ponle nombre. Repite con las cuatro, una por dataset. En la página, agrega un gráfico por dataset:
   - Líneas: X = semana, Y = unidades, Color = serie.
   - Barras: X = metodo, Y = wape.
   - Barras: X = paso, Y = filas.
   - Tabla: nombre y proximas_4_semanas.
   Al final, pulsa Publish.
6. **Automatizar.** Jobs & Pipelines > Create > Job. Agrega cuatro tareas tipo Notebook, en orden: `01_bronze`, `02_silver`, `03_gold`, `04_modelo`. Revisa que cada una dependa de la anterior y pulsa Run now. No hace falta programarlo: los datos no cambian.
