#!/bin/bash
# Simula un servicio que se queda en segundo plano.
# Ejecútalo con: ./servicio-falso.sh &
# Cuando reciba la señal de terminación (SIGTERM) mostrará un mensaje.
trap 'echo; echo "$(echo Q1B7czFndDNybV8zc19sNF9zM240bF9wMHJfZDNmM2N0MH0= | base64 -d)"; exit 0' TERM
echo "servicio-falso iniciado con PID $$"
while true; do sleep 1; done
