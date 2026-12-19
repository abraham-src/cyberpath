FROM alpine:3.22
RUN apk add --no-cache dnsmasq
COPY lab.conf lab.hosts /etc/dnsmasq.d/
EXPOSE 53/udp 53/tcp
CMD ["dnsmasq", "--keep-in-foreground", "--log-facility=-", "--user=dnsmasq", "--conf-file=/etc/dnsmasq.d/lab.conf"]
