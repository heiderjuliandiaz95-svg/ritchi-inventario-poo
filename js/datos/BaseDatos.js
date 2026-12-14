

class BaseDatos {
  constructor() {
    if (this.constructor === BaseDatos) {
      throw new Error('BaseDatos es una clase abstracta');
    }
  }

  // estos los tiene que hacer cada hija
  escuchar(alRecibir, alFallar) {
    throw new Error('Falta implementar escuchar()');
  }
  guardar(objeto) {
    throw new Error('Falta implementar guardar()');
  }
  async siguienteNumeroRemision() {
    throw new Error('Falta implementar siguienteNumeroRemision()');
  }
  async guardarRemision(datos) {
    throw new Error('Falta implementar guardarRemision()');
  }
}

// ----- Firebase Realtime Database -----
class BaseDatosFirebase extends BaseDatos {
  constructor(configuracion) {
    super();
    firebase.initializeApp(configuracion);
    this.raiz = firebase.database();
    this.inventario = this.raiz.ref('inventario');
  }

  // cada vez que algo cambia en la base de datos (desde este u otro computador)
  // se llama la funcion alRecibir con los datos nuevos
  escuchar(alRecibir, alFallar) {
    this.inventario.on('value', function (snap) {
      alRecibir(snap.val());
    }, function (error) {
      alFallar('No pude leer la base de datos: ' + error.message);
    });
  }

  // guardo cada equipo con su id como llave: inventario/1780664099865 = {...}
  guardar(objeto) {
    return this.inventario.set(objeto);
  }

  // uso transaction porque si dos personas sacan una remision al mismo tiempo
  // con un get y un set normal les podia salir el mismo numero
  async siguienteNumeroRemision() {
    let resultado = await this.raiz.ref('contadores/remisiones').transaction(function (actual) {
      return (actual || 0) + 1;
    });
    return resultado.snapshot.val();
  }

  async guardarRemision(datos) {
    await this.raiz.ref('remisiones/' + datos.numero).set(datos);
  }
}

// ----- localStorage del navegador -----
class BaseDatosLocal extends BaseDatos {
  constructor(clave) {
    super();
    this.clave = clave;
  }

  escuchar(alRecibir, alFallar) {
    let texto = localStorage.getItem(this.clave);
    if (texto) {
      alRecibir(JSON.parse(texto));
    } else {
      alRecibir(null);
    }
  }

  guardar(objeto) {
    localStorage.setItem(this.clave, JSON.stringify(objeto));
  }

  async siguienteNumeroRemision() {
    let numero = Number(localStorage.getItem(this.clave + '_contador')) || 0;
    numero = numero + 1;
    localStorage.setItem(this.clave + '_contador', numero);
    return numero;
  }

  async guardarRemision(datos) {
    let lista = JSON.parse(localStorage.getItem(this.clave + '_remisiones')) || [];
    lista.push(datos);
    localStorage.setItem(this.clave + '_remisiones', JSON.stringify(lista));
  }
}
