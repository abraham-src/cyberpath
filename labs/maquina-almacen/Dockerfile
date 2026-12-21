FROM debian:bookworm-slim

ENV LANG=C.UTF-8 LC_ALL=C.UTF-8

# ─────────────────────────────────────────────────────────────────────────────
# "El Almacén" — máquina vulnerable encadenada (práctica ofensiva, estilo CTF).
# Cadena prevista (el alumno la descubre; no se publica solución):
#   www-data --(credencial en un .env olvidado)--> mlopez --(binario SUID)--> root
# Aislada y sin red: "root" es root del contenedor, nunca del anfitrión.
# ─────────────────────────────────────────────────────────────────────────────

RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash bash-completion less nano procps findutils grep file \
 && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /bin/bash mlopez \
 && echo 'mlopez:Inv3nt4rio.2023' | chpasswd \
 && usermod --home /var/www --shell /bin/bash www-data \
 && mkdir -p /var/www/app/config \
 && chown -R www-data:www-data /var/www

# ── Superficie de reconocimiento: app de inventario con un .env de respaldo ───
RUN printf '%s\n' \
    'APP_NAME=Almacen' \
    'APP_ENV=production' \
    'DB_CONNECTION=sqlite' > /var/www/app/.env \
 # Respaldo olvidado tras una migración: filtra la contrasena de un operario.
 && printf '%s\n' \
    '# Copia previa a la rotacion de credenciales. BORRAR.' \
    '# Operario de inventario (cuenta del sistema): mlopez' \
    'APP_ADMIN_USER=mlopez' \
    'APP_ADMIN_PASS=Inv3nt4rio.2023' \
    'DB_CONNECTION=sqlite' > /var/www/app/.env.old \
 && chmod 0644 /var/www/app/.env.old

# ── Bandera 1 ────────────────────────────────────────────────────────────────
RUN printf '%s\n' 'CP{cr3d_3n_3l_env_0lv1d4d0}' > /home/mlopez/user.txt \
 && chown mlopez:mlopez /home/mlopez/user.txt && chmod 0640 /home/mlopez/user.txt

# ── Escalada: binario SUID fuera de ruta estándar (find tiene escape en GTFOBins)
RUN cp /usr/bin/find /usr/local/bin/buscador-informes \
 && chmod 4755 /usr/local/bin/buscador-informes

# ── Bandera 2 ────────────────────────────────────────────────────────────────
RUN printf '%s\n' 'CP{suid_b1n4r10_4_r00t}' > /root/root.txt && chmod 0400 /root/root.txt

COPY motd /etc/motd
COPY ejercicios/ /var/www/
RUN echo 'cat /etc/motd' >> /var/www/.bashrc && chown www-data:www-data /var/www/.bashrc /var/www/LEEME.txt

WORKDIR /var/www
USER www-data
CMD ["sleep", "infinity"]
