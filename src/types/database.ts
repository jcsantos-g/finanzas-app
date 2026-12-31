/**
 * Tipos de la base de datos (provisionales, escritos a mano; reflejan supabase/migrations/).
 * Los nombres de tablas, columnas y valores están en español, igual que en la base de datos.
 * Cuando exista la base en Supabase, se pueden regenerar con:
 *   npx supabase gen types typescript --project-id <ID> > src/types/database.ts
 */

export type TipoMovimiento = 'ingreso' | 'gasto';
export type OrigenMovimiento = 'manual' | 'recurrente' | 'ia';
/** `quincenal` significa cada 14 días; los días fijos (15 y 30) van en `mensual` con `dias_mes`. */
export type Frecuencia = 'semanal' | 'quincenal' | 'mensual' | 'trimestral' | 'semestral' | 'anual';
export type TipoCuenta = 'diaria' | 'efectivo' | 'ahorro' | 'tarjeta';

// Las filas deben ser `type`: con `interface`, Supabase tipa las tablas como `never`.

/** Tabla `categorias`. */
export type Categoria = {
  id: string;
  usuario_id: string;
  nombre: string;
  tipo: TipoMovimiento;
  icono: string | null;
};

/** Tabla `cuentas`. El saldo actual no se guarda: lo calcula `saldos_cuentas()`. */
export type Cuenta = {
  id: string;
  usuario_id: string;
  nombre: string;
  tipo: TipoCuenta;
  saldo_inicial: number; // negativo en tarjetas: lo que se debe
  activa: boolean;
  // Solo tarjetas (0009).
  dia_corte: number | null;
  dia_pago: number | null;
  cuenta_pago_id: string | null; // de dónde sale el dinero para pagarla
  anota_compras: boolean; // false = solo se registra el total como un pago
  creado_en: string;
  actualizado_en: string;
};

/** Tabla `traspasos`: dinero entre cuentas propias. No es ingreso ni gasto. */
export type Traspaso = {
  id: string;
  usuario_id: string;
  cuenta_origen_id: string;
  cuenta_destino_id: string;
  monto: number;
  fecha: string; // YYYY-MM-DD
  descripcion: string | null;
  ahorro_id: string | null;
  creado_en: string;
};

/** Tabla `preferencias`: una fila por usuario. */
export type Preferencias = {
  usuario_id: string;
  moneda: string;
  recortar_primero: 'gustos' | 'ahorro';
};

/** Tabla `para_vivir`: dinero que se gasta poco a poco, por categoría. */
export type ParaVivir = {
  id: string;
  usuario_id: string;
  categoria_id: string;
  cuenta_id: string;
  monto_mensual: number;
  es_gusto: boolean;
  anota_todo: boolean;
  creado_en: string;
};

/** Tabla `cierres_vivir`: periodos ya cerrados de cada categoría. */
export type CierreVivir = { para_vivir_id: string; usuario_id: string; periodo: string; hasta: string };

/** Tabla `ahorros`. */
export type Ahorro = {
  id: string;
  usuario_id: string;
  nombre: string;
  monto_mensual: number;
  cuenta_origen_id: string;
  cuenta_destino_id: string;
  partes_iguales: boolean;
  desde: string; // YYYY-MM-DD
  creado_en: string;
};

/** Tabla `movimientos`: ingresos y gastos que realmente ocurrieron. */
export type Movimiento = {
  id: string;
  usuario_id: string;
  categoria_id: string;
  cuenta_id: string;
  tipo: TipoMovimiento;
  monto: number;
  fecha: string; // YYYY-MM-DD
  descripcion: string | null;
  establecimiento: string | null;
  origen: OrigenMovimiento;
  movimiento_recurrente_id: string | null;
  fecha_programada: string | null; // YYYY-MM-DD
  automatico: boolean;
  creado_en: string;
  actualizado_en: string;
};

/** Tabla `movimientos_recurrentes`: ingresos fijos (`ingreso`) y pagos (`gasto`). */
export type MovimientoRecurrente = {
  id: string;
  usuario_id: string;
  categoria_id: string;
  cuenta_id: string;
  tipo: TipoMovimiento;
  nombre: string | null; // null en los creados antes de 0007
  monto_esperado: number;
  monto_variable: boolean;
  cobro_automatico: boolean;
  dias_mes: number[] | null;
  deuda_total: number | null;
  apartar_antes: number | null; // null = automático
  agrupar: boolean; // ingresos: repartir junto con otros cercanos
  frecuencia: Frecuencia;
  fecha_inicio: string; // YYYY-MM-DD
  proxima_fecha: string; // YYYY-MM-DD
  descripcion: string | null;
  activo: boolean;
  creado_en: string;
  actualizado_en: string;
};

