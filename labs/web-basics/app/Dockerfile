FROM python:3.13-alpine
RUN adduser -D -H tienda
COPY app.py tienda.db /app/
COPY static/ /app/static/
USER tienda
WORKDIR /app
CMD ["python3", "-u", "app.py"]
