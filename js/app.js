

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBm_v-_P4MtwaHrCvk0bfw51ZwJiKbLuUs",
  authDomain: "ritchidem.firebaseapp.com",
  databaseURL: "https://ritchidem-default-rtdb.firebaseio.com",
  projectId: "ritchidem",
  storageBucket: "ritchidem.firebasestorage.app",
  messagingSenderId: "570636105478",
  appId: "1:570636105478:web:1f509636844880899f5087"
};

class App {
  constructor(inventario, sesion, excel, imagenes) {
    this.inventario = inventario;
    this.sesion = sesion;
    this.excel = excel;
    this.imagenes = imagenes;

    // estado de la pantalla
    this.pestana = 'catalog';
    this.modal = null;          // 'form', 'quicksell' o 'factura'
    this.editId = null;
    this.verId = null;
    this.escaneadoId = null;
    this.seleccionados = new Set();
    this.textoBusqueda = '';
    this.idBusqueda = '';
    this.categoriaFiltro = 'Todos';
    this.imagenesTemp = [];
    this.procesando = 0;        // cuantas imagenes se estan procesando
    this.carruseles = {};       // en que foto va cada carrusel
  }

  iniciar() {
    let app = this;
    this.inventario.cargar(function () {
      app.render();
    }, function (mensaje) {
      app.aviso(mensaje, 'err');
    });
  }

  // ---------- avisos (toast) ----------
  aviso(mensaje, tipo) {
    let viejo = document.getElementById('scan-toast');
    if (viejo) viejo.remove();
    let div = document.createElement('div');
    div.id = 'scan-toast';
    div.className = 'scan-toast ' + tipo;
    div.textContent = mensaje;
    document.body.appendChild(div);
    setTimeout(function () {
      if (div.parentNode) div.remove();
    }, 2700);
  }

  // ---------- login ----------
  botonAdmin() {
    if (this.sesion.esAdmin) {
      this.sesion.salir();
      this.pestana = 'catalog';
      this.render();
      return;
    }
    let usuario = prompt('Usuario:');
    let clave = prompt('Contraseña:');
    try {
      this.sesion.ingresar(usuario, clave);
      this.pestana = 'inventory';
      this.render();
    } catch (error) {
      alert(error.message);
    }
  }

  cambiarPestana(pestana) {
    this.pestana = pestana;
    this.render();
  }

  // ---------- escaner ----------
  productoEscaneado(codigo) {
    let p = this.inventario.buscarPorId(Number(codigo));
    if (p === null) {
      this.aviso('Producto #' + codigo + ' no encontrado', 'err');
      return;
    }
    this.aviso('Encontrado: ' + p.getNombre(), 'ok');
    this.escaneadoId = p.getId();
    this.modal = 'quicksell';
    this.render();
  }

  cambiarEstado(id, estado) {
    this.inventario.cambiarEstado(id, estado);
    this.aviso('Estado cambiado a: ' + estado, 'ok');
    this.modal = null;
    this.escaneadoId = null;
    this.render();
  }

  eliminar(id) {
    let p = this.inventario.buscarPorId(id);
    if (!confirm('¿Eliminar "' + p.getNombre() + '"?\n\nEsta acción no se puede deshacer.')) return;
    this.inventario.eliminar(id);
    this.seleccionados.delete(id);
    this.aviso('Producto eliminado', 'ok');
    this.modal = null;
    this.verId = null;
    this.render();
  }

  marcar(id) {
    if (this.seleccionados.has(id)) {
      this.seleccionados.delete(id);
    } else {
      this.seleccionados.add(id);
    }
    this.render();
  }

  marcarTodos(marcado) {
    this.seleccionados.clear();
    if (marcado) {
      for (let i = 0; i < this.inventario.productos.length; i++) {
        this.seleccionados.add(this.inventario.productos[i].getId());
      }
    }
    this.render();
  }

  productosSeleccionados() {
    let lista = [];
    let ids = Array.from(this.seleccionados);
    for (let i = 0; i < ids.length; i++) {
      let p = this.inventario.buscarPorId(ids[i]);
      if (p) lista.push(p);
    }
    return lista;
  }

  // ---------- carrusel de fotos ----------
  moverCarrusel(uid, id, direccion, evento) {
    if (evento) evento.stopPropagation();
    let p = this.inventario.buscarPorId(id);
    if (!p || p.imgs.length <= 1) return;
    let total = p.imgs.length;
    let actual = this.carruseles[uid] || 0;
    this.ponerFoto(uid, (actual + direccion + total) % total);
  }

