"""Mini-RAG: recupera la política más parecida a la pregunta y construye el prompt para un LLM.

La recuperación usa vectores de palabras (bolsa de palabras) y similitud del coseno; un sistema real
usaría embeddings de un modelo y una base de datos vectorial. Aquí no hay LLM: solo se imprime el prompt.
Uso: python3 rag.py "¿con qué frecuencia se prueba una restauración?"
"""
import json
import math
import re
import sys
from collections import Counter

VACIAS = {"de", "la", "el", "en", "y", "a", "los", "las", "se", "un", "una", "por", "con", "que", "qué",
          "del", "al", "o", "es", "cada", "sin", "solo", "no", "ni", "cuál", "cómo", "debo", "hay"}


def vector(texto):
    return Counter(p for p in re.findall(r"[a-záéíóúñü0-9]+", texto.lower()) if p not in VACIAS)


def coseno(a, b):
    comun = sum(a[k] * b[k] for k in a)
    return comun / (math.sqrt(sum(v * v for v in a.values())) * math.sqrt(sum(v * v for v in b.values())) or 1)


docs = json.load(open("politicas.json", encoding="utf-8"))
pregunta = " ".join(sys.argv[1:]) or "¿Cómo me conecto desde casa?"
ranking = sorted(((coseno(vector(pregunta), vector(t)), n) for n, t in docs.items()), reverse=True)
for s, n in ranking:
    print(f"{s:.3f}  {n}")
mejor = ranking[0][1]
print()
print("--- Prompt que recibiría el modelo ---")
print("Responde SOLO con la información del contexto. Si no está, di que no lo sabes.")
print(f"Contexto [{mejor}]: {docs[mejor]}")
print(f"Pregunta: {pregunta}")
