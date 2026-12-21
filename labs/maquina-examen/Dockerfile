FROM debian:bookworm-slim

ENV LANG=C.UTF-8 LC_ALL=C.UTF-8

# ─────────────────────────────────────────────────────────────────────────────
# "El Examen" — máquina de examen (sin pistas) para el módulo de exámenes.
# Cadena prevista (el alumno la descubre; no se publica solución):
#   www-data --(credencial codificada en base64)--> rtorres --(/etc/passwd escribible)--> root
# Aislada y sin red. La escalada aquí SÍ funciona.
# ─────────────────────────────────────────────────────────────────────────────

RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash bash-completion less nano procps findutils grep file coreutils openssl \
 && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /bin/bash rtorres \
 && echo 'rtorres:Ex4m3n-F1n4l-2024' | chpasswd \
 && usermod --home /var/www --shell /bin/bash www-data \
 && mkdir -p /var/www/html/includes \
 && chown -R www-data:www-data /var/www

# ── Superficie de reconocimiento: credencial codificada (no cifrada) en base64 ─
RUN echo "# Conexion heredada (pendiente de migrar al gestor de secretos)." \
      > /var/www/html/includes/db.config \
 && echo "# usuario del sistema: rtorres" >> /var/www/html/includes/db.config \
 && echo "# credenciales (base64): $(printf 'rtorres:Ex4m3n-F1n4l-2024' | base64)" \
      >> /var/www/html/includes/db.config \
 && chmod 0644 /var/www/html/includes/db.config

# ── Bandera 1 ────────────────────────────────────────────────────────────────
RUN printf '%s\n' 'CP{b4s364_n0_3s_c1fr4d0}' > /home/rtorres/user.txt \
 && chown rtorres:rtorres /home/rtorres/user.txt && chmod 0640 /home/rtorres/user.txt

# ── Escalada: /etc/passwd con permisos de escritura para todos ───────────────
RUN chmod 0666 /etc/passwd

# ── Bandera 2 ────────────────────────────────────────────────────────────────
RUN printf '%s\n' 'CP{p4sswd_3scr1b1bl3_g4m30v3r}' > /root/root.txt && chmod 0400 /root/root.txt

COPY motd /etc/motd
COPY ejercicios/ /var/www/
RUN echo 'cat /etc/motd' >> /var/www/.bashrc && chown www-data:www-data /var/www/.bashrc /var/www/LEEME.txt

WORKDIR /var/www
USER www-data
CMD ["sleep", "infinity"]
