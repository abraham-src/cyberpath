# Devuelve un producto por su identificador
def obtener_producto(con, ident):
    return con.execute("SELECT * FROM productos WHERE id = ?", (int(ident),)).fetchone()