  ponerFoto(uid, indice, evento) {
    if (evento) evento.stopPropagation();
    this.carruseles[uid] = indice;
    let pista = document.querySelector('[data-carousel="' + uid + '"] .carousel-track');
    let puntos = document.querySelectorAll('[data-carousel="' + uid + '"] .carousel-dot');
    if (pista) pista.style.transform = 'translateX(-' + (indice * 100) + '%)';
    for (let i = 0; i < puntos.length; i++) {
      puntos[i].classList.toggle('active', i === indice);
    }
  }

  carrusel(p, sufijo) {
    let uid = p.getId() + (sufijo || '');
    let indice = this.carruseles[uid] || 0;
    if (p.imgs.length === 0) {
      return '<div class="carousel" data-carousel="' + uid + '"><div class="no-img">Sin foto</div></div>';
    }
    let fotos = '';
    for (let i = 0; i < p.imgs.length; i++) {
      fotos += '<div class="carousel-slide"><img src="' + p.imgs[i] + '" alt="foto"></div>';
    }
    let controles = '';
    if (p.imgs.length > 1) {
      let puntos = '';
      for (let i = 0; i < p.imgs.length; i++) {
        puntos += '<button class="carousel-dot ' + (i === indice ? 'active' : '') + '" onclick="app.ponerFoto(\'' + uid + '\', ' + i + ', event)"></button>';
      }
      controles = '<button class="carousel-btn prev" onclick="app.moverCarrusel(\'' + uid + '\', ' + p.getId() + ', -1, event)">‹</button>' +
        '<button class="carousel-btn next" onclick="app.moverCarrusel(\'' + uid + '\', ' + p.getId() + ', 1, event)">›</button>' +
        '<div class="carousel-dots">' + puntos + '</div>';
    }
    return '<div class="carousel" data-carousel="' + uid + '">' +
      '<div class="carousel-track" style="transform:translateX(-' + (indice * 100) + '%)">' + fotos + '</div>' + controles + '</div>';
  }

  // ---------- imagenes del formulario ----------
  agregarImagenes(archivos) {
    let app = this;
    for (let i = 0; i < archivos.length; i++) {
      this.procesando++;
      this.pintarImagenes();
      this.imagenes.procesar(archivos[i]).then(function (resultado) {
        app.imagenesTemp.push(resultado);
      }).catch(function () {
        app.aviso('Error procesando imagen', 'err');
      }).finally(function () {
        app.procesando--;
        app.pintarImagenes();
      });
    }
  }

  quitarImagen(indice) {
    this.imagenesTemp.splice(indice, 1);
    this.pintarImagenes();
  }

  pintarImagenes() {
    let grid = document.getElementById('img-preview-grid');
    if (!grid) return;
    let html = '';
    for (let i = 0; i < this.imagenesTemp.length; i++) {
      html += '<div class="img-preview-item"><img src="' + this.imagenesTemp[i] + '">' +
        '<button class="remove-img" onclick="app.quitarImagen(' + i + ')" title="Eliminar">✕</button></div>';
    }
    for (let i = 0; i < this.procesando; i++) {
      html += '<div class="img-preview-item" style="display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;background:#f0f4f8">' +
        '<div style="width:28px;height:28px;border:3px solid #e0e8f0;border-top-color:var(--accent);border-radius:50%;animation:spin 0.8s linear infinite"></div>' +
        '<span style="font-size:9px;color:var(--muted)">Procesando...</span></div>';
    }
    grid.innerHTML = html;
  }

  // ---------- formulario nuevo / editar ----------
  abrirFormulario(id) {
    this.editId = id;
    this.imagenesTemp = [];
    if (id) {
      this.imagenesTemp = this.inventario.buscarPorId(id).imgs.slice();
    }
    this.escaneadoId = null;
    this.modal = 'form';
    this.render();
  }

  cerrarModal() {
    this.modal = null;
    this.editId = null;
    this.escaneadoId = null;
    this.imagenesTemp = [];
    this.render();
  }

