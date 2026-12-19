FROM python:3.13-alpine
RUN adduser -D -H servicio
COPY servicio.py /app/servicio.py
USER servicio
CMD ["python3", "-u", "/app/servicio.py"]
