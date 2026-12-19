"""Similitud del coseno entre embeddings de juguete. Uso: python3 similitud.py phishing"""
import json
import math
import sys

emb = json.load(open("embeddings.json", encoding="utf-8"))


def coseno(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))


base = sys.argv[1] if len(sys.argv) > 1 else "phishing"
for palabra, s in sorted(((p, coseno(emb[base], v)) for p, v in emb.items() if p != base), key=lambda x: -x[1]):
    print(f"{s:.3f}  {palabra}")