  guardarFormulario() {
    let valor = function (id) {
      let campo = document.getElementById(id);
      return campo ? campo.value.trim() : '';
    };
    // accesorios: los chips marcados + los que se escriben a mano
    let accesorios = [];
    let chips = document.querySelectorAll('.acc-chip.acc-on');
    for (let i = 0; i < chips.length; i++) {
      accesorios.push(chips[i].getAttribute('data-acc'));
    }
    let extra = valor('f-acc-extra');
    if (extra) {
      let partes = extra.split(',');
      for (let i = 0; i < partes.length; i++) {
        if (partes[i].trim()) accesorios.push(partes[i].trim());
      }
    }
    let anterior = this.editId ? this.inventario.buscarPorId(this.editId) : null;

    let datos = {
      id: this.editId || Date.now(),
      nombre: valor('f-nombre'),
      marca: valor('f-marca'),
      precio: valor('f-precio'),
      cpu: valor('f-cpu'),
      ram: valor('f-ram'),
      disco: valor('f-disco'),
      so: valor('f-so'),
      pulgadas: valor('f-pulgadas'),
      notas: valor('f-notas'),
      accesorios: accesorios.join(', '),
      acc_extra: extra,
      estado: valor('f-estado'),
      categoria: valor('f-categoria'),
      imgs: this.imagenesTemp.length > 0 ? this.imagenesTemp.slice() : (anterior ? anterior.imgs : [])
    };
    try {
      let producto = FabricaProductos.crear(datos); // crea la clase segun la categoria
      this.inventario.guardarProducto(producto);
      this.cerrarModal();
    } catch (error) {
      alert(error.message);
    }
  }

  chipsAccesorios(p) {
    let lista = ['Parlante', 'Diadema', 'Mouse', 'Teclado', 'Cargador', 'Maletín', 'Monitor', 'Webcam',
      'Mouse Pad', 'USB Hub', 'Caja original', 'Batería extra'];
    let guardados = (p.accesorios || '').split(',').map(function (s) { return s.trim(); });
    let chips = '';
    for (let i = 0; i < lista.length; i++) {
      let clase = 'acc-chip' + (guardados.includes(lista[i]) ? ' acc-on' : '');
      chips += '<label class="' + clase + '" data-acc="' + lista[i] + '" onclick="this.classList.toggle(\'acc-on\')">' + lista[i] + '</label>';
    }
    return '<div style="margin-bottom:16px">' +
      '<label style="font-size:0.78rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px;display:block;margin-bottom:10px">Accesorios incluidos</label>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">' + chips + '</div>' +
      '<input id="f-acc-extra" class="form-control" value="' + (p.acc_extra || '') + '" placeholder="Otros accesorios: HDMI, base refrigerante... (separados por coma)">' +
      '</div>';
  }

  // ---------- etiquetas, remision y excel ----------
  imprimirEtiquetas() {
    if (this.seleccionados.size === 0) return alert('Selecciona productos primero.');
    new Etiqueta(this.productosSeleccionados()).abrir();
  }

  abrirRemision() {
    if (this.seleccionados.size === 0) return alert('Selecciona al menos un producto.');
    this.modal = 'factura';
    this.render();
  }

  async imprimirRemision() {
    let cliente = document.getElementById('f-cliente').value;
    try {
      let remision = await this.inventario.generarRemision(Array.from(this.seleccionados), cliente);
      new DocumentoRemision(remision).abrir();
      this.aviso('Remisión ' + remision.getNumero() + ' generada', 'ok');
      this.seleccionados.clear();
      this.modal = null;
      this.render();
    } catch (error) {
      alert(error.message);
    }
  }

  descargarExcel() {
    try {
      this.excel.exportar(this.inventario.productos);
    } catch (error) {
      alert(error.message);
    }
  }

  // =================== PINTAR LA PAGINA ===================
  render() {
    document.getElementById('nav-wrap').style.display = this.sesion.esAdmin ? 'flex' : 'none';
    document.getElementById('admin-badge').style.display = this.sesion.esAdmin ? 'inline-flex' : 'none';
    document.getElementById('admin-btn').textContent = this.sesion.esAdmin ? 'Cerrar sesión' : 'Admin';
    let botones = document.querySelectorAll('.tab-btn');
    for (let i = 0; i < botones.length; i++) {
      botones[i].classList.toggle('active', botones[i].getAttribute('data-tab') === this.pestana);
    }

    let h = '';
    if (this.pestana === 'inventory' && this.sesion.esAdmin) {
      h = this.htmlInventario();
    } else {
      h = this.htmlCatalogo();
    }
    if (this.modal === 'form') h += this.htmlFormulario();
    if (this.modal === 'quicksell') h += this.htmlVentaRapida();
    if (this.modal === 'factura') h += this.htmlRemision();
    if (this.verId) h += this.htmlDetalle();

    document.getElementById('main').innerHTML = h;
    if (this.modal === 'form') this.pintarImagenes();
  }

