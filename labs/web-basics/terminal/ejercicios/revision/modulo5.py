# Devuelve un pedido; el usuario ya está autenticado
def ver_pedido(con, usuario_actual, pedido_id):
    return con.execute("SELECT * FROM pedidos WHERE id = ?", (pedido_id,)).fetchone()
