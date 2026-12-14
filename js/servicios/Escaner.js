

class Escaner {
  constructor(alLeer) {
    this.alLeer = alLeer; // funcion que se llama con el codigo leido
    this.buffer = '';
    this.temporizador = null;
  }

  procesarTecla(tecla) {
    if (tecla === 'Enter') {
      clearTimeout(this.temporizador);
      let codigo = this.buffer.trim();
      this.buffer = '';
      if (codigo.length > 3) {
        this.alLeer(codigo);
      }
      return;
    }
    // solo letras y numeros
    if (/^[0-9a-zA-Z]$/.test(tecla)) {
      this.buffer = this.buffer + tecla;
      clearTimeout(this.temporizador);
      // si pasan 200 ms sin teclas no era el lector, era una persona escribiendo
      let escaner = this;
      this.temporizador = setTimeout(function () {
        escaner.buffer = '';
      }, 200);
    }
  }
}