  htmlInventario() {
    let lista = this.inventario.filtrarInventario(this.textoBusqueda, this.idBusqueda);
    let n = this.seleccionados.size;
    let filas = '';
    for (let i = 0; i < lista.length; i++) {
      let p = lista[i];
      let id = p.getId();
      let color = p.getEstado() === 'Vendido' ? '#e74c3c' : (p.getEstado() === 'Reservado' ? '#f5a623' : '#22c55e');
      let foto = p.imgs.length > 0
        ? '<img src="' + p.imgs[0] + '" style="width:48px;height:38px;object-fit:contain;border-radius:6px;border:1px solid var(--border);background:#f5f8fc">'
        : '<div style="width:48px;height:38px;background:#f0f4f8;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:0.62rem;color:#8a94a3">Sin foto</div>';
      let detalle = p.marca + (p.cpu ? ' · ' + p.cpu : '');
      filas += '<tr class="' + (this.seleccionados.has(id) ? 'row-selected' : '') + '">' +
        '<td><input type="checkbox" onchange="app.marcar(' + id + ')" ' + (this.seleccionados.has(id) ? 'checked' : '') + '></td>' +
        '<td><small style="color:var(--muted)">#' + id + '</small></td><td>' + foto + '</td>' +
        '<td><strong>' + p.getNombre() + '</strong><br><small style="color:var(--muted)">' + detalle + '</small></td>' +
        '<td><span class="cat-tag">' + p.categoria + '</span></td>' +
        '<td><span style="color:' + color + ';font-weight:600;font-size:0.82rem">● ' + p.getEstado() + '</span></td>' +
        '<td><button onclick="app.abrirFormulario(' + id + ')" class="lnk">Editar</button>' +
        '<button onclick="app.verId=' + id + ';app.render()" class="lnk">Ver</button>' +
        '<button onclick="app.eliminar(' + id + ')" class="lnk lnk-del">Eliminar</button></td></tr>';
    }
    return '<div class="inv-toolbar">' +
      '<button class="btn-primary" onclick="app.abrirFormulario(null)">+ Nuevo Equipo</button>' +
      '<button class="btn-success" onclick="app.imprimirEtiquetas()">Etiquetas (' + n + ')</button>' +
      '<button class="btn-success" onclick="app.abrirRemision()">Remisión (' + n + ')</button>' +
      '<button class="btn-success" onclick="app.descargarExcel()">Excel</button>' +
      '<div class="scanner-wrap"><input id="scanner-global-input" class="scanner-input" placeholder="Escanear código..." ' +
      'onkeydown="if(event.key===\'Enter\'){app.productoEscaneado(this.value.trim());this.value=\'\'}" title="Haz clic aquí y escanea el código de barras"></div>' +
      '<input type="text" placeholder="Buscar por nombre..." class="search-input" oninput="app.textoBusqueda=this.value;app.render()" value="' + this.textoBusqueda + '">' +
      '<input type="number" placeholder="# ID" class="search-input" style="width:110px" oninput="app.idBusqueda=this.value;app.render()" value="' + this.idBusqueda + '">' +
      '</div><div class="table-card"><table><thead><tr>' +
      '<th><input type="checkbox" onchange="app.marcarTodos(this.checked)"></th>' +
      '<th>ID</th><th>Imagen</th><th>Producto</th><th>Categoría</th><th>Estado</th><th>Acciones</th>' +
      '</tr></thead><tbody>' + filas + '</tbody></table></div>';
  }

