# FACTS: fuente única de verdad (parte pública)

Todo lo que aparezca en el sitio debe salir de aquí o de lo que Kevin confirme. Lo que no esté aquí no se publica. Los datos sensibles (empleador, cifras del trabajo pendientes de aprobación) están en el repo privado `Kevinsiq/plataforma-privado`, no en este archivo.

## Identidad

- Kevin Santiago Iza Quillupangui. Quito, Ecuador (abierto a remoto).
- GitHub: https://github.com/Kevinsiq
- LinkedIn: https://www.linkedin.com/in/keviniq
- Correo: keviniq.97@gmail.com
- Meta profesional: trabajar en grandes empresas tecnológicas, llegar a AI Research Engineer / Research Engineer y, más adelante, fundar una empresa tecnológica. Se rotula como **objetivo**.

## Formación

- **Maestría en Ciencia de Datos y Machine Learning (mención en IA)**, Universidad Internacional del Ecuador, 2025–2026. Materias terminadas; **tesis en espera de defensa**. Nunca decir que obtuvo el título. Contenidos: aprendizaje supervisado y no supervisado, optimización; proyecto grupal de clustering sobre el conjunto de datos JEP Caso 03.
- **Ingeniería Estadística**, Universidad Central del Ecuador, 2016–2021 (en inglés: BSc in Statistical Engineering).

## Idiomas

- Español nativo. Inglés intermedio (autoevaluado, sin certificado).

## Experiencia

- **Analista de Planificación** (Planning Analyst) en una empresa agroindustrial, desde ago 2025. Nombre NO público.
- **Consultor de Datos** independiente en Kobalytics, desde may 2020: análisis estadístico, diseño de experimentos y modelos predictivos para tesis e investigación. Kevin decidió resumir su experiencia como «más de 4 años» (dic 2026).
- **Data Analyst (prácticas)** en un gobierno municipal, abr–ago 2024. Decisión (dic 2026): el nombre de la entidad **no** se publica.
- **Docente de matemáticas y física**, ago 2022 – ago 2025.

## Habilidades (sí)

- Lenguajes: Python, SQL, R, DAX.
- Machine learning (métodos): regresión, clasificación, clustering, gradient boosting, redes neuronales y deep learning, series de tiempo.
- Bibliotecas de Python: pandas, Polars, scikit-learn, LightGBM, XGBoost, TensorFlow, StatsForecast. Son bibliotecas, no modelos: no mezclarlas con los métodos.
- Estadística: inferencia, diseño de experimentos, bootstrap, estadística espacial, evaluación de modelos.
- Ingeniería de datos: ETL/ELT, arquitectura medallion (bronze/silver/gold), data warehousing, Parquet, automatización de pipelines; SQL Server, modelado dimensional, MongoDB (fundamentos).
- Calidad y gobierno de datos (fundamentos).
- BI: Power BI (DAX, Power Query), Excel.
- Apache Spark y Databricks (proyecto propio con código abierto, dic 2026).
- Git, GitHub Actions, Docker, FastAPI; desarrollo asistido por LLM.
- El CV web (`src/data/cv.json`) y el CV en PDF (repo privado) deben decir lo mismo.
- **Aprendiendo** (solo en una sección así rotulada): Azure, MLOps.

## Certificaciones

- Supervised Machine Learning: Regression and Classification. DeepLearning.AI, dic 2025.
- Data Science Methodology. IBM, dic 2025.
- MongoDB Python Developer Path. MongoDB, dic 2025.
- Mathematics for Machine Learning: Linear Algebra. Imperial College London, nov 2025.
- Python Essentials 1 y 2. Cisco, nov 2025.
- Python for Everybody. Nov 2025.
- Introduction to Data Science. Cisco, dic 2025.
- What is Data Science? IBM, dic 2025.
- Curso Machine Learning A-Z (R y Python).

## Proyectos

