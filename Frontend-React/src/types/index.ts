export interface EmpresaDto {
  id: number;
  codigo: string;
  nombre: string;
  rif?: string;
  direccion?: string;
  telefono?: string;
  colorPrimario: string;
  logoUrl?: string;
  activo: boolean;
}

export interface UsuarioSesionDto {
  id: number;
  empresaId: number;
  empresaNombre: string;
  empresaCodigo: string;
  colorPrimario: string;
  rolId: number;
  rolCodigo: string;
  rolNombre: string;
  nombre: string;
  email: string;
  esSuperAdmin: boolean;
  permisos: string[];
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioSesionDto;
  empresasDisponibles: EmpresaDto[];
}

export interface EstadoLecheDto {
  id: number;
  codigo: string;
  nombre: string;
  color: string;
}

export interface RutaDto {
  id: number;
  empresaId: number;
  codigo: string;
  nombre: string;
  choferHabitual?: string;
  zona?: string;
  activo: boolean;
}

export interface ProductoDto {
  id: number;
  empresaId: number;
  codigo: string;
  nombre: string;
  categoria: string;
  unidadMedida: string;
  litrosPorUnidadEsperado: number;
  precioVentaUSD: number;
  stockMinimo: number;
  activo: boolean;
  stockActual: number;
}

export interface InsumoDto {
  id: number;
  empresaId: number;
  codigo: string;
  nombre: string;
  unidadMedida: string;
  stockActual: number;
  stockMinimo: number;
  costoUnitarioUSD: number;
  activo: boolean;
}

export interface RecetaItemDto {
  id: number;
  productoId: number;
  insumoId: number;
  insumoCodigo: string;
  insumoNombre: string;
  unidadMedida: string;
  costoUnitarioUSD: number;
  cantidadPorUnidad: number;
}

export interface ParametroLecheDto {
  id: number;
  empresaId: number;
  nombre: string;
  esPrincipal: boolean;
  acidezMin?: number | null;
  acidezMax?: number | null;
  alcoholMin?: number | null;
  alcoholMax?: number | null;
  rezazurinaMin?: number | null;
  rezazurinaMax?: number | null;
  grasaMin?: number | null;
  grasaMax?: number | null;
  solidosMin?: number | null;
  solidosMax?: number | null;
  densidadMin?: number | null;
  densidadMax?: number | null;
  lactosaMin?: number | null;
  lactosaMax?: number | null;
  temperaturaMin?: number | null;
  temperaturaMax?: number | null;
  puntoCongelacionMin?: number | null;
  puntoCongelacionMax?: number | null;
  cloruroMin?: number | null;
  cloruroMax?: number | null;
  proteinaMin?: number | null;
  proteinaMax?: number | null;
  aguaAdicionadaMin?: number | null;
  aguaAdicionadaMax?: number | null;
  kiloMin?: number | null;
  kiloMax?: number | null;
}

export interface ClienteDto {
  id: number;
  empresaId: number;
  codigo: string;
  nombre: string;
  rifDocumento?: string;
  telefono?: string;
  direccion?: string;
  tipoCliente: string;
  activo: boolean;
}

export interface AnalisisLecheDto {
  id: number;
  empresaId: number;
  codigoRecepcion: string;
  fecha: string;
  rutaId: number;
  rutaNombre: string;
  chofer?: string;
  litros: number;
  litrosDisponibles: number;
  costoLitroUSD: number;
  acidez?: number | null;
  alcohol?: string | null;
  rezazurina?: string | null;
  grasa?: number | null;
  solidos?: number | null;
  densidad?: number | null;
  lactosa?: number | null;
  temperatura?: number | null;
  puntoCongelacion?: number | null;
  cloruro?: number | null;
  proteina?: number | null;
  aguaAdicionada?: number | null;
  solidosTotales?: number | null;
  estadoLecheId: number;
  estadoLecheCodigo: string;
  estadoLecheNombre: string;
  estadoLecheColor: string;
  observaciones?: string | null;
  activo: boolean;
}

