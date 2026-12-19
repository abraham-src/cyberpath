FROM debian:bookworm-slim

RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash-completion less nano curl ca-certificates dnsutils iproute2 iputils-ping \
      netcat-openbsd tcpdump traceroute ipcalc procps libxml2-utils gawk \
 && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /bin/bash alumno
COPY --chown=alumno:alumno ejercicios/ /home/alumno/
COPY motd /etc/motd
RUN echo 'cat /etc/motd' >> /home/alumno/.bashrc

WORKDIR /home/alumno
USER alumno
