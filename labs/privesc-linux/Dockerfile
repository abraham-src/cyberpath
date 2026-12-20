FROM debian:bookworm-slim

# Locale UTF-8: el contenido está en español (tildes y eñes).
ENV LANG=C.UTF-8 LC_ALL=C.UTF-8

# Máquina de auditoría con configuraciones inseguras DELIBERADAS.
# El contenedor se ejecuta con no-new-privileges: los binarios SUID y las capacidades
# no conceden privilegios, así que sirve para detectar y documentar, no para escalar.
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash-completion less nano procps findutils libcap2-bin sudo cron lynis file \
 && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /bin/bash alumno \
 && useradd --create-home --shell /bin/bash -u 1050 backup-admin \
 # 1. Copia de find con SUID fuera de las rutas habituales
 && cp /usr/bin/find /usr/local/bin/find && chmod 4755 /usr/local/bin/find \
 # 2. Regla de sudo demasiado amplia y, además, legible por todos
 && echo 'alumno ALL=(root) NOPASSWD: /usr/bin/less' > /etc/sudoers.d/90-soporte \
 && chmod 0444 /etc/sudoers.d/90-soporte \
 # 3. Script ejecutado por root desde cron y modificable por cualquiera
 && mkdir -p /opt/mantenimiento \
 && printf '#!/bin/sh\n# Limpia temporales cada 5 minutos\nfind /tmp -type f -mtime +1 -delete\n' > /opt/mantenimiento/limpieza.sh \
 && chmod 0777 /opt/mantenimiento/limpieza.sh \
 && echo '*/5 * * * * root /opt/mantenimiento/limpieza.sh' > /etc/cron.d/limpieza \
 # 4. Intérprete con la capacidad cap_setuid
 && cp /usr/bin/perl /usr/local/bin/perl-informes && setcap cap_setuid+ep /usr/local/bin/perl-informes \
 # 5. Copia de seguridad del archivo de contraseñas legible por todos
 && mkdir -p /var/backups && cp /etc/shadow /var/backups/shadow.bak && chmod 0644 /var/backups/shadow.bak \
 # 6. Notas del administrador con una credencial en claro
 && printf 'Pendiente: rotar la clave del usuario backup-admin.\nPista de inicio: CP{n0t4s_4dm1n_l3g1bl3s}\n' > /var/backups/notas-admin.txt \
 && chmod 0644 /var/backups/notas-admin.txt

# getcap y lynis viven en /usr/sbin, que no está en el PATH de un usuario normal en Debian.
ENV PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
RUN echo 'export PATH="$PATH:/usr/sbin:/sbin"' > /etc/profile.d/sbin.sh

COPY --chown=alumno:alumno ejercicios/ /home/alumno/
COPY motd /etc/motd
RUN echo 'cat /etc/motd' >> /home/alumno/.bashrc

WORKDIR /home/alumno
USER alumno
