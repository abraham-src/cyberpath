FROM debian:bookworm-slim

# Locale UTF-8: el contenido está en español (tildes y eñes).
ENV LANG=C.UTF-8 LC_ALL=C.UTF-8
ENV DEBIAN_FRONTEND=noninteractive

# Banco de trabajo forense (DFIR) con herramientas reales de análisis.
# tshark: análisis de red · sleuthkit: forense de disco · yara: reglas de detección
# ripgrep/jq: búsqueda en registros · bulk-extractor: tallado de indicadores
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      bash-completion less nano file procps coreutils \
      tshark sleuthkit yara ripgrep jq bsdextrautils \
      python3 python3-yaml ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# tshark debe poder leer capturas sin privilegios (no captura tráfico en vivo aquí).
RUN useradd --create-home --shell /bin/bash alumno

COPY --chown=alumno:alumno evidencias/ /home/alumno/evidencias/
COPY --chown=alumno:alumno reglas/ /home/alumno/reglas/
COPY motd /etc/motd
RUN echo 'cat /etc/motd' >> /home/alumno/.bashrc

WORKDIR /home/alumno
USER alumno
