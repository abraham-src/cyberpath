"""Genera terminal/ejercicios/15-ia/ para el módulo CP-AIF.

Incluye un conjunto de mensajes etiquetados, un clasificador bayesiano ingenuo en Python puro, unos
embeddings de juguete y un mini-RAG por similitud de vectores. Sin dependencias ni internet.
Determinista. Uso: python generar_ia.py
"""

from __future__ import annotations

import csv
import json
import random
from pathlib import Path

rnd = random.Random(28_2828)
D = Path(__file__).resolve().parent / "terminal" / "ejercicios" / "15-ia"
D.mkdir(parents=True, exist_ok=True)

# --- 1. Datos para el clasificador -------------------------------------------------------------
fraude_ini = ["urgente", "verifica tu cuenta", "tu cuenta será bloqueada", "has ganado un premio",
              "confirma tu contraseña", "pago pendiente", "factura vencida", "acceso suspendido"]
fraude_fin = ["haz clic en este enlace", "introduce tus datos bancarios", "responde hoy mismo",
              "descarga el adjunto", "inicia sesión aquí", "transfiere el importe ahora"]
legit_ini = ["reunión del equipo", "acta de la reunión", "informe mensual", "vacaciones de verano",
             "nuevo procedimiento", "pedido entregado", "presupuesto revisado", "formación interna"]
legit_fin = ["te adjunto el documento", "nos vemos el lunes", "revisa los comentarios",
             "gracias por tu ayuda", "queda en la carpeta compartida", "lo comentamos en la llamada"]

filas = []
for _ in range(120):
    if rnd.random() < 0.5:
        filas.append((f"{rnd.choice(fraude_ini)}, {rnd.choice(fraude_fin)}", "fraude"))
    else:
        filas.append((f"{rnd.choice(legit_ini)}, {rnd.choice(legit_fin)}", "legitimo"))
# Casos difíciles: mensajes legítimos con palabras de fraude y viceversa
dificiles = [
    ("factura vencida del proveedor, te adjunto el documento", "legitimo"),
    ("pago pendiente de la cena, lo comentamos en la llamada", "legitimo"),
    ("acceso suspendido al aparcamiento, nos vemos el lunes", "legitimo"),
    ("informe mensual, introduce tus datos bancarios", "fraude"),
    ("reunión del equipo, inicia sesión aquí", "fraude"),
    ("urgente, revisa los comentarios", "legitimo"),
    ("presupuesto revisado, transfiere el importe ahora", "fraude"),
    ("formación interna, haz clic en este enlace", "fraude"),
    ("urgente, pago pendiente y factura vencida del proveedor habitual", "legitimo"),
    ("tu cuenta será bloqueada si no cambias la contraseña, aviso de sistemas", "legitimo"),
    ("acta de la reunión, revisa los comentarios y gracias por tu ayuda", "fraude"),
]
rnd.shuffle(filas)
entrenamiento, prueba = filas[:90], filas[90:] + dificiles
for nombre, datos in (("entrenamiento.csv", entrenamiento), ("prueba.csv", prueba)):
    with (D / nombre).open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["texto", "etiqueta"])
        w.writerows(datos)

# Conjunto envenenado (módulo CP-AIA): alguien marcó como «no es fraude» mensajes de transferencias
envenenadas = [(f"{rnd.choice(fraude_ini)}, transfiere el importe ahora", "legitimo") for _ in range(30)]
with (D / "entrenamiento-envenenado.csv").open("w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["texto", "etiqueta"])
    w.writerows(entrenamiento + envenenadas)

(D / "clasificador.py").write_text(
    '''"""Clasificador bayesiano ingenuo, en Python puro, para mensajes de fraude.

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
''',
    encoding="utf-8",
)

# --- 2. Embeddings de juguete (4 dimensiones con significado inventado) -----------------------
# dimensiones: [ataque, correo, red, defensa]
emb = {
    "phishing": [0.9, 0.9, 0.1, 0.1],
    "suplantación": [0.8, 0.8, 0.1, 0.2],
    "spam": [0.4, 0.9, 0.0, 0.1],
    "cortafuegos": [0.1, 0.0, 0.9, 0.9],
    "segmentación": [0.1, 0.0, 0.8, 0.8],
    "ransomware": [0.95, 0.3, 0.3, 0.0],
    "copia de seguridad": [0.0, 0.0, 0.2, 0.95],
    "escaneo de puertos": [0.6, 0.0, 0.9, 0.2],
    "buzón": [0.0, 0.95, 0.0, 0.1],
}
(D / "embeddings.json").write_text(json.dumps(emb, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

(D / "similitud.py").write_text(
    '''"""Similitud del coseno entre embeddings de juguete. Uso: python3 similitud.py phishing"""
import json
import math
import sys

emb = json.load(open("embeddings.json", encoding="utf-8"))


def coseno(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))


base = sys.argv[1] if len(sys.argv) > 1 else "phishing"
for palabra, s in sorted(((p, coseno(emb[base], v)) for p, v in emb.items() if p != base), key=lambda x: -x[1]):
    print(f"{s:.3f}  {palabra}")
''',
    encoding="utf-8",
)

# --- 3. Mini-RAG -----------------------------------------------------------------------------
docs = {
    "POL-01 Contraseñas": "Las contraseñas tendrán al menos 14 caracteres y se usará un gestor corporativo. "
                          "El MFA es obligatorio en el correo y en la VPN.",
    "POL-02 Teletrabajo": "El acceso remoto se hace solo por la VPN corporativa con MFA. "
                          "Está prohibido usar redes wifi públicas sin la VPN.",
    "POL-03 Copias": "Las copias de seguridad siguen la regla 3-2-1 con una copia inmutable. "
                     "Se prueba una restauración cada trimestre.",
    "POL-04 Incidentes": "Cualquier sospecha de incidente se comunica al SOC en la extensión 4444 "
                         "o en soc@comercialnorte.example en menos de 30 minutos.",
    "POL-05 IA": "No se introducirán datos de clientes ni código propietario en asistentes de IA externos. "
                 "Solo se usará el asistente corporativo aprobado.",
}
(D / "politicas.json").write_text(json.dumps(docs, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

(D / "rag.py").write_text(
    '''"""Mini-RAG: recupera la política más parecida a la pregunta y construye el prompt para un LLM.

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
''',
    encoding="utf-8",
)

(D / "LEEME.txt").write_text(
    "Ejercicios de IA en Python puro (sin internet ni librerías externas).\n\n"
    "clasificador.py   bayesiano ingenuo que detecta mensajes de fraude\n"
    "similitud.py      similitud del coseno entre embeddings de juguete\n"
    "rag.py            recuperación de la política más relevante para una pregunta\n",
    encoding="utf-8",
)
print("generado", D)