  htmlCatalogo() {
    let categorias = this.inventario.categorias();
    let lista = this.inventario.filtrarCatalogo(this.categoriaFiltro, this.textoBusqueda);
    let botones = '';
    for (let i = 0; i < categorias.length; i++) {
      let c = categorias[i];
      botones += '<button class="cat-filter-btn ' + (this.categoriaFiltro === c ? 'active' : '') + '" onclick="app.categoriaFiltro=\'' + c + '\';app.render()">' + c + '</button>';
    }
    let tarjetas = '';
    for (let i = 0; i < lista.length; i++) {
      let p = lista[i];
      let chips = '';
      let listaChips = p.chips(); // cada tipo de producto muestra sus propios datos
      for (let j = 0; j < listaChips.length; j++) {
        chips += '<span class="spec-chip">' + listaChips[j] + '</span>';
      }
      tarjetas += '<div class="product-card" onclick="app.verId=' + p.getId() + ';app.render()">' +
        '<span class="card-badge ' + (p.estaVendido() ? 'sold' : '') + '">' + (p.estaVendido() ? 'Vendido' : p.categoria) + '</span>' +
        this.carrusel(p) +
        '<div class="card-body"><div class="card-cat">' + p.marca + '</div>' +
        '<div class="card-name">' + p.getNombre() + '</div><div class="card-specs">' + chips + '</div>' +
        '<div class="card-footer"><span class="card-price">' + formatoPesos(p.getPrecio()) + '</span>' +
        '<button class="btn-ver">Ver más →</button></div></div></div>';
    }
    if (lista.length === 0) {
      tarjetas = '<div class="empty-state"><p>No hay productos que coincidan.</p></div>';
    }
    return '<div class="catalog-hero"><div class="hero-text"><h2>Equipos disponibles</h2>' +
      '<p>Computadores, portátiles, monitores y accesorios revisados. Ritchi S.A.S., Bogotá.</p></div>' +
      '<div class="hero-stats"><div class="stat-box"><span class="num">' + this.inventario.disponibles().length + '</span><span class="lbl">Disponibles</span></div>' +
      '<div class="stat-box"><span class="num">' + (categorias.length - 1) + '</span><span class="lbl">Categorías</span></div></div></div>' +
      '<div class="cat-filters">' + botones +
      '<input type="text" placeholder="Buscar equipo..." class="cat-search" oninput="app.textoBusqueda=this.value;app.render()" value="' + this.textoBusqueda + '"></div>' +
      '<div class="product-grid">' + tarjetas + '</div>';
  }

  htmlFormulario() {
    let p = this.editId ? this.inventario.buscarPorId(this.editId).toJSON() : {};
    let opcionesCategoria = '';
    for (let i = 0; i < FabricaProductos.categorias.length; i++) {
      let c = FabricaProductos.categorias[i];
      opcionesCategoria += '<option ' + ((p.categoria || 'PC Solo') === c ? 'selected' : '') + '>' + c + '</option>';
    }
    let opcionesEstado = '';
    let estados = ['Disponible', 'Vendido', 'Reservado'];
    for (let i = 0; i < estados.length; i++) {
      opcionesEstado += '<option ' + ((p.estado || 'Disponible') === estados[i] ? 'selected' : '') + '>' + estados[i] + '</option>';
    }
    let campo = function (id, etiqueta, valor, ejemplo, tipo) {
      return '<div class="form-group"><label>' + etiqueta + '</label><input id="' + id + '" class="form-control" ' +
        (tipo ? 'type="' + tipo + '" ' : '') + 'value="' + (valor || '') + '" placeholder="' + ejemplo + '"></div>';
    };
    return '<div class="form-overlay" onclick="if(event.target===this){app.cerrarModal()}"><div class="form-modal">' +
      '<div class="form-title">' + (this.editId ? 'Editar Equipo #' + this.editId : '+ Nuevo Equipo') + '</div>' +
      '<div class="form-grid">' +
      '<div class="form-group form-control-full"><label>Nombre del Producto</label><input id="f-nombre" class="form-control" value="' + (p.nombre || '') + '" placeholder="Ej: Dell OptiPlex 7050"></div>' +
      campo('f-marca', 'Marca', p.marca, 'Dell, HP, Lenovo...') +
      '<div class="form-group"><label>Categoría</label><select id="f-categoria" class="form-control">' + opcionesCategoria + '</select></div>' +
      campo('f-precio', 'Precio (COP)', p.precio, '1500000', 'number') +
      '<div class="form-group"><label>Estado</label><select id="f-estado" class="form-control">' + opcionesEstado + '</select></div>' +
      campo('f-cpu', 'CPU / Procesador', p.cpu, 'i5-6500, Ryzen 5...') +
      campo('f-ram', 'RAM', p.ram, '8GB, 16GB...') +
      campo('f-disco', 'Disco / Almacenamiento', p.disco, '256GB SSD...') +
      campo('f-so', 'Sistema Operativo', p.so, 'Windows 10 Pro...') +
      campo('f-pulgadas', 'Pulgadas (Monitor)', p.pulgadas, 'Ej: 24, 27...') +
      '<div class="form-group form-control-full"><label>Observaciones / Notas</label><textarea id="f-notas" class="form-control" style="height:70px;resize:vertical">' + (p.notas || '') + '</textarea></div>' +
      '</div>' + this.chipsAccesorios(p) +
      '<label style="font-size:0.78rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px">Imágenes del Producto</label>' +
      '<div id="img-preview-grid" class="img-preview-grid" style="margin-top:10px"></div>' +
      '<label class="img-upload-area"><input type="file" multiple accept="image/*" onchange="app.agregarImagenes(this.files)">' +
      '<p style="font-size:0.85rem;color:var(--muted)">Clic para agregar imágenes (puedes seleccionar varias)</p>' +
      '<p style="font-size:0.75rem;color:#b0bac9;margin-top:4px">JPG, PNG, WEBP</p></label>' +
      '<div class="form-actions"><button class="btn-cancel" onclick="app.cerrarModal()">Cancelar</button>' +
      '<button class="btn-primary" onclick="app.guardarFormulario()">Guardar Equipo</button></div></div></div>';
  }

