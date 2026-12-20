FROM debian:bookworm-slim

# Locale UTF-8: el contenido está en español (tildes y eñes).
ENV LANG=C.UTF-8 LC_ALL=C.UTF-8

# Herramientas para las salas de fundamentos (CP-SYS), Linux (CP-LNX) y scripting (CP-SCR)
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash-completion less nano vim-tiny procps psmisc file tree findutils grep gawk sed \
      coreutils xxd bsdextrautils bc iproute2 ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Usuario sin privilegios (sin sudo)
RUN useradd --create-home --shell /bin/bash alumno \
 && useradd --create-home --shell /bin/bash ana \
 && groupadd auditores && usermod -aG auditores alumno

# Archivos de práctica
COPY --chown=alumno:alumno ejercicios/ /home/alumno/
RUN chmod 600 /home/alumno/documentos/privado.txt \
 && chmod +x /home/alumno/scripts/*.sh /home/alumno/procesos/*.sh \
 && chmod 000 /home/alumno/permisos/bloqueado.txt \
 && mkdir -p /opt/confidencial /srv/auditoria \
 && echo "Nómina 2026: acceso restringido." > /opt/confidencial/nomina.txt \
 && chown -R root:root /opt/confidencial && chmod 700 /opt/confidencial \
 && echo "Informe de auditoría: lectura para el grupo auditores." > /srv/auditoria/informe.txt \
 && chown -R ana:auditores /srv/auditoria && chmod 750 /srv/auditoria && chmod 640 /srv/auditoria/informe.txt

COPY motd /etc/motd
RUN echo 'cat /etc/motd' >> /home/alumno/.bashrc

WORKDIR /home/alumno
USER alumno
