#!/usr/bin/env bash
# Prueba de humo de los laboratorios: los levanta uno a uno, comprueba la terminal y las apps web, y los destruye.
# Uso: bash labs/probar.sh [laboratorio ...]      (sin argumentos, prueba todos)
set -u
cd "$(dirname "$0")"

labs=("$@")
if [ ${#labs[@]} -eq 0 ]; then
  for d in */; do [ -f "${d}lab.yml" ] && labs+=("${d%/}"); done
fi

valor() { sed -n "s/^$1: *//p" "$2/lab.yml" | head -1 | tr -d "'\""; }
fallos=0

for lab in "${labs[@]}"; do
  echo "=== $lab"
  proyecto="cyberpath-$lab"
  if ! docker compose -p "$proyecto" -f "$lab/compose.yml" up -d --build --wait --wait-timeout 600 >"/tmp/probar-$lab.log" 2>&1; then
    echo "  ✗ no arranca (ver /tmp/probar-$lab.log)"; tail -15 "/tmp/probar-$lab.log"; fallos=$((fallos + 1))
    docker compose -p "$proyecto" -f "$lab/compose.yml" down -v --remove-orphans >/dev/null 2>&1
    continue
  fi
  echo "  ✓ contenedores en marcha"

  servicio=$(valor shellService "$lab")
  if [ -n "$servicio" ]; then
    usuario=$(valor user "$lab"); usuario=${usuario:-alumno}
    if salida=$(docker compose -p "$proyecto" -f "$lab/compose.yml" exec -T -u "$usuario" "$servicio" bash -lc 'whoami; ls ~ | head -20' 2>&1); then
      echo "  ✓ terminal como $(echo "$salida" | head -1): $(echo "$salida" | tail -n +2 | tr '\n' ' ')"
    else
      echo "  ✗ la terminal no responde: $salida"; fallos=$((fallos + 1))
    fi
  fi

  for url in $(sed -n 's/^ *url: *//p' "$lab/lab.yml"); do
    codigo=000
    for _ in $(seq 1 60); do
      codigo=$(curl -s -o /dev/null -w '%{http_code}' -L -m 5 "$url" || true)
      [ "$codigo" != "000" ] && [ "$codigo" -lt 500 ] && break
      sleep 5
    done
    if [ "$codigo" != "000" ] && [ "$codigo" -lt 400 ]; then echo "  ✓ $url → $codigo"; else echo "  ✗ $url → $codigo"; fallos=$((fallos + 1)); fi
  done

  # Ningún puerto debe publicarse fuera de 127.0.0.1.
  expuestos=$(docker ps --filter "label=com.docker.compose.project=$proyecto" --format '{{.Ports}}' | grep -oE '(0\.0\.0\.0|\[::\]|:::):[0-9]+' || true)
  if [ -n "$expuestos" ]; then echo "  ✗ puertos expuestos fuera de 127.0.0.1: $expuestos"; fallos=$((fallos + 1)); fi

  docker compose -p "$proyecto" -f "$lab/compose.yml" down -v --remove-orphans >/dev/null 2>&1 && echo "  ✓ destruido"
done

echo
[ $fallos -eq 0 ] && echo "Todos los laboratorios superan la prueba." || echo "Fallos: $fallos"
exit $fallos
