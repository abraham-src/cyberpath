# Laboratorios

Entornos **deliberadamente vulnerables** para practicar de forma legal en tu propia máquina.

## Reglas

- Todos los puertos se publican **solo en `127.0.0.1`**. Nunca los expongas a tu red ni a
  internet.
- Levanta **un laboratorio a la vez** y destrúyelo al terminar (`docker compose down -v`).
- Solo ataca máquinas de este directorio o sistemas de tu propiedad. Atacar sistemas ajenos
  sin autorización es delito (en México: CPF arts. 211 bis 1–7).

Los laboratorios se añaden por fases (ver el roadmap en el README principal).

## Catálogo

| Laboratorio       | Qué es                                                            | Acceso                                |
| ----------------- | ----------------------------------------------------------------- | ------------------------------------- |
| `linux-basics`    | Terminal Debian con los ejercicios de Linux, DFIR y forense       | Terminal en la página                 |
| `redes-basics`    | Red con DNS, web y capturas de tráfico                            | Terminal en la página                 |
| `python-basics`   | Python 3.13 con ejercicios de seguridad, IA y purple team         | Terminal en la página                 |
| `web-basics`      | Tienda web propia con API y base de datos                         | Terminal en la página                 |
| `privesc-linux`   | Servidor con configuraciones inseguras para auditar               | Terminal en la página                 |
| `maquina-taller`  | Máquina vulnerable encadenada (recon → apoyo → root), estilo CTF  | Terminal en la página                 |
| `maquina-almacen` | Máquina encadenada: credencial filtrada → SUID → root             | Terminal en la página                 |
| `maquina-central` | Máquina encadenada: secreto de servicio → capability → root       | Terminal en la página                 |
| `maquina-examen`  | Máquina de examen sin pistas (dos banderas)                       | Terminal en la página                 |
| `dfir-lab`        | Banco forense (DFIR) con herramientas reales y un caso completo   | Terminal en la página                 |
| `siem-lab`        | SOC / mini-SIEM: reglas Sigma reales sobre registros de un ataque | Terminal en la página                 |
| `dvwa`            | DVWA                                                              | http://127.0.0.1:4280                 |
| `juice-shop`      | OWASP Juice Shop                                                  | http://127.0.0.1:3000                 |
| `webgoat`         | OWASP WebGoat y WebWolf                                           | http://127.0.0.1:8080/WebGoat · :9090 |

Los laboratorios con aplicaciones web declaran sus URL en `apps:` dentro de `lab.yml`; el agente solo acepta
direcciones `http://127.0.0.1:PUERTO/` y el panel de la sala muestra el botón para abrirlas.

## Prueba de humo

`bash labs/probar.sh` levanta cada laboratorio, comprueba que la terminal responde como `alumno` y que sus aplicaciones
web contestan, verifica que ningún puerto se publica fuera de `127.0.0.1` y lo destruye. Acepta nombres concretos:
`bash labs/probar.sh webgoat dvwa`. La primera ejecución descarga las imágenes y tarda varios minutos.
