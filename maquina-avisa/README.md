# ¿La máquina avisa antes de fallar?

Demo: [maquina-avisa](https://kevinsiq.github.io/lab/maquina-avisa/). Compresor real de un tren de metro, con cuatro averías reportadas. Con un límite de 30 % de trabajo, la alarma se adelanta solo en una (13 horas).

```bash
pip install numpy pandas scikit-learn
python compresor.py "MetroPT3(AirCompressor).csv"   # escribe src/data/maquina-demo.json
```

Las mismas reglas están en `src/lib/machine.ts`. El archivo no se sube. Datos: Davari, N., Veloso, B., Ribeiro, R. y Gama, J. (2021), [MetroPT-3 Dataset](https://doi.org/10.24432/C5VW3R), UCI Machine Learning Repository (CC BY 4.0).
