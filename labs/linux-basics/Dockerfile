FROM debian:bookworm-slim

# Herramientas básicas para las salas del módulo de Linux
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash-completion less nano vim-tiny procps file tree findutils grep gawk sed coreutils \
      iproute2 iputils-ping ca-certificates man-db \
 && rm -rf /var/lib/apt/lists/*

# Usuario sin privilegios (sin sudo)
RUN useradd --create-home --shell /bin/bash alumno

# Archivos de práctica
COPY --chown=alumno:alumno ejercicios/ /home/alumno/
RUN chmod 600 /home/alumno/documentos/privado.txt \
 && chmod +x /home/alumno/scripts/saludo.sh

COPY motd /etc/motd
RUN echo 'cat /etc/motd' >> /home/alumno/.bashrc

WORKDIR /home/alumno
USER alumno
