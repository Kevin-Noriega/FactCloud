// hooks/useCuentasContables.js
// Estado y lógica del plan de cuentas (PUC) estilo ERP:
// árbol jerárquico, creación guiada con código autogenerado por el backend,
// edición con campos empresariales y exportación a Excel.
import { useState, useEffect, useCallback, useMemo } from "react";
import axiosClient from "../api/axiosClient";

/* ─────────────────────────────────────────────────────────
   Catálogos
   ───────────────────────────────────────────────────────── */
export const CLASES_PUC = [
  { codigo: 1, nombre: "Activo", naturaleza: "D" },
  { codigo: 2, nombre: "Pasivo", naturaleza: "C" },
  { codigo: 3, nombre: "Patrimonio", naturaleza: "C" },
  { codigo: 4, nombre: "Ingresos", naturaleza: "C" },
  { codigo: 5, nombre: "Gastos", naturaleza: "D" },
  { codigo: 6, nombre: "Costos de ventas", naturaleza: "D" },
  { codigo: 7, nombre: "Costos de producción", naturaleza: "D" },
  { codigo: 8, nombre: "Cuentas de orden deudoras", naturaleza: "D" },
  { codigo: 9, nombre: "Cuentas de orden acreedoras", naturaleza: "C" },
];

export const CATEGORIAS_CUENTA = [
  { valor: "CajaBancos", label: "Caja - Bancos" },
  { valor: "Cartera", label: "Cartera (clientes)" },
  { valor: "Proveedores", label: "Proveedores" },
  { valor: "Impuestos", label: "Impuestos" },
  { valor: "Inventarios", label: "Inventarios" },
  { valor: "ActivosFijos", label: "Activos fijos" },
  { valor: "Ingresos", label: "Ingresos" },
  { valor: "GastosCostos", label: "Gastos y costos" },
  { valor: "Nomina", label: "Nómina" },
  { valor: "Patrimonio", label: "Patrimonio" },
  { valor: "Otros", label: "Otros" },
];

export const USOS_SISTEMA = [
  { valor: "Ventas", label: "Ventas (facturación)" },
  { valor: "Compras", label: "Compras y gastos" },
  { valor: "DevolucionVentas", label: "Devoluciones en ventas" },
  { valor: "DevolucionCompras", label: "Devoluciones en compras" },
  { valor: "Descuentos", label: "Descuentos" },
  { valor: "NotaCredito", label: "Notas crédito" },
  { valor: "NotaDebito", label: "Notas débito" },
  { valor: "Pagos", label: "Pagos a terceros" },
  { valor: "Recaudos", label: "Recaudos de clientes" },
  { valor: "RedondeoPOS", label: "Redondeo POS" },
];

export const DETALLES_SALDO = [
  { valor: "SinDetalle", label: "Sin detalle de vencimientos" },
  { valor: "VencimientoCartera", label: "Con vencimiento en cartera" },
  { valor: "VencimientoProveedores", label: "Con vencimiento en proveedores" },
];

export const NIVELES = {
  1: { label: "Clase", longitud: 1 },
  2: { label: "Grupo", longitud: 2 },
  3: { label: "Cuenta", longitud: 4 },
  4: { label: "Subcuenta", longitud: 6 },
  5: { label: "Auxiliar", longitud: 8 },
  6: { label: "Subauxiliar", longitud: 10 },
};

const LONGITUDES = [1, 2, 4, 6, 8, 10];

export function labelNivelDesdeNumero(nivel = 1) {
  return NIVELES[nivel]?.label ?? "Auxiliar";
}

/* ─────────────────────────────────────────────────────────
   Helpers de jerarquía
   ───────────────────────────────────────────────────────── */

/** Códigos de todos los ancestros de un código PUC: "11050501" → ["1","11","1105","110505"] */
export function codigosAncestros(codigo = "") {
  const limpio = String(codigo).trim();
  return LONGITUDES.filter((len) => len < limpio.length).map((len) =>
    limpio.slice(0, len),
  );
}

