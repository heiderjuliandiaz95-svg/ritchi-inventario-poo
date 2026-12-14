// =====================================================
//  IMPRESION: etiquetas y remisiones
//  Las dos abren una ventana nueva con un boton "Imprimir ahora".
//  Lo comun esta en la clase padre y cada hija pone su contenido.
// =====================================================

function formatoPesos(valor) {
  if (!valor) return '—';
  return '$' + Number(valor).toLocaleString('es-CO');
}

class DocumentoImprimible {
  constructor() {
    if (this.constructor === DocumentoImprimible) {
      throw new Error('DocumentoImprimible es una clase abstracta');
    }
  }

  // estos los pone cada hija
  titulo() {
    throw new Error('Falta implementar titulo()');
  }
  estilos() {
    return '';
  }
  contenido() {
    throw new Error('Falta implementar contenido()');
  }

  // arma la pagina completa. @media print oculta el boton cuando se imprime
  html() {
    return '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>' + this.titulo() + '</title>' +
      '<style>*{box-sizing:border-box;margin:0;padding:0} body{font-family:Arial,sans-serif;background:#fff}' +
      '.btn-imp{position:fixed;top:12px;right:12px;padding:12px 26px;background:#0F2D5A;color:#fff;border:none;' +
      'border-radius:8px;font-size:15px;font-weight:bold;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.2);z-index:999}' +
      '@media print{.btn-imp{display:none!important} body{margin:0}}' + this.estilos() + '</style>' +
      '</head><body><button class="btn-imp" onclick="window.print()">Imprimir ahora</button>' +
      this.contenido() + '</body></html>';
  }

  // la abro en una ventana nueva porque en Brave el window.print() de la pagina
  // principal siempre se iba directo a "Guardar como PDF"
  abrir() {
    let ventana = window.open('', '_blank', 'width=820,height=700');
    ventana.document.write(this.html());
    ventana.document.close();
  }
}

// ----- Etiqueta tamaño carta que se pega en el equipo -----
class Etiqueta extends DocumentoImprimible {
  constructor(productos) {
    super();
    this.productos = productos;
  }

  titulo() {
    return 'Etiquetas Ritchi';
  }

  estilos() {
    return '.etiqueta-print{width:21.59cm;height:27.94cm;display:flex;gap:1.2cm;border:3px solid #000;padding:1.5cm;page-break-after:always}' +
      '.etiqueta-left{flex:1;display:flex;flex-direction:column;justify-content:center;border-right:2px dashed #bbb;padding-right:1.2cm}' +
      '.etiqueta-nombre{font-size:32px;font-weight:900;text-transform:uppercase;line-height:1.1;margin-bottom:10px;border-bottom:3px solid #000;padding-bottom:12px}' +
      '.etiqueta-marca{font-size:16px;color:#555;margin-bottom:24px;font-weight:600;text-transform:uppercase;letter-spacing:1px}' +
      '.etiqueta-specs{border-collapse:collapse;width:100%;margin-bottom:28px} .etiqueta-specs tr{border-bottom:1px solid #e0e0e0}' +
      '.spec-key{font-size:13px;font-weight:900;color:#444;padding:10px 18px 10px 0;white-space:nowrap;text-transform:uppercase;width:140px}' +
      '.spec-val{font-size:20px;font-weight:700;padding:10px 0} .uso-val{font-size:18px;font-style:italic;white-space:pre-wrap}' +
      '.etiqueta-precio{font-size:44px;font-weight:900;color:#0F2D5A;margin-top:auto;padding-top:18px;border-top:3px solid #0F2D5A}' +
      '.etiqueta-id{font-size:12px;color:#999;margin-top:8px}' +
      '.etiqueta-right{width:220px;display:flex;align-items:center;justify-content:center;flex-shrink:0} .etiqueta-right .codigo-barras{width:100%} .etiqueta-right svg{width:100%!important;height:auto!important}';
  }

  contenido() {
    let html = '';
    for (let i = 0; i < this.productos.length; i++) {
      let p = this.productos[i];
      // la ficha depende del tipo de producto (polimorfismo)
      let filas = '';
      let ficha = p.fichaTecnica();
      for (let j = 0; j < ficha.length; j++) {
        filas += '<tr><td class="spec-key">' + ficha[j][0] + '</td><td class="spec-val">' + ficha[j][1] + '</td></tr>';
      }
      if (p.notas) filas += '<tr><td class="spec-key">Uso</td><td class="spec-val uso-val">' + p.notas + '</td></tr>';
      if (p.accesorios) filas += '<tr><td class="spec-key">Accesorios</td><td class="spec-val" style="font-size:0.78rem">' + p.accesorios + '</td></tr>';

      html += '<div class="etiqueta-print"><div class="etiqueta-left">' +
        '<div class="etiqueta-nombre">' + p.getNombre() + '</div>' +
        '<div class="etiqueta-marca">' + p.marca + ' &nbsp;|&nbsp; ' + p.categoria + '</div>' +
        '<table class="etiqueta-specs">' + filas + '</table>' +
        '<div class="etiqueta-precio">' + formatoPesos(p.getPrecio()) + '</div>' +
        '<div class="etiqueta-id">ID: #' + p.getId() + '</div></div>' +
        '<div class="etiqueta-right">' + this.codigoBarras(p.getId()) + '</div></div>';
    }
    return html;
  }