  botonesEstado(id, estilo) {
    return '<button class="qsm-estado-btn sell" style="' + estilo + '" onclick="app.cambiarEstado(' + id + ',\'Vendido\')">Marcar Vendido</button>' +
      '<button class="qsm-estado-btn reserve" style="' + estilo + '" onclick="app.cambiarEstado(' + id + ',\'Reservado\')">Reservar</button>' +
      '<button class="qsm-estado-btn avail" style="' + estilo + '" onclick="app.cambiarEstado(' + id + ',\'Disponible\')">↩ Disponible</button>';
  }

  htmlVentaRapida() {
    let p = this.inventario.buscarPorId(this.escaneadoId);
    if (!p) return '';
    let foto = p.imgs.length > 0 ? '<img class="qsm-img" src="' + p.imgs[0] + '">'
      : '<div class="qsm-img" style="display:flex;align-items:center;justify-content:center;font-size:0.7rem;color:#8a94a3">Sin foto</div>';
    return '<div class="modal-overlay" onclick="if(event.target===this){app.cerrarModal()}"><div class="quick-sell-modal">' +
      '<div class="qsm-header"><h3>Producto escaneado</h3><p>Selecciona el nuevo estado del equipo</p></div>' +
      '<div class="qsm-body"><div class="qsm-product-row">' + foto +
      '<div><div class="qsm-name">' + p.getNombre() + '</div><div class="qsm-sub">' + p.marca + ' · #' + p.getId() + '</div>' +
      '<div style="margin-top:4px;font-size:0.78rem;font-weight:600">Estado actual: ' + p.getEstado() + '</div></div>' +
      '<div class="qsm-price">' + formatoPesos(p.getPrecio()) + '</div></div>' +
      '<div class="qsm-status-row">' + this.botonesEstado(p.getId(), '') + '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
      '<button onclick="app.abrirFormulario(' + p.getId() + ')" style="border:none;background:none;cursor:pointer;color:var(--accent);font-weight:600;font-size:0.88rem;padding:0">Editar detalles</button>' +
      '<button class="btn-cancel" onclick="app.cerrarModal()">Cerrar</button></div></div></div></div>';
  }