| Proyecto                                                         | Madurez                         | Notas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modelo territorial para inversión pública en Quito (tesis, 2026) | Demostrado (tesis sin defender) | Tesis **en grupo** con Esteban Guachamín y Brayan Morales (repo público: https://github.com/Kevinsiq/tfm-priorizacion-territorial-quito). Índice de necesidad con 16 indicadores censales y geoespaciales; PCA de 3 factores (61,3 % de varianza); K-means con 3 niveles de prioridad (silhouette 0,383); validado contra el NBI oficial (Spearman ρ = 0,760, IC 95 % 0,747–0,771); estabilidad bootstrap (ARI 0,950); I de Moran = 0,875; 313 sectores de alta prioridad (61.688 personas). |
| Sistema de forecasting de producción                             | Demostrado                      | Del trabajo: nombre genérico y gráfica con datos sintéticos. Público: varias líneas y más de 10 sedes. El error y el sesgo se retiraron del sitio (dic 2026): no publicarlos sin volver a verificarlos.                                                                                                                                                                                                                                                                                      |
| Plataforma de datos medallion                                    | Demostrado                      | Del trabajo, anonimizado. Bronze/silver/gold, ingesta incremental de SQL Server a Parquet.                                                                                                                                                                                                                                                                                                                                                                                                   |
| BI y automatización de reportes                                  | Demostrado                      | Del trabajo, anonimizado. Power BI, DAX, Power Query, reportes con actualización programada. Aprobado por Kevin (dic 2026): reportes con más de 90 % menos tiempo; en el conjunto de procesos manuales, cerca de 90 %.                                                                                                                                                                                                                                                                       |
| Calidad y datos maestros                                         | Demostrado                      | Del trabajo, anonimizado. Auditoría de registros, consolidación con emparejamiento canónico de entidades, clasificación de productos. Aprobado (dic 2026) publicar solo la cifra redondeada: más de 700 productos.                                                                                                                                                                                                                                                                           |
| ERP Gallinita Feliz (granja avícola familiar)                    | En desarrollo                   | Nombre real aprobado para publicar (dic 2026). Solo ERP de ventas, clientes e inventario. En uso desde nov 2026. Contado por Kevin (30 dic 2026): antes papel, esfero y calculadora, había que revisar cuadernos y se perdían hojas; hoy lo usa a diario su hermana, la dueña; lo hizo Kevin. En desarrollo: productividad por lote, costo por huevo, experimentos. NO es "real-time inventory" ni incluye el planificador de ciclos del trabajo.                                            |
| Forecasting de demanda con Spark y Databricks                    | Demostrado                      | Proyecto propio, datos públicos (UCI Online Retail II), ejecutado por Kevin en Databricks (dic 2026). WAPE 54,9 % frente a 61,2 % del mejor método simple. Código en `pronostico-demanda-databricks/`.                                                                                                                                                                                                                                                                                       |
| Clientes por irse (churn)                                        | Demostrado                      | Proyecto propio, datos públicos (UCI Online Retail II). Regresión logística, 3 pruebas en el tiempo: AUC 0,77–0,78; la lista del 20 % alcanza 44–49 % del gasto en riesgo (mejor regla simple: 39–44 %). Código en `clientes-por-irse/`.                                                                                                                                                                                                                                                     |
| Pipeline de ventas por capas                                     | Demostrado                      | Proyecto propio, datos sintéticos (669 filas). pandas; 5 controles y 4 pruebas. Código en `pipeline-ventas/`.                                                                                                                                                                                                                                                                                                                                                                                |
| Riesgo de crédito explicado                                      | Demostrado                      | Proyecto propio, datos públicos (UCI, Yeh 2009). Tarjeta de puntaje: AUC 0,762 (0,752–0,773) frente a 0,778 del modelo complejo, en 11.986 clientes de prueba. Código en `riesgo-credito/`.                                                                                                                                                                                                                                                                                                  |
| Unir nombres repetidos                                           | Demostrado                      | Proyecto propio, nombres inventados. Con una letra: 70 % de repetidos encontrados sin uniones falsas en 20 listas de prueba; con dos, 91 % y 95 % de uniones correctas. Código en `unir-nombres/`.                                                                                                                                                                                                                                                                                           |
| ¿Funcionó el impuesto? (control sintético)                       | Demostrado                      | Proyecto propio, datos públicos del CDC. Réplica simplificada de Abadie et al. (2010): −19,5 cajetillas por persona al año, p = 0,08 (puesto 3 de 39). Código en `causa-efecto/`.                                                                                                                                                                                                                                                                                                            |
| ¿Quién gana el partido?                                          | Demostrado                      | Proyecto propio, datos openfootball (CC0). 50,4 % de aciertos frente a 45,8 % en 760 partidos de 2025-26. Código en `pronostico-futbol/`.                                                                                                                                                                                                                                                                                                                                                    |
| ¿Qué tiene esta hoja? (deep learning)                            | Demostrado                      | Proyecto propio, fotos ibean (MIT). 96 % de aciertos en 128 fotos no vistas; 90 % con el borde de otra foto. Código en `hojas-frejol/`.                                                                                                                                                                                                                                                                                                                                                      |
| Control de calidad de laboratorio clínico                        | Demostrado                      | Proyecto propio, datos inventados. Reglas de Westgard: 1,8 falsas alarmas cada 100 días frente a 8,9 con ±2 DE, en simulación. Código en `control-calidad/`.                                                                                                                                                                                                                                                                                                                                 |
| ¿Mi examen está bien hecho?                                      | Demostrado                      | Proyecto propio, datos inventados. Análisis de preguntas y KR-20. Código en `analisis-examen/`.                                                                                                                                                                                                                                                                                                                                                                                              |
| ¿Mi cuestionario mide lo que creo?                               | Demostrado                      | Proyecto propio, datos inventados. Alfa, omega y análisis paralelo. Código en `analisis-cuestionario/`.                                                                                                                                                                                                                                                                                                                                                                                      |
| ¿Funcionó la nueva forma de enseñar?                             | Demostrado                      | Proyecto propio, datos inventados. Nota final, avance y ANCOVA, con simulación. Código en `comparar-cursos/`.                                                                                                                                                                                                                                                                                                                                                                                |
| ¿Quién necesita ayuda a tiempo?                                  | Demostrado                      | Proyecto propio, datos UCI 697 (CC BY 4.0). AUC 0,72 en la matrícula y 0,88 tras el primer semestre, en 1.106 estudiantes de prueba. Código en `aviso-temprano/`.                                                                                                                                                                                                                                                                                                                            |
| Creator Intelligence Lab                                         | Concepto                        | [POR CONFIRMAR: detalles]                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| MEJÍA DATOS / MEJÍA DIGITAL                                      | Concepto                        | [POR CONFIRMAR: detalles]                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Intelligent Forecasting (plataforma)                             | Concepto                        | [POR CONFIRMAR: detalles]                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| AI Research                                                      | Concepto                        | [POR CONFIRMAR: detalles]                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

## Kobalytics (consultoría propia)

- Consultoría de datos y tecnología de Kevin; etapa inicial, solo él. Tiene RUC. Publicada en el sitio por decisión de Kevin (dic 2026).
- Servicios: tableros y reportes automáticos; pronóstico y planificación; sistemas a medida (ERP pequeños, páginas web).
- Casos: web de Rumiñahui S.C. (club de fútbol barrial de su familia, El Pedregal, fundado en 1989; https://ruminahuisc.com; permiso del club confirmado por Danilo, dic 2026) y ERP Gallinita Feliz.
- Redes de Kobalytics (dic 2026): Instagram https://www.instagram.com/kobalytics/, TikTok https://www.tiktok.com/@kobalytics, YouTube https://www.youtube.com/@Kobalytics. Línea de contenido: «La estadística está en todo» (deporte, dinero, IA, amor, azar). Solo se muestran en /kobalytics/.
- Catálogo de precios y sección «Para estudiantes» (revisión de tesis y clases) creados en dic 2026; precios [POR CONFIRMAR] por Kevin. WhatsApp de Kobalytics aprobado para publicar por Kevin (dic 2026), solo en /kobalytics/ como botón wa.me.
- Separada de su empleo actual: Kevin firmó un acuerdo de confidencialidad; no se usan datos, clientes ni ideas concretas de la empresa.

## Investigación

- Líneas de interés: pronóstico de series de tiempo y apoyo a la decisión; machine learning geoespacial para política pública; visión por computador.
- **Sin publicaciones.** No inventar.

## Divulgación

- El blog debe poder reciclarse para redes sociales (análisis de datos y proyectos propios).