function normalizarCuenta(c) {
  return {
    ...c,
    id: c?.id ?? c?.Id,
    codigo: String(c?.codigo ?? c?.Codigo ?? ""),
    nombre: c?.nombre ?? c?.Nombre ?? "",
    codigoPadre: c?.codigoPadre ?? c?.CodigoPadre ?? null,
    nivel: c?.nivel ?? c?.Nivel ?? 1,
    nombreNivel:
      c?.nombreNivel ?? c?.NombreNivel ?? labelNivelDesdeNumero(c?.nivel ?? 1),
    clasePUC: c?.clasePUC ?? c?.ClasePUC ?? null,
    naturaleza: c?.naturaleza ?? c?.Naturaleza ?? "",
    activa: c?.activa ?? c?.Activa ?? true,
    permiteMovimiento: c?.permiteMovimiento ?? c?.PermiteMovimiento ?? false,
    requiereTercero: c?.requiereTercero ?? false,
    requiereCentroCosto: c?.requiereCentroCosto ?? false,
    requiereDocumento: c?.requiereDocumento ?? false,
    esFiscal: c?.esFiscal ?? false,
    esSistema: c?.esSistema ?? false,
    usoSistema: c?.usoSistema ?? null,
    categoria: c?.categoria ?? null,
    detalleSaldo: c?.detalleSaldo ?? "SinDetalle",
    manejaConciliacionBancaria: c?.manejaConciliacionBancaria ?? false,
    manejaInventario: c?.manejaInventario ?? false,
    controlPresupuestal: c?.controlPresupuestal ?? false,
    bloqueada: c?.bloqueada ?? false,
    esPropia: c?.esPropia ?? false,
    hijos: [],
  };
}

function aplanarArbol(nodos = []) {
  const salida = [];
  const rec = (lista) =>
    lista.forEach((n) => {
      salida.push(normalizarCuenta(n));
      if (Array.isArray(n?.hijos) && n.hijos.length) rec(n.hijos);
    });
  rec(nodos);
  return salida;
}

function construirArbol(lista = []) {
  const map = {};
  lista.forEach((c) => {
    if (c?.codigo) map[c.codigo] = { ...c, hijos: [] };
  });

  const raices = [];
  Object.values(map).forEach((c) => {
    if (c.codigoPadre && map[c.codigoPadre]) map[c.codigoPadre].hijos.push(c);
    else raices.push(c);
  });

  const ordenar = (nodos) => {
    nodos.sort((a, b) => a.codigo.localeCompare(b.codigo));
    nodos.forEach((n) => ordenar(n.hijos));
    return nodos;
  };
  return ordenar(raices);
}

/* ─────────────────────────────────────────────────────────
   Hook principal
   ───────────────────────────────────────────────────────── */
