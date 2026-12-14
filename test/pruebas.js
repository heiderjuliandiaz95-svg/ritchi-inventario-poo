
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const XLSX = require('xlsx');

const archivos = ['modelo/Producto.js', 'modelo/Remision.js', 'datos/demo.js', 'datos/BaseDatos.js',
  'servicios/Inventario.js', 'servicios/Sesion.js', 'servicios/Escaner.js', 'servicios/ExportadorExcel.js',
  'impresion/logo.js', 'impresion/Impresion.js'];
for (let i = 0; i < archivos.length; i++) {
  let codigo = fs.readFileSync(path.join(__dirname, '..', 'js', archivos[i]), 'utf8');
  vm.runInThisContext(codigo, { filename: archivos[i] });
}
const { FabricaProductos, BaseDatos, Inventario, Sesion, Escaner, ExportadorExcel, Etiqueta, DocumentoRemision } =
  vm.runInThisContext('({ FabricaProductos, BaseDatos, Inventario, Sesion, Escaner, ExportadorExcel, Etiqueta, DocumentoRemision })');

// Base de datos falsa para las pruebas: guarda en memoria en vez de Firebase
class BaseDatosPrueba extends BaseDatos {
  constructor() {
    super();
    this.datos = null;
    this.contador = 0;
    this.remisiones = [];
  }
  escuchar(alRecibir) {
    alRecibir(this.datos);
  }
  guardar(objeto) {
    this.datos = JSON.parse(JSON.stringify(objeto)); // copia, como si viajara a Firebase
  }
  async siguienteNumeroRemision() {
    this.contador = this.contador + 1;
    return this.contador;
  }
  async guardarRemision(datos) {
    this.remisiones.push(datos);
  }
}

// ---------- mi mini sistema de pruebas ----------
let aprobadas = 0;
let fallidas = 0;

async function probar(nombre, funcion) {
  try {
    await funcion();
    console.log('  ✔ ' + nombre);
    aprobadas++;
  } catch (error) {
    console.log('  ✘ ' + nombre + '\n      -> ' + error.message);
    fallidas++;
  }
}
function verificar(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje);
}
async function debeFallar(funcion, textoEsperado) {
  try {
    await funcion();
  } catch (error) {
    if (textoEsperado && !error.message.includes(textoEsperado)) {
      throw new Error('Falló pero con otro mensaje: ' + error.message);
    }
    return;
  }
  throw new Error('Se esperaba un error y no salió');
}

// inventario nuevo con los datos de prueba (DEMO) para cada prueba
function crearInventario() {
  let bd = new BaseDatosPrueba();
  let inv = new Inventario(bd);
  inv.cargar(function () {}, function () {});
  return inv;
}
const PORTATIL = 1780664099865;  // Portátil HP 245 G8 #865 (PC Solo)
const DELL = 1780664125501;      // Dell OptiPlex 7050 SFF (PC Solo)
const COMBO = 1780664151019;     // Combo PC + Monitor Dell 19" #204
const MONITOR = 1780664140224;   // Monitor Samsung 24" (Monitor Solo)
const VENDIDO = 1780664018460;   // Combo LG 22" (ya esta Vendido en los datos de prueba)
const KIT = 1780664160737;       // Kit teclado + mouse (Mouse y Teclado)

