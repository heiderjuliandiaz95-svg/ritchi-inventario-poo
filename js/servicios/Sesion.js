

class Sesion {
  static MAX_INTENTOS = 5;

  // en la demo el usuario es admin / admin123
  constructor(usuario, clave) {
    this.usuario = usuario;
    this.clave = clave;
    this.esAdmin = false;
    this.intentosFallidos = 0;
  }

  // devuelve true si entro, si no lanza un error con el motivo
  ingresar(usuario, clave) {
    if (this.intentosFallidos >= Sesion.MAX_INTENTOS) {
      throw new Error('Demasiados intentos fallidos. Recarga la página.');
    }
    if (usuario === this.usuario && clave === this.clave) {
      this.esAdmin = true;
      this.intentosFallidos = 0;
      return true;
    }
    this.intentosFallidos++;
    throw new Error('Credenciales incorrectas.');
  }

  salir() {
    this.esAdmin = false;
  }
}
