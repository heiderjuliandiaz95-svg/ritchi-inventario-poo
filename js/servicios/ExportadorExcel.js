

class ExportadorExcel {
  static ENCABEZADOS = ['ID', 'Nombre', 'Marca', 'Categoría', 'Estado', 'Precio (COP)', 'Procesador',
    'RAM', 'Disco', 'Pulgadas', 'Sistema Op.', 'Observaciones', 'Imágenes #'];

  constructor(XLSX) {
    this.XLSX = XLSX;
  }

  // una fila por producto
  filas(productos) {
    let filas = [];
    for (let i = 0; i < productos.length; i++) {
      let p = productos[i].toJSON();
      filas.push({
        'ID': p.id,
        'Nombre': p.nombre,
        'Marca': p.marca,
        'Categoría': p.categoria,
        'Estado': p.estado,
        'Precio (COP)': Number(p.precio),
        'Procesador': p.cpu,
        'RAM': p.ram,
        'Disco': p.disco,
        'Pulgadas': p.pulgadas,
        'Sistema Op.': p.so,
        'Observaciones': p.notas,
        'Imágenes #': p.imgs.length
      });
    }
    return filas;
  }

  libro(productos) {
    let hoja = this.XLSX.utils.json_to_sheet(this.filas(productos), { header: ExportadorExcel.ENCABEZADOS });
    // ancho de las columnas
    hoja['!cols'] = [{ wch: 18 }, { wch: 30 }, { wch: 14 }, { wch: 18 }, { wch: 12 }, { wch: 14 },
      { wch: 16 }, { wch: 10 }, { wch: 14 }, { wch: 10 }, { wch: 16 }, { wch: 30 }, { wch: 10 }];
    let libro = this.XLSX.utils.book_new();
    this.XLSX.utils.book_append_sheet(libro, hoja, 'Inventario Ritchi');
    return libro;
  }

  exportar(productos) {
    if (productos.length === 0) {
      throw new Error('No hay productos en el inventario.');
    }
    let fecha = new Date().toLocaleDateString('es-CO').replace(/\//g, '-');
    this.XLSX.writeFile(this.libro(productos), 'Inventario_Ritchi_' + fecha + '.xlsx');
  }
}