/** Tabla `presupuestos`. `categoria_id` es null para el presupuesto general del mes. */
export type Presupuesto = {
  id: string;
  usuario_id: string;
  categoria_id: string | null;
  monto_limite: number;
  mes: string; // YYYY-MM-01
  creado_en: string;
};

type Insertar<T, Opcionales extends keyof T> = Omit<T, Opcionales> & Partial<Pick<T, Opcionales>>;

export interface Database {
  public: {
    Tables: {
      categorias: {
        Row: Categoria;
        Insert: Insertar<Categoria, 'id' | 'usuario_id' | 'icono'>;
        Update: Partial<Categoria>;
        Relationships: [];
      };
      cuentas: {
        Row: Cuenta;
        Insert: Insertar<
          Cuenta,
          | 'id'
          | 'usuario_id'
          | 'saldo_inicial'
          | 'activa'
          | 'dia_corte'
          | 'dia_pago'
          | 'cuenta_pago_id'
          | 'anota_compras'
          | 'creado_en'
          | 'actualizado_en'
        >;
        Update: Partial<Cuenta>;
        Relationships: [];
      };
      traspasos: {
        Row: Traspaso;
        Insert: Insertar<Traspaso, 'id' | 'usuario_id' | 'descripcion' | 'ahorro_id' | 'creado_en'>;
        Update: Partial<Traspaso>;
        Relationships: [];
      };
      preferencias: {
        Row: Preferencias;
        Insert: Partial<Preferencias>;
        Update: Partial<Preferencias>;
        Relationships: [];
      };
      movimientos: {
        Row: Movimiento;
        Insert: Insertar<
          Movimiento,
          | 'id'
          | 'usuario_id'
          | 'cuenta_id'
          | 'automatico'
          | 'descripcion'
          | 'establecimiento'
          | 'origen'
          | 'movimiento_recurrente_id'
          | 'fecha_programada'
          | 'creado_en'
          | 'actualizado_en'
        >;
        Update: Partial<Movimiento>;
        Relationships: [];
      };
      movimientos_recurrentes: {
        Row: MovimientoRecurrente;
        Insert: Insertar<
          MovimientoRecurrente,
          'id' | 'usuario_id' | 'descripcion' | 'activo' | 'creado_en' | 'actualizado_en' | 'apartar_antes' | 'agrupar'
        >;
        Update: Partial<MovimientoRecurrente>;
        Relationships: [];
      };
      para_vivir: {
        Row: ParaVivir;
        Insert: Insertar<ParaVivir, 'id' | 'usuario_id' | 'creado_en'>;
        Update: Partial<ParaVivir>;
        Relationships: [];
      };
      cierres_vivir: {
        Row: CierreVivir;
        Insert: Insertar<CierreVivir, 'usuario_id'>;
        Update: Partial<CierreVivir>;
        Relationships: [];
      };
      ahorros: {
        Row: Ahorro;
        Insert: Insertar<Ahorro, 'id' | 'usuario_id' | 'creado_en'>;
        Update: Partial<Ahorro>;
        Relationships: [];
      };
      presupuestos: {
        Row: Presupuesto;
        Insert: Insertar<Presupuesto, 'id' | 'usuario_id' | 'creado_en'>;
        Update: Partial<Presupuesto>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      /** Saldo en cuentas diarias y efectivo (0007). */
      dinero_disponible: {
        Args: Record<string, never>;
        Returns: number;
      };
      /** Confirma u omite la próxima fecha y calcula la siguiente (0007). Sin monto, usa el esperado. */
      resolver_programacion: {
        Args: {
          p_id: string;
          p_fecha_programada: string;
          p_accion: 'confirmar' | 'omitir';
          p_monto: number | null;
          p_fecha_real: string | null;
        };
        Returns: string;
      };
      /** Registra los ingresos y pagos automáticos que ya llegaron; devuelve cuántos (0007). */
      registrar_automaticos: { Args: { p_hoy: string }; Returns: number };
      cambiar_estado_programacion: {
        Args: { p_id: string; p_activo: boolean; p_hoy: string };
        Returns: undefined;
      };
      /** Fechas pendientes de ingresos fijos y pagos activos (0008). */
      fechas_programadas: { Args: { p_hasta: string }; Returns: { programacion_id: string; fecha: string }[] };
      /** Cierra un periodo de dinero para vivir; false si ya estaba cerrado (0008). */
      cerrar_vivir: {
        Args: { p_id: string; p_periodo: string; p_fecha: string; p_monto: number };
        Returns: boolean;
      };
      saldos_cuentas: { Args: Record<string, never>; Returns: { cuenta_id: string; saldo: number }[] };
      deudas_restantes: {
        Args: Record<string, never>;
        Returns: { programacion_id: string; restante: number }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
