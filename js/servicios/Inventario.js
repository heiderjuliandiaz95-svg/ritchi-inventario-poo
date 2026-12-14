

class Inventario {
  constructor(baseDatos) {
    this.bd = baseDatos;
    this.productos = [];
  }

  // carga los productos y se queda escuchando cambios
  cargar(alCambiar, alFallar) {
    let inventario = this; // guardo "this" porque dentro de la funcion cambia
    this.bd.escuchar(function (datos) {
      if (!datos) {
        // base de datos vacia: cargo los de prueba
        inventario.productos = [];
        for (let i = 0; i < DEMO.length; i++) {
          inventario.productos.push(FabricaProductos.crear(DEMO[i]));
        }
        inventario.guardar();
      } else {
        inventario.productos = [];
        let lista = Object.values(datos);
        for (let i = 0; i < lista.length; i++) {
          inventario.productos.push(FabricaProductos.crear(lista[i]));
        }
        // ordeno por id (los mas viejos primero)
        inventario.productos.sort(function (a, b) {
          return a.getId() - b.getId();
        });
      }
      alCambiar();
    }, alFallar);
  }

  // guarda todo con el id como llave
  guardar() {
    let objeto = {};
    for (let i = 0; i < this.productos.length; i++) {
      objeto[this.productos[i].getId()] = this.productos[i].toJSON();
    }
    return this.bd.guardar(objeto);
  }

  buscarPorId(id) {
    for (let i = 0; i < this.productos.length; i++) {
      if (this.productos[i].getId() == id) {
        return this.productos[i];
      }
    }
    return null;
  }

  // si ya existe lo reemplaza (editar), si no lo agrega (nuevo)
  guardarProducto(producto) {
    let errores = producto.validar();
    if (errores.length > 0) {
      throw new Error(errores.join(' '));
    }
    let encontrado = false;
    for (let i = 0; i < this.productos.length; i++) {
      if (this.productos[i].getId() == producto.getId()) {
        this.productos[i] = producto;
        encontrado = true;
      }
    }
    if (!encontrado) {
      this.productos.push(producto);
    }
    this.guardar();
  }

  eliminar(id) {
    let nuevaLista = [];
    for (let i = 0; i < this.productos.length; i++) {
      if (this.productos[i].getId() != id) {
        nuevaLista.push(this.productos[i]);
      }
    }
    this.productos = nuevaLista;
    this.guardar();
  }

  cambiarEstado(id, estado) {
    let producto = this.buscarPorId(id);
    if (producto === null) {
      throw new Error('Producto #' + id + ' no encontrado');
    }
    producto.cambiarEstado(estado);
    this.guardar();
  }

  disponibles() {
    let lista = [];
    for (let i = 0; i < this.productos.length; i++) {
      if (!this.productos[i].estaVendido()) {
        lista.push(this.productos[i]);
      }
    }
    return lista;
  }

  // categorias que hay en el inventario, con "Todos" de primero
  categorias() {
    let lista = ['Todos'];
    for (let i = 0; i < this.productos.length; i++) {
      if (!lista.includes(this.productos[i].categoria)) {
        lista.push(this.productos[i].categoria);
      }
    }
    return lista;
  }

  // filtro del catalogo: por categoria y por nombre
  filtrarCatalogo(categoria, texto) {
    let resultado = [];
    for (let i = 0; i < this.productos.length; i++) {
      let p = this.productos[i];
      let okCategoria = categoria === 'Todos' || p.categoria === categoria;
      let okTexto = p.getNombre().toLowerCase().includes(texto.toLowerCase());
      if (okCategoria && okTexto) {
        resultado.push(p);
      }
    }
    return resultado;
  }

  // filtro del inventario: por nombre y por numero de id
  filtrarInventario(texto, id) {
    let resultado = [];
    for (let i = 0; i < this.productos.length; i++) {
      let p = this.productos[i];
      if (p.getNombre().toLowerCase().includes(texto.toLowerCase()) && String(p.getId()).includes(id)) {
        resultado.push(p);
      }
    }
    return resultado;
  }

  // crea la remision de los productos seleccionados y los marca como vendidos
  async generarRemision(ids, cliente) {
    if (ids.length === 0) {
      throw new Error('Selecciona al menos un producto.');
    }
    let productos = [];
    for (let i = 0; i < ids.length; i++) {
      let p = this.buscarPorId(ids[i]);
      if (p === null) {
        throw new Error('Producto #' + ids[i] + ' no encontrado');
      }
      if (p.estaVendido()) {
        throw new Error('"' + p.getNombre() + '" ya fue vendido.');
      }
      productos.push(p);
    }
    if (!cliente || cliente.trim() === '') {
      throw new Error('Escribe el nombre del cliente.');
    }

    let numero = await this.bd.siguienteNumeroRemision();
    // padStart rellena con ceros: 7 -> 0007
    let remision = new Remision('RIT-' + String(numero).padStart(4, '0'), cliente, productos);

    // ya se vendieron, asi no se pueden vender otra vez
    for (let i = 0; i < productos.length; i++) {
      productos[i].cambiarEstado('Vendido');
    }
    this.guardar();
    await this.bd.guardarRemision(remision.toJSON());
    return remision;
  }
}