  htmlRemision() {
    let lista = this.productosSeleccionados();
    let items = '';
    let total = 0;
    for (let i = 0; i < lista.length; i++) {
      let p = lista[i];
      total = total + p.getPrecio();
      items += '<div class="factura-item"><div><strong>' + p.getNombre() + '</strong>' +
        '<div style="font-size:0.75rem;color:var(--muted)">' + p.categoria + ' · #' + p.getId() + ' · ' + p.getEstado() + '</div></div>' +
        '<strong style="color:var(--primary)">' + formatoPesos(p.getPrecio()) + '</strong></div>';
    }
    return '<div class="modal-overlay" onclick="if(event.target===this){app.cerrarModal()}"><div class="factura-modal">' +
      '<h2>Generar Remisión</h2><div class="form-group" style="margin-bottom:18px">' +
      '<label style="font-size:0.78rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px">Nombre del Cliente</label>' +
      '<input id="f-cliente" class="form-control" placeholder="Ej: Juan Pérez" style="margin-top:6px"></div>' +
      '<div class="factura-items">' + items + '</div>' +
      '<div class="factura-total"><span>TOTAL (' + lista.length + ' equipo' + (lista.length > 1 ? 's' : '') + ')</span><span>' + formatoPesos(total) + '</span></div>' +
      '<div class="form-actions" style="margin-top:1.5rem"><button class="btn-cancel" onclick="app.cerrarModal()">Cancelar</button>' +
      '<button class="btn-primary" onclick="app.imprimirRemision()">Imprimir Remisión</button></div></div></div>';
  }

  htmlDetalle() {
    let p = this.inventario.buscarPorId(this.verId);
    if (!p) return '';
    let specs = '';
    let ficha = p.fichaTecnica(); // polimorfismo: cada tipo trae su ficha
    for (let i = 0; i < ficha.length; i++) {
      specs += '<div class="spec-item"><div class="spec-label">' + ficha[i][0] + '</div><div class="spec-val">' + ficha[i][1] + '</div></div>';
    }
    let accesorios = '';
    if (p.accesorios) {
      let partes = p.accesorios.split(',');
      let pastillas = '';
      for (let i = 0; i < partes.length; i++) {
        pastillas += '<span style="padding:4px 12px;background:#eef4ff;color:#185FA5;border-radius:20px;font-size:0.8rem;font-weight:500;border:1px solid #c5d8f8">' + partes[i].trim() + '</span>';
      }
      accesorios = '<div style="margin-bottom:1rem"><div style="font-size:0.72rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Accesorios incluidos</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px">' + pastillas + '</div></div>';
    }
    let admin = '';
    if (this.sesion.esAdmin) {
      admin = '<div style="margin-top:16px;display:flex;flex-direction:column;gap:8px"><div style="display:flex;gap:8px">' +
        this.botonesEstado(p.getId(), 'flex:1') + '</div>' +
        '<button onclick="app.eliminar(' + p.getId() + ')" style="width:100%;padding:9px;border:1.5px solid #e74c3c;background:#fff5f5;color:#e74c3c;border-radius:10px;cursor:pointer;font-weight:600;font-size:0.85rem;font-family:inherit">Eliminar producto</button></div>';
    }
    return '<div class="modal-overlay" onclick="if(event.target===this){app.verId=null;app.render()}"><div class="modal-product">' +
      '<div class="modal-gallery">' + this.carrusel(p, '-modal') +
      '<button class="modal-close" onclick="app.verId=null;app.render()">✕</button></div>' +
      '<div class="modal-info"><div class="modal-id">#' + p.getId() + ' · ' + p.categoria + '</div>' +
      '<div class="modal-name">' + p.getNombre() + '</div><div class="modal-brand">' + p.marca + '</div>' +
      '<div class="modal-price">' + formatoPesos(p.getPrecio()) + '</div>' +
      '<div class="specs-grid">' + specs + '</div>' +
      (p.notas ? '<div class="notes-box">' + p.notas + '</div>' : '') + accesorios +
      '<span class="status-pill ' + (p.estaVendido() ? 'sold' : 'available') + '">● ' + p.getEstado() + '</span>' +
      admin + '</div></div></div>';
  }
}

// =================== ARRANQUE ===================
// si hay configuracion de Firebase uso Firebase, si no, localStorage
let baseDatos;
if (FIREBASE_CONFIG.databaseURL && window.firebase) {
  baseDatos = new BaseDatosFirebase(FIREBASE_CONFIG);
} else {
  baseDatos = new BaseDatosLocal('ritchi_demo_v1');
}

let app = new App(new Inventario(baseDatos), new Sesion('admin', 'admin123'), new ExportadorExcel(window.XLSX), new ProcesadorImagenes());

// el lector de codigo de barras funciona en toda la pagina (menos cuando escribo en un campo)
let escaner = new Escaner(function (codigo) {
  app.productoEscaneado(codigo);
});
document.addEventListener('keydown', function (evento) {
  let activo = document.activeElement;
  if (activo && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activo.tagName)) return;
  escaner.procesarTecla(evento.key);
});

app.iniciar();
