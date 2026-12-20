FROM python:3.13-slim-bookworm

# Locale UTF-8: el contenido está en español (tildes y eñes).
ENV LANG=C.UTF-8 LC_ALL=C.UTF-8

RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash-completion less nano curl jq sqlite3 procps \
 && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /bin/bash alumno
COPY --chown=alumno:alumno ejercicios/ /home/alumno/
COPY motd /etc/motd
RUN echo 'cat /etc/motd' >> /home/alumno/.bashrc

WORKDIR /home/alumno
USER alumno
