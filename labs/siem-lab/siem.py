#!/usr/bin/env python3
"""Mini-SIEM del laboratorio: ejecuta reglas Sigma contra registros JSON (una por línea).

Sigma (https://sigmahq.io/) es el formato estándar e independiente de fabricante para
reglas de detección. Este motor evalúa un subconjunto práctico de Sigma —el que se usa
en la mayoría de las reglas— para que practiques ingeniería de detección sin montar un
SIEM pesado. En producción las mismas reglas se cargan en Wazuh, Elastic o Splunk.

Uso:
    siem <registros.jsonl> <carpeta_de_reglas>
    siem <registros.jsonl> <carpeta_de_reglas> --nombre regla.yml   # una sola regla

Subconjunto soportado de Sigma:
    - detection: selecciones (mapa campo: valor | lista) y una 'condition'.
    - modificadores de campo: |contains |startswith |endswith |re |all
    - una lista de valores = O lógico; varios campos en una selección = Y lógico.
    - condition: nombres de selección, and, or, not, paréntesis,
      '1 of them' / 'any of them' / 'all of them', '1 of pre*' / 'all of pre*'.
"""
import json
import os
import re
import sys

try:
    import yaml
except ImportError:
    sys.exit("Falta PyYAML (python3-yaml).")


# --------------------------------------------------------------- coincidencia de campos
def _match_valor(evento_val, patron, modif):
    if evento_val is None:
        return False
    ev = str(evento_val)
    pa = str(patron)
    if modif == "contains":
        return pa.lower() in ev.lower()
    if modif == "startswith":
        return ev.lower().startswith(pa.lower())
    if modif == "endswith":
        return ev.lower().endswith(pa.lower())
    if modif == "re":
        return re.search(pa, ev) is not None
    return ev.lower() == pa.lower()


def _match_campo(evento, clave, valor):
    partes = clave.split("|")
    campo = partes[0]
    modif = partes[1] if len(partes) > 1 and partes[1] != "all" else None
    todos = len(partes) > 1 and partes[-1] == "all"
    ev = evento.get(campo)
    if isinstance(valor, list):
        res = [_match_valor(ev, v, modif) for v in valor]
        return all(res) if todos else any(res)
    return _match_valor(ev, valor, modif)


def _match_seleccion(evento, seleccion):
    if isinstance(seleccion, list):  # lista de mapas = O lógico
        return any(_match_seleccion(evento, s) for s in seleccion)
    return all(_match_campo(evento, k, v) for k, v in seleccion.items())


# --------------------------------------------------------------- evaluación de condition
def _evaluar_condition(cond, estados):
    """estados: {nombre_seleccion: bool} para un evento. Devuelve bool."""
    tokens = re.findall(r"\(|\)|\b1 of them\b|\bany of them\b|\ball of them\b|"
                        r"\b1 of \w+\*|\ball of \w+\*|\band\b|\bor\b|\bnot\b|[\w*]+", cond)
    pos = 0

    def ver():
        return tokens[pos] if pos < len(tokens) else None

    def comer():
        nonlocal pos
        t = tokens[pos]
        pos += 1
        return t

    def atomo():
        nonlocal pos
        t = ver()
        if t == "(":
            comer()
            v = expr_or()
            if ver() == ")":
                comer()
            return v
        if t == "not":
            comer()
            return not atomo()
        t = comer()
        if t in ("1 of them", "any of them"):
            return any(estados.values())
        if t == "all of them":
            return all(estados.values())
        m = re.match(r"(1|all) of (\w+)\*", t)
        if m:
            sel = [v for k, v in estados.items() if k.startswith(m.group(2))]
            return all(sel) if m.group(1) == "all" else any(sel)
        return estados.get(t, False)

    def expr_and():
        v = atomo()
        while ver() == "and":
            comer()
            v = atomo() and v
        return v

    def expr_or():
        v = expr_and()
        while ver() == "or":
            comer()
            v = expr_and() or v
        return v

    return expr_or()


def cargar_reglas(carpeta, solo=None):
    reglas = []
    for raiz, _, archivos in os.walk(carpeta):
        for a in sorted(archivos):
            if not a.endswith((".yml", ".yaml")):
                continue
            if solo and a != solo:
                continue
            ruta = os.path.join(raiz, a)
            try:
                doc = yaml.safe_load(open(ruta, encoding="utf-8"))
            except yaml.YAMLError as e:
                print(f"  ⚠ {a}: YAML inválido ({e})")
                continue
            if not doc or "detection" not in doc:
                continue
            reglas.append((a, doc))
    return reglas


def evaluar(evento, deteccion):
    cond = str(deteccion.get("condition", "")).strip()
    estados = {k: _match_seleccion(evento, v) for k, v in deteccion.items() if k != "condition"}
    if not cond:
        return False
    return _evaluar_condition(cond, estados)


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    registros, carpeta = sys.argv[1], sys.argv[2]
    solo = None
    if "--nombre" in sys.argv:
        solo = sys.argv[sys.argv.index("--nombre") + 1]

    eventos = [json.loads(l) for l in open(registros, encoding="utf-8") if l.strip()]
    reglas = cargar_reglas(carpeta, solo)
    if not reglas:
        sys.exit("No se encontraron reglas.")

    print(f"Eventos: {len(eventos)}  ·  Reglas: {len(reglas)}\n" + "=" * 60)
    total_alertas = 0
    orden = {"critical": 0, "high": 1, "medium": 2, "low": 3, "informational": 4}
    resultados = []
    for nombre, regla in reglas:
        coincidencias = [e for e in eventos if evaluar(e, regla["detection"])]
        if coincidencias:
            resultados.append((regla.get("level", "medium"), regla.get("title", nombre),
                               nombre, coincidencias))

    resultados.sort(key=lambda r: orden.get(r[0], 5))
    for nivel, titulo, nombre, coincidencias in resultados:
        total_alertas += 1
        etiqueta = {"critical": "CRÍTICA", "high": "ALTA", "medium": "MEDIA",
                    "low": "BAJA", "informational": "INFO"}.get(nivel, nivel.upper())
        print(f"[{etiqueta}] {titulo}  ({nombre})")
        print(f"    coincidencias: {len(coincidencias)}")
        muestra = coincidencias[0]
        campo = muestra.get("CommandLine") or muestra.get("QueryName") or \
            muestra.get("DestinationIp") or muestra.get("TargetObject") or ""
        if campo:
            print(f"    ejemplo: {str(campo)[:90]}")
        print()

    print("=" * 60)
    print(f"ALERTAS GENERADAS: {total_alertas}")


if __name__ == "__main__":
    main()