export interface LoteProduccionDto {
  id: number;
  empresaId: number;
  codigoLote: string;
  fechaProduccion: string;
  fechaVencimiento?: string | null;
  analisisLecheId: number;
  codigoRecepcion: string;
  rutaNombre: string;
  productoId: number;
  productoNombre: string;
  unidadMedida: string;
  precioVentaUSD: number;
  estadoLecheId: number;
  estadoLecheNombre: string;
  litrosUsados: number;
  kgEstimados: number;
  kgReales: number;
  rendimientoReal: number;
  mermaKg: number;
  estado: string;
  costoLecheUSD: number;
  costoInsumosUSD: number;
  costoManoObraUSD: number;
  costoOtrosUSD: number;
  costoTotalUSD: number;
  costoPorKgUSD: number;
  observaciones?: string | null;
  fechaAprobacion?: string | null;
}

export interface InventarioProductoDto {
  id: number;
  loteId: number;
  codigoLote: string;
  fechaProduccion: string;
  fechaVencimiento?: string | null;
  productoId: number;
  productoCodigo: string;
  productoNombre: string;
  unidadMedida: string;
  precioVentaUSD: number;
  estadoLecheNombre: string;
  cantidadEstimada: number;
  cantidadReal: number;
  stockDisponible: number;
  costoPorKgUSD: number;
  aprobado: boolean;
  contabilizado: boolean;
  fechaCreacion: string;
  fechaAprobacion?: string | null;
}

export interface HistorialInsumoDto {
  id: number;
  insumoId: number;
  insumoNombre: string;
  unidadMedida: string;
  loteId?: number | null;
  codigoLote?: string | null;
  tipoMovimiento: string;
  cantidad: number;
  costoUnitarioUSD: number;
  costoTotalUSD: number;
  observaciones?: string | null;
  fecha: string;
}

export interface VentaDetalleDto {
  id: number;
  ventaId: number;
  productoId: number;
  productoNombre: string;
  loteId?: number | null;
  codigoLote?: string | null;
  cantidadKg: number;
  precioUnitarioUSD: number;
  subtotalUSD: number;
  costoUnitarioUSD: number;
}

export interface VentaDto {
  id: number;
  empresaId: number;
  numeroFactura: string;
  fecha: string;
  clienteId: number;
  clienteNombre: string;
  estado: string;
  totalKg: number;
  totalUSD: number;
  totalCostoUSD: number;
  margenBrutoUSD: number;
  observaciones?: string | null;
  detalles: VentaDetalleDto[];
}

export interface RentabilidadLoteDto {
  loteId: number;
  codigoLote: string;
  fechaProduccion: string;
  productoNombre: string;
  litrosUsados: number;
  kgReales: number;
  rendimientoReal: number;
  costoLecheUSD: number;
  costoInsumosUSD: number;
  costoManoObraUSD: number;
  costoOtrosUSD: number;
  costoTotalUSD: number;
  costoPorKgUSD: number;
  precioVentaUSD: number;
  ingresoPotencialUSD: number;
  margenEstimadoUSD: number;
  margenPorcentaje: number;
}

export interface DashboardResumenDto {
  litrosRecibidosMes: number;
  litrosDisponiblesPlanta: number;
  litrosOptimosMes: number;
  litrosNoOptimosMes: number;
  kgProducidosMes: number;
  rendimientoPromedioLtPorKg: number;
  stockTerminadoTotalKg: number;
  lotesPendientesAprobacion: number;
  insumosStockBajo: number;
  ventasMesUSD: number;
  costoProduccionMesUSD: number;
  margenBrutoMesUSD: number;
  produccionPorProducto: { producto: string; kgProducidos: number; litrosUsados: number; rendimiento: number }[];
  alertas: { tipo: string; titulo: string; detalle: string }[];
}

export interface UsuarioListDto {
  id: number;
  empresaId: number;
  empresaNombre: string;
  rolId: number;
  rolCodigo: string;
  rolNombre: string;
  nombre: string;
  email: string;
  esSuperAdmin: boolean;
  activo: boolean;
  ultimoAcceso?: string | null;
}

export interface RolDto {
  id: number;
  empresaId: number;
  codigo: string;
  nombre: string;
  descripcion?: string;
  activo: boolean;
  permisoIds: number[];
}

export interface PermisoDto {
  id: number;
  modulo: string;
  accion: string;
  codigo: string;
  descripcion?: string;
}