export function useCuentasContables() {
  const [cuentas, setCuentas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [seleccionada, setSeleccionada] = useState(null);
  const [saving, setSaving] = useState(false);
  const [exportando, setExportando] = useState(false);

  const [modoCrear, setModoCrear] = useState(false);
  const [formCrear, setFormCrear] = useState(null);
  const [cargandoSugerencia, setCargandoSugerencia] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await axiosClient.get("/cuentascontables/arbol", {
        params: { incluirInactivas: true },
      });
      setCuentas(aplanarArbol(Array.isArray(data) ? data : []));
    } catch (e) {
      setError(
        e.response?.data?.message || "Error al cargar el plan de cuentas",
      );
      setCuentas([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const arbol = useMemo(() => construirArbol(cuentas), [cuentas]);

  /** Índice codigo → cuenta para rutas jerárquicas y validaciones locales */
  const indicePorCodigo = useMemo(() => {
    const idx = {};
    cuentas.forEach((c) => {
      idx[c.codigo] = c;
    });
    return idx;
  }, [cuentas]);

  /** Ruta completa (ancestros + cuenta) con nombres reales */
  const rutaJerarquica = useCallback(
    (codigo) =>
      [...codigosAncestros(codigo), String(codigo)]
        .map((cod) => indicePorCodigo[cod])
        .filter(Boolean),
    [indicePorCodigo],
  );

  /* ── Creación guiada ──────────────────────────────────── */

  const iniciarCreacion = useCallback(
    async (padre = null) => {
      setError(null);
      setCargandoSugerencia(true);
      setModoCrear(true);
      setSeleccionada(null);

      try {
        const { data } = await axiosClient.get(
          "/cuentascontables/siguiente-codigo",
          { params: padre ? { codigoPadre: padre.codigo } : {} },
        );

        setFormCrear({
          padre,
          codigoPadre: data.codigoPadre ?? null,
          nombrePadre: data.nombrePadre ?? null,
          prefijo: data.prefijo ?? "",
          sufijo: data.sufijo ?? "",
          nivel: data.nivel,
          labelNivel: data.nombreNivel,
          clasePUC: data.clasePUC,
          naturaleza: data.naturaleza || "D",
          longitudSufijo: data.longitudSufijo,
          nombre: "",
          descripcion: "",
          permiteMovimiento: data.nivel >= 5,
          requiereTercero: true,
          requiereCentroCosto: false,
          requiereDocumento: false,
          esFiscal: false,
          categoria: null,
          detalleSaldo: "SinDetalle",
          usoSistema: null,
          manejaConciliacionBancaria: false,
          manejaInventario: false,
          controlPresupuestal: false,
        });
      } catch (e) {
        setError(
          e.response?.data?.message ||
            "No se pudo calcular el siguiente código disponible.",
        );
        setModoCrear(false);
      } finally {
        setCargandoSugerencia(false);
      }
    },
    [],
  );

  const cancelarCreacion = useCallback(() => {
    setModoCrear(false);
    setFormCrear(null);
    setError(null);
  }, []);

  const actualizarFormCrear = useCallback((campo, valor) => {
    setFormCrear((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  }, []);

  const codigoCompletoCrear = formCrear
    ? `${formCrear.prefijo}${formCrear.sufijo}`
    : "";

  const crearCuenta = useCallback(async () => {
    if (!formCrear) return { ok: false };

    const codigo = `${formCrear.prefijo}${formCrear.sufijo}`.trim();

    if (indicePorCodigo[codigo]) {
      const msg = `Ya existe la cuenta ${codigo} — ${indicePorCodigo[codigo].nombre}.`;
      setError(msg);
      return { ok: false, error: msg };
    }

    try {
      setSaving(true);
      setError(null);

      const payload = {
        codigo,
        nombre: String(formCrear.nombre || "").trim(),
        descripcion: formCrear.descripcion?.trim() || null,
        codigoPadre: formCrear.codigoPadre,
        naturaleza: formCrear.naturaleza || null,
        tipoAjuste: "M",
        permiteMovimiento: !!formCrear.permiteMovimiento,
        requiereTercero: !!formCrear.requiereTercero,
        requiereCentroCosto: !!formCrear.requiereCentroCosto,
        requiereDocumento: !!formCrear.requiereDocumento,
        esFiscal: !!formCrear.esFiscal,
        categoria: formCrear.categoria || null,
        detalleSaldo: formCrear.detalleSaldo || "SinDetalle",
        usoSistema: formCrear.usoSistema || null,
        manejaConciliacionBancaria: !!formCrear.manejaConciliacionBancaria,
        manejaInventario: !!formCrear.manejaInventario,
        controlPresupuestal: !!formCrear.controlPresupuestal,
      };

      const { data } = await axiosClient.post("/cuentascontables", payload);
      const nueva = normalizarCuenta(data);

      setCuentas((prev) => {
        // El padre propio deja de ser transaccional al recibir su primer hijo
        const conPadre = prev.map((c) =>
          c.codigo === nueva.codigoPadre && c.esPropia
            ? { ...c, permiteMovimiento: false }
            : c,
        );
        return [...conPadre, nueva];
      });
      setModoCrear(false);
      setFormCrear(null);
      setSeleccionada(nueva);
      return { ok: true, data: nueva };
    } catch (e) {
      const mensaje =
        e.response?.data?.message || "No se pudo crear la cuenta.";
      setError(mensaje);
      return { ok: false, error: mensaje };
    } finally {
      setSaving(false);
    }
  }, [formCrear, indicePorCodigo]);

  /* ── Edición ──────────────────────────────────────────── */

  const guardar = useCallback(async (dto) => {
    if (!dto?.id) return { ok: false, error: "Cuenta inválida" };

    setSaving(true);
    setError(null);

    try {
      const payload = {
        nombre: dto.nombre?.trim(),
        descripcion: dto.descripcion ?? null,
        naturaleza: dto.naturaleza || null,
        permiteMovimiento: dto.permiteMovimiento ?? null,
        requiereTercero: dto.requiereTercero ?? null,
        requiereCentroCosto: dto.requiereCentroCosto ?? null,
        requiereDocumento: dto.requiereDocumento ?? null,
        activa: dto.activa ?? null,
        esFiscal: dto.esFiscal ?? null,
        usoSistema: dto.usoSistema ?? "",
        categoria: dto.categoria ?? "",
        detalleSaldo: dto.detalleSaldo || "SinDetalle",
        manejaConciliacionBancaria: dto.manejaConciliacionBancaria ?? null,
        manejaInventario: dto.manejaInventario ?? null,
        controlPresupuestal: dto.controlPresupuestal ?? null,
        bloqueada: dto.bloqueada ?? null,
      };

      const { data } = await axiosClient.put(
        `/cuentascontables/${dto.id}`,
        payload,
      );
      const normalizada = normalizarCuenta(data);

      setCuentas((prev) =>
        prev.map((c) => (c.id === dto.id ? normalizada : c)),
      );
      setSeleccionada(normalizada);
      return { ok: true, data: normalizada };
    } catch (e) {
      const mensaje = e.response?.data?.message || "Error al guardar";
      setError(mensaje);
      return { ok: false, error: mensaje };
    } finally {
      setSaving(false);
    }
  }, []);

  const eliminar = useCallback(async (id) => {
    setError(null);
    try {
      await axiosClient.delete(`/cuentascontables/${id}`);
      // Soft delete en el backend: se marca inactiva
      setCuentas((prev) =>
        prev.map((c) => (c.id === id ? { ...c, activa: false } : c)),
      );
      setSeleccionada((prev) =>
        prev?.id === id ? { ...prev, activa: false } : prev,
      );
      return { ok: true };
    } catch (e) {
      const mensaje =
        e.response?.data?.message || "No se puede eliminar esta cuenta";
      setError(mensaje);
      return { ok: false, error: mensaje };
    }
  }, []);

  /* ── Exportar Excel ───────────────────────────────────── */

  const exportarExcel = useCallback(async () => {
    setExportando(true);
    setError(null);
    try {
      const { data } = await axiosClient.get("/cuentascontables/exportar", {
        responseType: "blob",
      });
      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PlanDeCuentas_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return { ok: true };
    } catch (e) {
      setError(
        e.response?.data?.message || "No se pudo exportar el plan de cuentas.",
      );
      return { ok: false };
    } finally {
      setExportando(false);
    }
  }, []);

  return {
    cuentas,
    arbol,
    indicePorCodigo,
    rutaJerarquica,
    loading,
    error,
    setError,
    seleccionada,
    setSeleccionada,
    saving,
    exportando,
    guardar,
    eliminar,
    exportarExcel,
    recargar: cargar,
    modoCrear,
    formCrear,
    cargandoSugerencia,
    codigoCompletoCrear,
    iniciarCreacion,
    cancelarCreacion,
    actualizarFormCrear,
    crearCuenta,
  };
}
