// Código del cliente de la tienda. Todo lo que está aquí lo puede leer cualquier visitante.
const VERSION_API = 'v1';
// const API_ANTIGUA = '/api/v0/productos'; // retirada en 2025

async function cargarProductos() {
  const respuesta = await fetch(`/api/${VERSION_API}/productos`);
  const productos = await respuesta.json();
  const lista = document.getElementById('productos');
  for (const p of productos) {
    const li = document.createElement('li');
    li.textContent = p.nombre + ' - $' + p.precio; // textContent, nunca innerHTML con datos
    lista.appendChild(li);
  }
}

cargarProductos();
