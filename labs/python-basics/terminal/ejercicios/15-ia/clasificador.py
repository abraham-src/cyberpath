"""Clasificador bayesiano ingenuo, en Python puro, para mensajes de fraude.

Uso: python3 clasificador.py              entrena y evalúa con prueba.csv
     python3 clasificador.py "un texto"   clasifica un mensaje nuevo
     DATOS=otro.csv python3 clasificador.py   entrena con otro conjunto de datos
"""
import csv
import math
import os
import re
import sys
from collections import Counter


def palabras(texto):
    return re.findall(r"[a-záéíóúñü]+", texto.lower())


def cargar(nombre):
    with open(nombre, encoding="utf-8") as f:
        return [(r["texto"], r["etiqueta"]) for r in csv.DictReader(f)]


def entrenar(datos):
    clases = Counter(e for _, e in datos)
    cuentas = {c: Counter() for c in clases}
    for texto, e in datos:
        cuentas[e].update(palabras(texto))
    vocab = {p for c in cuentas.values() for p in c}
    return clases, cuentas, vocab


def predecir(modelo, texto):
    clases, cuentas, vocab = modelo
    total = sum(clases.values())
    mejor, mejor_p = None, -math.inf
    for c in clases:
        n = sum(cuentas[c].values())
        p = math.log(clases[c] / total)
        for w in palabras(texto):
            p += math.log((cuentas[c][w] + 1) / (n + len(vocab)))  # suavizado de Laplace
        if p > mejor_p:
            mejor, mejor_p = c, p
    return mejor


modelo = entrenar(cargar(os.environ.get("DATOS", "entrenamiento.csv")))
if len(sys.argv) > 1:
    print(predecir(modelo, " ".join(sys.argv[1:])))
    sys.exit()

prueba = cargar("prueba.csv")
vp = fp = vn = fn = 0
for texto, real in prueba:
    pred = predecir(modelo, texto)
    if pred == "fraude" and real == "fraude":
        vp += 1
    elif pred == "fraude":
        fp += 1
        print("Falso positivo:", texto)
    elif real == "fraude":
        fn += 1
        print("Falso negativo:", texto)
    else:
        vn += 1
print()
print(f"Mensajes de prueba: {len(prueba)}")
print(f"Verdaderos positivos: {vp}  Falsos positivos: {fp}")
print(f"Verdaderos negativos: {vn}  Falsos negativos: {fn}")
print(f"Exactitud: {(vp + vn) / len(prueba):.2f}")
print(f"Precisión: {vp / (vp + fp):.2f}  Exhaustividad: {vp / (vp + fn):.2f}")