  // el codigo de barras lo dibujo aqui en la pagina principal con JsBarcode
  // (la libreria esta en index.html) y lo paso ya dibujado a la ventana nueva,
  // asi no depende de que la libreria alcance a cargar en esa ventana.
  codigoBarras(id) {
    let svgTexto = '';
    if (typeof document !== 'undefined' && typeof JsBarcode !== 'undefined') {
      let svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      JsBarcode(svg, String(id), { width: 2.8, height: 120, fontSize: 18, margin: 8, displayValue: true });
      svgTexto = svg.outerHTML;
    }
    return '<div class="codigo-barras" data-id="' + id + '">' + svgTexto + '</div>';
  }
}

// ----- Remision de pago -----
class DocumentoRemision extends DocumentoImprimible {
  constructor(remision) {
    super();
    this.remision = remision;
  }

  titulo() {
    return 'Remisión ' + this.remision.getNumero();
  }

  contenido() {
    let r = this.remision;
    let productos = r.getProductos();
    let filas = '';
    let celda = 'padding:8px 12px;font-size:13px;border:1px solid #ddd';
    for (let i = 0; i < productos.length; i++) {
      let p = productos[i];
      let fondo = (i % 2 === 0) ? '#f9f9f9' : '#fff';
      filas += '<tr style="background:' + fondo + '">' +
        '<td style="' + celda + '">' + (i + 1) + '</td>' +
        '<td style="' + celda + '"><strong>' + p.getNombre() + '</strong></td>' +
        '<td style="' + celda + '">' + p.categoria + '</td>' +
        '<td style="' + celda + ';text-align:right">' + formatoPesos(p.getPrecio()) + '</td></tr>';
    }
    let plural = productos.length > 1 ? 's' : '';
    let th = 'padding:10px 12px;font-size:12px;text-align:left;border:1px solid #0a2040';

    return '<div style="max-width:680px;margin:0 auto;padding:30px">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0F2D5A;padding-bottom:16px;margin-bottom:20px">' +
      '<div><img src="' + LOGO_RITCHI + '" alt="Ritchi" style="height:52px;object-fit:contain;display:block;margin-bottom:4px">' +
      '<p style="font-size:11px;color:#888;margin:3px 0">Inventario y Equipos</p></div>' +
      '<div style="text-align:right"><p style="font-size:11px;color:#888;text-transform:uppercase;letter-spacing:1px">Remisión N°</p>' +
      '<p style="font-size:18px;font-weight:900;color:#0F2D5A;margin:2px 0">' + r.getNumero() + '</p>' +
      '<p style="font-size:12px;color:#888">' + r.fechaTexto() + '</p></div></div>' +
      '<div style="background:#f0f4f8;border-radius:8px;padding:14px 18px;margin-bottom:20px">' +
      '<p style="font-size:10px;color:#888;text-transform:uppercase;letter-spacing:1px">Señor(a) cliente</p>' +
      '<p style="font-size:17px;font-weight:800;color:#1a2740;margin:3px 0">' + r.getCliente() + '</p></div>' +
      '<table style="width:100%;border-collapse:collapse;margin-bottom:16px"><thead><tr style="background:#0F2D5A;color:#fff">' +
      '<th style="' + th + '">#</th><th style="' + th + '">Producto</th><th style="' + th + '">Categoría</th>' +
      '<th style="' + th + ';text-align:right">Precio</th></tr></thead><tbody>' + filas + '</tbody></table>' +
      '<div style="background:#0F2D5A;color:#fff;border-radius:8px;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">' +
      '<span style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:1px">Total a pagar (' + productos.length + ' equipo' + plural + ')</span>' +
      '<span style="font-size:22px;font-weight:900">' + formatoPesos(r.getTotal()) + '</span></div>' +
      '<p style="font-size:11px;color:#aaa;text-align:center;border-top:1px solid #eee;padding-top:14px">Diríjase a caja con esta remisión para efectuar el pago. ¡Gracias por su compra!</p>' +
      '</div>';
  }
}