(async function () {

  // ================= HU1 =================
  console.log('\nHU1 – Consultar el catálogo público de equipos');

  await probar('HU1-CA1: sin iniciar sesión se ven los equipos (si la base está vacía carga los 6 de prueba)', async function () {
    let inv = crearInventario();
    verificar(inv.productos.length === 6, 'deberian ser 6 y hay ' + inv.productos.length);
  });

  await probar('HU1-CA2: la tarjeta trae categoría, nombre, procesador, RAM, disco y precio', async function () {
    let p = crearInventario().buscarPorId(DELL);
    verificar(p.categoria === 'PC Solo', 'categoria mal');
    verificar(p.getNombre() === 'Dell OptiPlex 7050 SFF', 'nombre mal');
    verificar(p.chips().join(',') === 'Core i5-6500,16GB DDR4,480GB SSD', 'chips mal: ' + p.chips());
    verificar(p.getPrecio() === 750000, 'precio mal');
  });

  await probar('HU1-CA3: se puede filtrar por categoría y buscar por nombre', async function () {
    let inv = crearInventario();
    let monitores = inv.filtrarCatalogo('Monitor Solo', '');
    verificar(monitores.length === 1 && monitores[0].getId() === MONITOR, 'filtro mal');
    let dell = inv.filtrarCatalogo('Todos', 'dell');
    verificar(dell.length === 2, 'deberian ser 2 Dell y salen ' + dell.length);
  });

  await probar('HU1-CA4: los vendidos salen marcados y no cuentan como disponibles', async function () {
    let inv = crearInventario();
    verificar(inv.buscarPorId(VENDIDO).estaVendido(), 'deberia estar vendido');
    verificar(inv.disponibles().length === 5, 'disponibles deberian ser 5');
  });

  // ================= HU2 =================
  console.log('\nHU2 – Gestionar el inventario como administrador y exportar a Excel');

  await probar('HU2-CA1: con la clave correcta entra y con una errónea no', async function () {
    let s = new Sesion('admin', 'admin123');
    await debeFallar(function () { s.ingresar('admin', 'otra'); }, 'Credenciales incorrectas');
    verificar(s.esAdmin === false, 'entro con clave mala');
    s.ingresar('admin', 'admin123');
    verificar(s.esAdmin === true, 'no entro con la clave buena');
  });

  await probar('HU2-CA2: un equipo nuevo se guarda y uno sin nombre o precio no', async function () {
    let inv = crearInventario();
    let nuevo = FabricaProductos.crear({ id: 123, nombre: 'Lenovo ThinkPad T480', marca: 'Lenovo', precio: '900000', cpu: 'Core i5-8350U', categoria: 'PC Solo' });
    inv.guardarProducto(nuevo);
    verificar(inv.bd.datos['123'].cpu === 'Core i5-8350U', 'no quedo en la base de datos');
    await debeFallar(function () { inv.guardarProducto(FabricaProductos.crear({ nombre: '', precio: '1000', categoria: 'PC Solo' })); }, 'nombre');
    verificar(inv.productos.length === 7, 'deberian quedar 7');
  });

  await probar('HU2-CA3: se puede editar y eliminar un equipo', async function () {
    let inv = crearInventario();
    let datos = inv.buscarPorId(MONITOR).toJSON();
    datos.precio = '290000';
    inv.guardarProducto(FabricaProductos.crear(datos));
    verificar(inv.buscarPorId(MONITOR).getPrecio() === 290000, 'no cambio el precio');
    inv.eliminar(KIT);
    verificar(inv.buscarPorId(KIT) === null, 'no se elimino');
    verificar(inv.productos.length === 5, 'deberian quedar 5');
  });

  await probar('HU2-CA4: el Excel trae todos los equipos, los encabezados y las tildes bien', async function () {
    let inv = crearInventario();
    let exportador = new ExportadorExcel(XLSX);
    let archivo = XLSX.write(exportador.libro(inv.productos), { type: 'buffer', bookType: 'xlsx' });
    let filas = XLSX.utils.sheet_to_json(XLSX.read(archivo).Sheets['Inventario Ritchi']);
    verificar(filas.length === 6, 'deberian ser 6 filas');
    verificar(Object.keys(filas[0]).join(',') === ExportadorExcel.ENCABEZADOS.join(','), 'encabezados mal');
    verificar(filas[0]['Nombre'] === 'Portátil HP 245 G8 #865', 'tilde mal: ' + filas[0]['Nombre']);
  });

  await probar('HU2-CA5: el lector de código de barras lee el código cuando llega el Enter', async function () {
    let leido = null;
    let escaner = new Escaner(function (codigo) { leido = codigo; });
    let teclas = String(DELL).split('');
    for (let i = 0; i < teclas.length; i++) escaner.procesarTecla(teclas[i]);
    escaner.procesarTecla('Enter');
    verificar(leido === String(DELL), 'leyo: ' + leido);
  });

  // ================= HU3 =================
  console.log('\nHU3 – Imprimir etiqueta técnica física de un equipo');

  await probar('HU3-CA1: la etiqueta trae nombre, marca, ficha técnica, precio y código de barras', async function () {
    let html = new Etiqueta([crearInventario().buscarPorId(PORTATIL)]).html();
    let debeTener = ['Portátil HP 245 G8 #865', 'HP', 'AMD Ryzen 5 3500U', '256GB SSD', '$600.000', 'data-id="' + PORTATIL + '"'];
    for (let i = 0; i < debeTener.length; i++) {
      verificar(html.includes(debeTener[i]), 'falta: ' + debeTener[i]);
    }
  });

  await probar('HU3-CA2: al imprimir se oculta el botón y sale una etiqueta por página', async function () {
    let inv = crearInventario();
    let html = new Etiqueta([inv.buscarPorId(PORTATIL), inv.buscarPorId(MONITOR)]).html();
    verificar(html.includes('@media print{.btn-imp{display:none!important}'), 'no oculta el boton');
    verificar(html.includes('page-break-after:always'), 'no hay salto de pagina');
  });

  // ================= HU4 =================
  console.log('\nHU4 – Generar remisión de pago por venta de equipo');

  await probar('HU4-CA1: la remisión tiene cliente, productos, fecha y total', async function () {
    let inv = crearInventario();
    let r = await inv.generarRemision([PORTATIL, MONITOR], 'Ana Pérez');
    verificar(r.getCliente() === 'Ana Pérez', 'cliente mal');
    verificar(r.getProductos().length === 2, 'productos mal');
    verificar(r.getFecha() instanceof Date, 'sin fecha');
    verificar(r.getTotal() === 920000, 'total mal: ' + r.getTotal());
  });

  await probar('HU4-CA2: los números son consecutivos: RIT-0001, RIT-0002', async function () {
    let inv = crearInventario();
    let r1 = await inv.generarRemision([PORTATIL], 'Ana Pérez');
    let r2 = await inv.generarRemision([DELL], 'Luis Gómez');
    verificar(r1.getNumero() === 'RIT-0001', 'primera: ' + r1.getNumero());
    verificar(r2.getNumero() === 'RIT-0002', 'segunda: ' + r2.getNumero());
  });

  await probar('HU4-CA3: los equipos quedan Vendidos y no se pueden volver a vender', async function () {
    let inv = crearInventario();
    await inv.generarRemision([COMBO], 'Ana Pérez');
    verificar(inv.buscarPorId(COMBO).estaVendido(), 'no quedo vendido');
    await debeFallar(function () { return inv.generarRemision([COMBO], 'Luis'); }, 'ya fue vendido');
  });

  await probar('HU4-CA4: sin cliente o sin productos no se genera', async function () {
    let inv = crearInventario();
    await debeFallar(function () { return inv.generarRemision([PORTATIL], '   '); }, 'cliente');
    await debeFallar(function () { return inv.generarRemision([], 'Ana'); }, 'al menos un producto');
  });

  await probar('HU4-CA5: el documento impreso trae logo, número, cliente, productos y total', async function () {
    let inv = crearInventario();
    let r = await inv.generarRemision([PORTATIL, MONITOR], 'Ana Pérez');
    let html = new DocumentoRemision(r).html();
    let debeTener = ['data:image/webp;base64', 'RIT-0001', 'Ana Pérez', 'Portátil HP 245 G8 #865', '$920.000'];
    for (let i = 0; i < debeTener.length; i++) {
      verificar(html.includes(debeTener[i]), 'falta: ' + debeTener[i]);
    }
  });

  console.log('\nPruebas: ' + (aprobadas + fallidas) + ' | Aprobadas: ' + aprobadas + ' | Fallidas: ' + fallidas);
  if (fallidas > 0) process.exit(1);
})();
