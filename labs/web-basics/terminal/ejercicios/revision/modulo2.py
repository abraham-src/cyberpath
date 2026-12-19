# Búsqueda de productos por nombre
def buscar(con, texto):
    consulta = f"SELECT * FROM productos WHERE nombre LIKE '%{texto}%'"
    return con.execute(consulta).fetchall()
