

class Producto {
  // atributos privados: solo se leen con los get de abajo
  #id;
  #nombre;
  #precio;
  #estado;

  constructor(datos) {
    // Producto es abstracta, no se puede hacer new Producto()
    if (this.constructor === Producto) {
      throw new Error('Producto es una clase abstracta');
    }
    this.#id = datos.id || Date.now();
    this.#nombre = datos.nombre || '';
    this.#precio = Number(datos.precio) || 0;
    this.#estado = datos.estado || 'Disponible';
    this.marca = datos.marca || '';
    this.categoria = datos.categoria || '';
    this.notas = datos.notas || '';
    this.accesorios = datos.accesorios || '';
    this.acc_extra = datos.acc_extra || '';
    this.imgs = datos.imgs || [];
  }

  getId() {
    return this.#id;
  }
  getNombre() {
    return this.#nombre;
  }
  getPrecio() {
    return this.#precio;
  }
  getEstado() {
    return this.#estado;
  }

  // solo se aceptan estos tres estados
  cambiarEstado(nuevoEstado) {
    let estados = ['Disponible', 'Vendido', 'Reservado'];
    if (!estados.includes(nuevoEstado)) {
      throw new Error('Estado no válido: ' + nuevoEstado);
    }
    this.#estado = nuevoEstado;
  }

  estaVendido() {
    return this.#estado === 'Vendido';
  }

  // revisa que los datos esten bien antes de guardar
  // devuelve una lista con los errores (si esta vacia, todo bien)
  validar() {
    let errores = [];
    if (this.#nombre.trim() === '') {
      errores.push('El nombre es obligatorio.');
    }
    if (this.#precio <= 0) {
      errores.push('El precio debe ser mayor que cero.');
    }
    return errores;
  }

  // ---- metodos que cada hija cambia (polimorfismo) ----

  // ficha tecnica: lista de [nombre, valor]
  fichaTecnica() {
    return [];
  }

  // las "pastillitas" grises que salen en la tarjeta del catalogo
  chips() {
    return [];
  }

  // datos propios de la hija para guardarlos
  datosTecnicos() {
    return {};
  }

  // convierte el objeto al mismo formato que ya tenia en Firebase
  toJSON() {
    let tecnicos = this.datosTecnicos();
    return {
      id: this.#id,
      nombre: this.#nombre,
      marca: this.marca,
      precio: String(this.#precio),
      cpu: tecnicos.cpu || '',
      ram: tecnicos.ram || '',
      disco: tecnicos.disco || '',
      so: tecnicos.so || '',
      pulgadas: tecnicos.pulgadas || '',
      notas: this.notas,
      accesorios: this.accesorios,
      acc_extra: this.acc_extra,
      estado: this.#estado,
      categoria: this.categoria,
      imgs: this.imgs
    };
  }
}

// ----- PC Solo (torres y portatiles) -----
class Computador extends Producto {
  constructor(datos) {
    super(datos);
    this.cpu = datos.cpu || '';
    this.ram = datos.ram || '';
    this.disco = datos.disco || '';
    this.so = datos.so || '';
    this.pulgadas = datos.pulgadas || ''; // la pantalla si es portatil
  }

  fichaTecnica() {
    let ficha = [];
    if (this.cpu) ficha.push(['Procesador', this.cpu]);
    if (this.ram) ficha.push(['RAM', this.ram]);
    if (this.disco) ficha.push(['Almacenamiento', this.disco]);
    if (this.pulgadas) ficha.push(['Pulgadas', this.pulgadas]);
    if (this.so) ficha.push(['Sistema Operativo', this.so]);
    return ficha;
  }

  chips() {
    let lista = [];
    if (this.cpu) lista.push(this.cpu);
    if (this.ram) lista.push(this.ram);
    if (this.disco) lista.push(this.disco);
    return lista;
  }

  datosTecnicos() {
    return { cpu: this.cpu, ram: this.ram, disco: this.disco, so: this.so, pulgadas: this.pulgadas };
  }
}

// ----- Combo (PC + Monitor): es un computador que ademas trae monitor -----
// hereda todo de Computador y solo cambio las pastillas para que se vea el monitor
class Combo extends Computador {
  constructor(datos) {
    super(datos);
  }

  chips() {
    let lista = super.chips(); // las del computador
    if (this.pulgadas) lista.push('Monitor ' + this.pulgadas); // y le agrego el monitor
    return lista;
  }
}

// ----- Monitor Solo -----
class Monitor extends Producto {
  constructor(datos) {
    super(datos);
    this.pulgadas = datos.pulgadas || '';
  }

  fichaTecnica() {
    if (this.pulgadas) {
      return [['Pulgadas', this.pulgadas]];
    }
    return [];
  }

  chips() {
    if (this.pulgadas) return [this.pulgadas];
    return [];
  }

  datosTecnicos() {
    return { pulgadas: this.pulgadas };
  }
}

// ----- Mouse y Teclado / Accesorios -----
// no tienen ficha tecnica, solo nombre, marca y notas
class Accesorio extends Producto {
  constructor(datos) {
    super(datos);
  }
}

// Recibe los datos (de Firebase o del formulario) y crea la clase que toca segun la categoria
class FabricaProductos {
  static categorias = ['Combo (PC + Monitor)', 'PC Solo', 'Monitor Solo', 'Mouse y Teclado', 'Accesorios'];

  static crear(datos) {
    if (datos.categoria === 'PC Solo') {
      return new Computador(datos);
    } else if (datos.categoria === 'Combo (PC + Monitor)') {
      return new Combo(datos);
    } else if (datos.categoria === 'Monitor Solo') {
      return new Monitor(datos);
    } else {
      // Mouse y Teclado, Accesorios o cualquier otra
      return new Accesorio(datos);
    }
  }
}
