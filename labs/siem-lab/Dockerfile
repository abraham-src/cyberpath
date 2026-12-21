FROM debian:bookworm-slim

ENV LANG=C.UTF-8 LC_ALL=C.UTF-8
ENV DEBIAN_FRONTEND=noninteractive

# SOC / mini-SIEM: motor de reglas Sigma sobre registros, más herramientas de caza.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      bash-completion less nano file procps coreutils \
      python3 python3-yaml jq ripgrep ca-certificates \
 && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /bin/bash alumno

# El motor del mini-SIEM, accesible como el comando "siem".
COPY siem.py /opt/siem/siem.py
RUN printf '#!/bin/sh\nexec python3 /opt/siem/siem.py "$@"\n' > /usr/local/bin/siem \
 && chmod 0755 /usr/local/bin/siem

COPY --chown=alumno:alumno contenido/registros/ /home/alumno/registros/
COPY --chown=alumno:alumno contenido/LEEME.txt /home/alumno/LEEME.txt
COPY --chown=alumno:alumno reglas-sigma/ /home/alumno/reglas-sigma/
COPY motd /etc/motd
RUN echo 'cat /etc/motd' >> /home/alumno/.bashrc

WORKDIR /home/alumno
USER alumno
