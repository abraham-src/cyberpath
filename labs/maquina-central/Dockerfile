FROM debian:bookworm-slim

ENV LANG=C.UTF-8 LC_ALL=C.UTF-8

# ─────────────────────────────────────────────────────────────────────────────
# "La Central" — máquina vulnerable encadenada (práctica ofensiva, estilo CTF).
# Cadena prevista (el alumno la descubre; no se publica solución):
#   www-data --(secreto en config de un servicio)--> jsanchez --(capability)--> root
# Aislada y sin red. La escalada aquí SÍ funciona.
# ─────────────────────────────────────────────────────────────────────────────

RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash bash-completion less nano procps findutils grep file libcap2-bin perl \
 && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /bin/bash jsanchez \
 && echo 'jsanchez:C3ntr4l-M0n1t0r!' | chpasswd \
 && usermod --home /var/www --shell /bin/bash www-data \
 && mkdir -p /var/www/html /opt/central \
 && chown -R www-data:www-data /var/www

# ── Superficie de reconocimiento: config de un "agente de monitorización" ─────
# Archivo de entorno del servicio, legible por todos: filtra la credencial.
RUN printf '%s\n' \
    '# Configuracion del agente de telemetria de La Central' \
    '# Cuenta del sistema usada por el agente: jsanchez' \
    'AGENT_USER=jsanchez' \
    'AGENT_PASS=C3ntr4l-M0n1t0r!' \
    'AGENT_INTERVAL=30' > /etc/default/central-agent \
 && chmod 0644 /etc/default/central-agent

# ── Bandera 1 ────────────────────────────────────────────────────────────────
RUN printf '%s\n' 'CP{s3cr3t0_3n_c0nf1g_d3_s3rv1c10}' > /home/jsanchez/user.txt \
 && chown jsanchez:jsanchez /home/jsanchez/user.txt && chmod 0640 /home/jsanchez/user.txt

# ── Escalada: intérprete con la capability cap_setuid (documentada en GTFOBins)
RUN cp /usr/bin/perl /usr/local/bin/perl-telemetria \
 && setcap cap_setuid+ep /usr/local/bin/perl-telemetria

# getcap vive en /usr/sbin, fuera del PATH de un usuario normal en Debian.
ENV PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
RUN echo 'export PATH="$PATH:/usr/sbin:/sbin"' > /etc/profile.d/sbin.sh

# ── Bandera 2 ────────────────────────────────────────────────────────────────
RUN printf '%s\n' 'CP{c4p4b1l1ty_s3tu1d_r00t}' > /root/root.txt && chmod 0400 /root/root.txt

COPY motd /etc/motd
COPY ejercicios/ /var/www/
RUN echo 'cat /etc/motd' >> /var/www/.bashrc && chown www-data:www-data /var/www/.bashrc /var/www/LEEME.txt

WORKDIR /var/www
USER www-data
CMD ["sleep", "infinity"]
