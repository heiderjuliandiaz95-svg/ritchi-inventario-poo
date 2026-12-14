
class ProcesadorImagenes {
  constructor() {
    this.quitarFondoFn = null; // la libreria se carga solo la primera vez
  }

  async cargarLibreria() {
    if (this.quitarFondoFn === null) {
      let modulo = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.4.5/dist/background-removal.js');
      this.quitarFondoFn = modulo.removeBackground;
    }
    return this.quitarFondoFn;
  }

  // la dejo maximo de 1200 px y en formato webp para que pese poco
  comprimir(dataUrl, maxPx, calidad) {
    maxPx = maxPx || 1200;
    calidad = calidad || 0.82;
    return new Promise(function (resolver) {
      let img = new Image();
      img.onload = function () {
        let ancho = img.width;
        let alto = img.height;
        if (ancho > maxPx || alto > maxPx) {
          if (ancho > alto) {
            alto = Math.round(alto * maxPx / ancho);
            ancho = maxPx;
          } else {
            ancho = Math.round(ancho * maxPx / alto);
            alto = maxPx;
          }
        }
        let canvas = document.createElement('canvas');
        canvas.width = ancho;
        canvas.height = alto;
        canvas.getContext('2d').drawImage(img, 0, 0, ancho, alto);
        resolver(canvas.toDataURL('image/webp', calidad));
      };
      img.src = dataUrl;
    });
  }

  leerArchivo(archivo) {
    return new Promise(function (resolver, rechazar) {
      let lector = new FileReader();
      lector.onload = function (e) { resolver(e.target.result); };
      lector.onerror = rechazar;
      lector.readAsDataURL(archivo);
    });
  }

  async procesar(archivo) {
    let dataUrl = await this.leerArchivo(archivo);
    try {
      let quitarFondo = await this.cargarLibreria();
      let blob = await fetch(dataUrl).then(function (r) { return r.blob(); });
      let sinFondo = await quitarFondo(blob);
      let sinFondoUrl = await this.leerArchivo(sinFondo);
      return await this.comprimir(sinFondoUrl);
    } catch (error) {
      // si falla quitar el fondo, por lo menos la comprimo
      console.warn('No se pudo quitar el fondo, uso la original:', error);
      return await this.comprimir(dataUrl);
    }
  }
}
