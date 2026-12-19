// Muestra los comentarios de un producto
function mostrarComentarios(comentarios) {
  const lista = document.getElementById('comentarios');
  for (const c of comentarios) {
    lista.innerHTML += '<li>' + c.autor + ': ' + c.texto + '</li>';
  }
}
