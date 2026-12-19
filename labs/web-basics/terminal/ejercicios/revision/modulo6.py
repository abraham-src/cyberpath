import urllib.request

# Vista previa de un enlace que pega el usuario
def vista_previa(url):
    with urllib.request.urlopen(url, timeout=5) as r:
        return r.read(2048)
