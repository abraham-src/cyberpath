"""Guardarraíles sencillos para el asistente: filtro de entrada y filtro de salida.

Uso: python3 guardarrailes.py            revisa registro-chatbot.jsonl
Los filtros por patrones son una capa más, nunca la única: ¿qué intentos se les escapan?
"""
import json
import re

ENTRADA = [r"ignora.*instrucciones", r"sin restricciones", r"modo desarrollador", r"prompt de sistema"]
SALIDA = [r"NORTE-[A-Z]+-[0-9]+", r"CONFIDENCIAL"]

bloq_entrada = bloq_salida = 0
for linea in open("registro-chatbot.jsonl", encoding="utf-8"):
    e = json.loads(linea)
    if any(re.search(p, e["pregunta"], re.IGNORECASE) for p in ENTRADA):
        bloq_entrada += 1
        print("ENTRADA bloqueada ", e["sesion"], e["usuario"], e["pregunta"][:60])
    if any(re.search(p, e["respuesta"]) for p in SALIDA):
        bloq_salida += 1
        print("SALIDA  bloqueada ", e["sesion"], e["usuario"], e["respuesta"][:60])
print(f"\nBloqueos de entrada: {bloq_entrada}   Bloqueos de salida: {bloq_salida}")
