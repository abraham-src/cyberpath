import os

# Diagnóstico: comprueba si un equipo responde
def diagnostico(equipo):
    return os.system("ping -c 1 " + equipo)
