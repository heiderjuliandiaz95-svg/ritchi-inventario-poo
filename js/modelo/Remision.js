
class Remision {
  #numero;
  #cliente;
  #productos;
  #fecha;

  constructor(numero, cliente, productos) {
    // el numero tiene que ser RIT- y 4 numeros, ej: RIT-0001
    if (!/^RIT-[0-9]{4,}$/.test(numero)) {
      throw new Error('Número de remisión inválido: ' + numero);
    }
    if (!cliente || cliente.trim() === '') {
      throw new Error('Escribe el nombre del cliente.');
    }
    if (!productos || productos.length === 0) {
      throw new Error('Selecciona al menos un producto.');
    }
    this.#numero = numero;
    this.#cliente = cliente.trim();
    this.#productos = productos;
    this.#fecha = new Date();
  }

  getNumero() {
    return this.#numero;
  }
  getCliente() {
    return this.#cliente;
  }
  getProductos() {
    return this.#productos;
  }
  getFecha() {
    return this.#fecha;
  }

  // suma los precios de todos los productos
  getTotal() {
    let total = 0;
    for (let i = 0; i < this.#productos.length; i++) {
      total = total + this.#productos[i].getPrecio();
    }
    return total;
  }

  // fecha bonita: 13 de diciembre de 2026
  fechaTexto() {
    return this.#fecha.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  toJSON() {
    let ids = [];
    for (let i = 0; i < this.#productos.length; i++) {
      ids.push(this.#productos[i].getId());
    }
    return {
      numero: this.#numero,
      cliente: this.#cliente,
      productos: ids,
      total: this.getTotal(),
      fecha: this.#fecha.toISOString()
    };
  }
}
