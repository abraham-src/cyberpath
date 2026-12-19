import hashlib

# Guarda la contraseña de un usuario nuevo
def guardar_clave(con, usuario, clave):
    resumen = hashlib.md5(clave.encode()).hexdigest()
    con.execute("UPDATE usuarios SET hash_clave = ? WHERE usuario = ?", (resumen, usuario))
