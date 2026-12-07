// pages/CuentasContables.jsx
// Plan de cuentas estilo ERP: árbol jerárquico con indicadores visuales
// + panel de detalle en tarjetas + creación guiada con código autogenerado.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileEarmarkSpreadsheet,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  Eye,
  EyeSlash,
  ArrowsExpand,
  ArrowsCollapse,
  LockFill,
  Lightning,
  Dot,
} from "react-bootstrap-icons";
import { useCuentasContables, CLASES_PUC } from "../hooks/useCuentasContables";
import {
  DetalleCuenta,
  FormCrearCuenta,
} from "../components/Impuestos/DetalleCuenta";
import "../styles/Impuestos/CuentasContables.css";

export default function CuentasContables() {
  const {
    arbol,
    cuentas,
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
    modoCrear,
    formCrear,
    cargandoSugerencia,
    iniciarCreacion,
    cancelarCreacion,
    actualizarFormCrear,
    crearCuenta,
  } = useCuentasContables();

  const [busqueda, setBusqueda] = useState("");
  const [claseFiltro, setClaseFiltro] = useState(null);
  const [mostrarInactivas, setMostrarInactivas] = useState(false);
  const [expandidos, setExpandidos] = useState(new Set());

  /* ── Expansión ── */
  const toggleExpand = useCallback((codigo) => {
    setExpandidos((prev) => {
      const next = new Set(prev);
      if (next.has(codigo)) next.delete(codigo);
      else next.add(codigo);
      return next;
    });
  }, []);

  const expandirTodos = useCallback(() => {
    setExpandidos(new Set(cuentas.map((c) => c.codigo)));
  }, [cuentas]);

  const colapsarTodos = useCallback(() => setExpandidos(new Set()), []);

  /* ── Filtrado ── */
  const arbolFiltrado = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    const esNumerico = /^\d+$/.test(texto);

    const filtrar = (nodos) =>
      nodos.reduce((acc, nodo) => {
        const okClase = claseFiltro == null || nodo.clasePUC === claseFiltro;
        const okInactiva = mostrarInactivas || nodo.activa;
        const okTexto =
          !texto ||
          (esNumerico
            ? nodo.codigo.startsWith(texto)
            : nodo.nombre.toLowerCase().includes(texto));

        const hijos = filtrar(nodo.hijos || []);
        if ((okClase && okInactiva && okTexto) || hijos.length > 0)
          acc.push({ ...nodo, hijos });
        return acc;
      }, []);

    return filtrar(arbol);
  }, [arbol, busqueda, claseFiltro, mostrarInactivas]);

  // Al buscar, expandir automáticamente las ramas con resultados
  useEffect(() => {
    if (!busqueda.trim()) return;
    const conHijos = new Set();
    const marcar = (nodos) =>
      nodos.forEach((n) => {
        if ((n.hijos || []).length > 0) {
          conHijos.add(n.codigo);
          marcar(n.hijos);
        }
      });
    marcar(arbolFiltrado);
    setExpandidos(conHijos);
  }, [busqueda, arbolFiltrado]);

  /* ── Selección ── */
  const handleSeleccionar = useCallback(
    (nodo) => {
      if (modoCrear) cancelarCreacion();
      setSeleccionada(nodo);
    },
    [modoCrear, cancelarCreacion, setSeleccionada],
  );

  const handleCrearHijo = useCallback(
    (nodo) => {
      if (nodo) setExpandidos((prev) => new Set(prev).add(nodo.codigo));
      iniciarCreacion(nodo);
    },
    [iniciarCreacion],
  );

  /* ── Panel derecho ── */
  const renderPanelDerecho = () => {
    if (modoCrear)
      return (
        <FormCrearCuenta
          form={formCrear}
          cargando={cargandoSugerencia}
          onChange={actualizarFormCrear}
          onCrear={crearCuenta}
          onCancelar={cancelarCreacion}
          saving={saving}
          error={error}
        />
      );

    if (seleccionada)
      return (
        <DetalleCuenta
          cuenta={seleccionada}
          ruta={rutaJerarquica(seleccionada.codigo)}
          onGuardar={guardar}
          onEliminar={eliminar}
          saving={saving}
          onCrearHijo={handleCrearHijo}
          onSeleccionar={handleSeleccionar}
        />
      );

    return (
      <div className="cc-panel-vacio">
        <div className="cc-panel-vacio-icono" aria-hidden="true">
          <Search size={28} />
        </div>
        <h3>Plan de cuentas</h3>
        <p>
          Selecciona una cuenta del árbol para ver su parametrización, o crea
          una nueva clase para empezar una rama propia.
        </p>
        <button
          className="cc-btn cc-btn-primario"
          type="button"
          onClick={() => handleCrearHijo(null)}
        >
          <Plus size={16} /> Crear nueva clase
        </button>
      </div>
    );
  };

  if (loading)
    return (
      <div className="cc-loading">
        <span className="cc-spinner" aria-hidden="true" />
        Cargando plan de cuentas…
      </div>
    );

  return (
    <div className="cc-page">
      {/* ── Encabezado ── */}
      <header className="cc-header">
        <div>
          <h2 className="cc-titulo">Plan de cuentas</h2>
          <p className="cc-subtitulo">
            {cuentas.length.toLocaleString("es-CO")} cuentas · PUC Decreto 2650
          </p>
        </div>
        <div className="cc-header-acciones">
          <button
            className="cc-btn cc-btn-secundario"
            type="button"
            onClick={exportarExcel}
            disabled={exportando}
          >
            <FileEarmarkSpreadsheet size={15} />
            {exportando ? "Exportando…" : "Descargar Excel"}
          </button>
          <button
            className="cc-btn cc-btn-primario"
            type="button"
            onClick={() => handleCrearHijo(seleccionada || null)}
          >
            <Plus size={16} />
            {seleccionada && seleccionada.nivel < 6
              ? `Crear en ${seleccionada.codigo}`
              : "Crear cuenta"}
          </button>
        </div>
      </header>

      {error && !modoCrear && (
        <div className="cc-alert-error" role="alert">
          {error}
          <button
            className="cc-alert-close"
            type="button"
            aria-label="Cerrar mensaje"
            onClick={() => setError(null)}
          >
            ×
          </button>
        </div>
      )}

      {/* ── Barra de herramientas ── */}
      <div className="cc-toolbar">
        <div className="cc-buscador">
          <Search size={14} aria-hidden="true" />
          <input
            type="text"
            placeholder="Buscar por código o nombre…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar cuenta contable"
          />
          {busqueda && (
            <button
              type="button"
              className="cc-buscador-limpiar"
              aria-label="Limpiar búsqueda"
              onClick={() => setBusqueda("")}
            >
              ×
            </button>
          )}
        </div>

        <div className="cc-chips" role="group" aria-label="Filtrar por clase">
          {CLASES_PUC.map((clase) => (
            <button
              key={clase.codigo}
              type="button"
              title={clase.nombre}
              className={`cc-chip cc-chip-c${clase.codigo}${
                claseFiltro === clase.codigo ? " is-activo" : ""
              }`}
              onClick={() =>
                setClaseFiltro((prev) =>
                  prev === clase.codigo ? null : clase.codigo,
                )
              }
            >
              {clase.codigo}
            </button>
          ))}
        </div>

        <div className="cc-toolbar-derecha">
          <button
            className="cc-btn-icono"
            type="button"
            title={mostrarInactivas ? "Ocultar inactivas" : "Mostrar inactivas"}
            onClick={() => setMostrarInactivas((v) => !v)}
          >
            {mostrarInactivas ? <Eye size={15} /> : <EyeSlash size={15} />}
            <span>Inactivas</span>
          </button>
          <button
            className="cc-btn-icono"
            type="button"
            title="Expandir todo"
            onClick={expandirTodos}
          >
            <ArrowsExpand size={14} />
          </button>
          <button
            className="cc-btn-icono"
            type="button"
            title="Colapsar todo"
            onClick={colapsarTodos}
          >
            <ArrowsCollapse size={14} />
          </button>
        </div>
      </div>

      {/* ── Cuerpo: árbol + detalle ── */}
      <div className="cc-body">
        <nav className="cc-panel-izq" aria-label="Árbol del plan de cuentas">
          <div className="cc-arbol-header">
            <span className="cc-arbol-col-codigo">Código</span>
            <span>Cuenta contable</span>
          </div>
          <div className="cc-arbol">
            {arbolFiltrado.length === 0 ? (
              <div className="cc-arbol-vacio">
                Sin resultados para «{busqueda}».
              </div>
            ) : (
              arbolFiltrado.map((nodo) => (
                <NodoArbol
                  key={nodo.codigo}
                  nodo={nodo}
                  nivel={0}
                  expandidos={expandidos}
                  onToggle={toggleExpand}
                  seleccionada={seleccionada}
                  onSeleccionar={handleSeleccionar}
                  onCrearHijo={handleCrearHijo}
                />
              ))
            )}
          </div>
        </nav>

        <section className="cc-panel-der" aria-label="Detalle de la cuenta">
          {renderPanelDerecho()}
        </section>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   Nodo del árbol
   ───────────────────────────────────────────────────────── */
function NodoArbol({
  nodo,
  nivel,
  expandidos,
  onToggle,
  seleccionada,
  onSeleccionar,
  onCrearHijo,
}) {
  const tieneHijos = (nodo.hijos || []).length > 0;
  const expandido = expandidos.has(nodo.codigo);
  const activa = seleccionada?.codigo === nodo.codigo;

  return (
    <div className="cc-nodo-wrap">
      <div
        className={[
          "cc-nodo",
          activa ? "is-active" : "",
          !nodo.activa ? "is-inactiva" : "",
          `cc-nivel-${nodo.nivel}`,
        ]
          .filter(Boolean)
          .join(" ")}
        style={{ "--indent": nivel }}
      >
        <button
          type="button"
          className="cc-nodo-toggle"
          tabIndex={tieneHijos ? 0 : -1}
          aria-label={expandido ? "Colapsar" : "Expandir"}
          onClick={() => tieneHijos && onToggle(nodo.codigo)}
        >
          {tieneHijos ? (
            expandido ? (
              <ChevronDown size={12} />
            ) : (
              <ChevronRight size={12} />
            )
          ) : (
            <Dot size={12} />
          )}
        </button>

        <button
          type="button"
          className="cc-nodo-main"
          onClick={() => onSeleccionar(nodo)}
        >
          {nodo.nivel === 1 && (
            <span
              className={`cc-punto-clase cc-clase-c${nodo.clasePUC}`}
              aria-hidden="true"
            />
          )}
          <span
            className={`cc-nodo-codigo${nodo.esFiscal ? " is-fiscal" : ""}`}
          >
            {nodo.codigo}
          </span>
          <span className="cc-nodo-nombre">{nodo.nombre}</span>

          <span className="cc-nodo-badges">
            {nodo.permiteMovimiento && (
              <span className="cc-badge cc-badge-t" title="Transaccional">
                T
              </span>
            )}
            {nodo.usoSistema && (
              <span
                className="cc-badge cc-badge-auto"
                title={`Automatización: ${nodo.usoSistema}`}
              >
                <Lightning size={9} />
              </span>
            )}
            {nodo.bloqueada && (
              <span className="cc-badge cc-badge-lock" title="Bloqueada">
                <LockFill size={9} />
              </span>
            )}
            {!nodo.activa && (
              <span className="cc-badge cc-badge-off">Inactiva</span>
            )}
          </span>
        </button>

        {nodo.nivel < 6 && (
          <button
            type="button"
            className="cc-nodo-add"
            title={`Crear hijo de ${nodo.codigo}`}
            aria-label={`Crear cuenta hija de ${nodo.codigo}`}
            onClick={() => onCrearHijo(nodo)}
          >
            <Plus size={13} />
          </button>
        )}
      </div>

      {tieneHijos && expandido && (
        <div className="cc-nodo-hijos">
          {nodo.hijos.map((hijo) => (
            <NodoArbol
              key={hijo.codigo}
              nodo={hijo}
              nivel={nivel + 1}
              expandidos={expandidos}
              onToggle={onToggle}
              seleccionada={seleccionada}
              onSeleccionar={onSeleccionar}
              onCrearHijo={onCrearHijo}
            />
          ))}
        </div>
      )}
    </div>
  );
}
