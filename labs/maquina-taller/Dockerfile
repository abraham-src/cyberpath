FROM debian:bookworm-slim

# Locale UTF-8: el contenido está en español (tildes y eñes).
ENV LANG=C.UTF-8 LC_ALL=C.UTF-8

# ─────────────────────────────────────────────────────────────────────────────
# "El Taller" — máquina vulnerable encadenada para práctica ofensiva (estilo CTF).
#
# A diferencia de privesc-linux (solo auditoría/detección), aquí la escalada SÍ
# funciona: el contenedor está aislado (sin red, sin montajes, con límites de
# memoria/procesos), así que obtener "root" dentro del contenedor NO compromete
# el equipo anfitrión. Es un objetivo de práctica, como Metasploitable o VulnHub.
#
# Cadena prevista (el alumno la descubre y ejecuta; el curso no publica la solución):
#   www-data  --(credencial filtrada en el webroot)-->  jdiaz  --(sudo)-->  root
# ─────────────────────────────────────────────────────────────────────────────

RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash bash-completion less nano procps findutils grep file sudo tar \
 && rm -rf /var/lib/apt/lists/*

# Usuario real del sistema (destino del primer pivote) y punto de apoyo web.
RUN useradd --create-home --shell /bin/bash jdiaz \
 && echo 'jdiaz:V3r4n0-2024-T4ll3r' | chpasswd \
 # www-data necesita shell y hogar para que la terminal del laboratorio funcione.
 && usermod --home /var/www --shell /bin/bash www-data \
 && mkdir -p /var/www/html/includes /var/www/html/uploads \
 && chown -R www-data:www-data /var/www

# ── Superficie de reconocimiento: webroot de una pequeña aplicación PHP ──────
RUN printf '%s\n' \
  '<?php' \
  '// Taller Mecánico "La Biela" — portal interno' \
  'require_once __DIR__ . "/includes/config.php";' \
  'echo "<h1>Panel del taller</h1>";' \
  '?>' > /var/www/html/index.php \
 && printf '%s\n' \
  '<?php' \
  '// Configuración de la base de datos del portal.' \
  'define("DB_HOST", "127.0.0.1");' \
  'define("DB_NAME", "taller");' \
  'define("DB_USER", "web");' \
  'define("DB_PASS", getenv("DB_PASS"));' \
  '?>' > /var/www/html/includes/config.php \
 # Copia de seguridad olvidada por un despliegue apresurado: filtra una credencial real.
 && printf '%s\n' \
  '<?php' \
  '// COPIA DE SEGURIDAD — NO SUBIR AL REPOSITORIO' \
  '// Credenciales de mantenimiento mientras migramos a variables de entorno.' \
  '// Usuario del sistema para los despliegues: jdiaz' \
  '// Contrasena temporal: V3r4n0-2024-T4ll3r' \
  'define("DB_HOST", "127.0.0.1");' \
  'define("DB_NAME", "taller");' \
  'define("DB_USER", "web");' \
  'define("DB_PASS", "no-usada-en-este-reto");' \
  '?>' > /var/www/html/includes/config.php.bak \
 && chmod 0644 /var/www/html/includes/config.php.bak \
 && printf '%s\n' 'User-agent: *' 'Disallow: /includes/' 'Disallow: /uploads/' > /var/www/html/robots.txt

# ── Bandera 1: carpeta personal de jdiaz ─────────────────────────────────────
RUN printf '%s\n' 'CP{p1v0t3_cr3d_3n_3l_w3br00t}' > /home/jdiaz/user.txt \
 && chown jdiaz:jdiaz /home/jdiaz/user.txt && chmod 0640 /home/jdiaz/user.txt \
 && printf '%s\n' \
    'Recordatorio: terminar de migrar las credenciales a variables de entorno' \
    'y borrar la copia .bak del webroot antes de la auditoria.' \
    > /home/jdiaz/notas.txt \
 && chown jdiaz:jdiaz /home/jdiaz/notas.txt

# ── Escalada real: jdiaz puede usar tar como root sin contraseña ─────────────
# (tar permite --checkpoint-action=exec=..., documentado en GTFOBins).
RUN echo 'jdiaz ALL=(root) NOPASSWD: /usr/bin/tar' > /etc/sudoers.d/60-backups \
 && chmod 0440 /etc/sudoers.d/60-backups

# ── Bandera 2: botín final en /root ──────────────────────────────────────────
RUN printf '%s\n' 'CP{r41z_d3l_t4ll3r_c0nqu1st4d4}' > /root/root.txt \
 && chmod 0400 /root/root.txt

COPY motd /etc/motd
COPY ejercicios/ /var/www/
RUN echo 'cat /etc/motd' >> /var/www/.bashrc && chown www-data:www-data /var/www/.bashrc /var/www/LEEME.txt

WORKDIR /var/www
USER www-data
CMD ["sleep", "infinity"]
