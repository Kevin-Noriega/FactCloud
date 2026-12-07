// components/Impuestos/DetalleCuenta.jsx
// Panel derecho del plan de cuentas: detalle en tarjetas (jerarquía,
// información general, características, parametrización, automatización)
// y formulario de creación guiada con código consecutivo autogenerado.
import React, { useEffect, useMemo, useState } from "react";
import { Plus, Lightning, InfoCircle } from "react-bootstrap-icons";
import {
  CATEGORIAS_CUENTA,
  USOS_SISTEMA,
  DETALLES_SALDO,
  labelNivelDesdeNumero,
} from "../../hooks/useCuentasContables";

/* ─────────────────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────────────────── */

/** Segmenta un código PUC por niveles: "11050501" → ["1","1","05","05","01"] */
function segmentarCodigo(codigo = "") {
  const limpio = String(codigo);
  const cortes = [1, 2, 4, 6, 8, 10];
  const segmentos = [];
  let inicio = 0;
  for (const corte of cortes) {
    if (limpio.length < corte) break;
    segmentos.push(limpio.slice(inicio, corte));
    inicio = corte;
  }
  return segmentos;
}

function CodigoSegmentado({ codigo, className = "" }) {
  const segmentos = useMemo(() => segmentarCodigo(codigo), [codigo]);
  return (
    <span className={`cc-codigo-seg ${className}`}>
      {segmentos.map((seg, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="cc-codigo-sep" aria-hidden="true" />}
          <span
            className={
              i === segmentos.length - 1 ? "cc-codigo-seg-actual" : undefined
            }
          >
            {seg}
          </span>
        </React.Fragment>
      ))}
    </span>
  );
}

function formEdicion(cuenta = {}) {
  return {
    id: cuenta?.id,
    nombre: cuenta?.nombre ?? "",
    descripcion: cuenta?.descripcion ?? "",
    naturaleza: cuenta?.naturaleza ?? "D",
    activa: cuenta?.activa ?? true,
    permiteMovimiento: cuenta?.permiteMovimiento ?? false,
    requiereTercero: cuenta?.requiereTercero ?? false,
    requiereCentroCosto: cuenta?.requiereCentroCosto ?? false,
    requiereDocumento: cuenta?.requiereDocumento ?? false,
    esFiscal: cuenta?.esFiscal ?? false,
    usoSistema: cuenta?.usoSistema ?? "",
    categoria: cuenta?.categoria ?? "",
    detalleSaldo: cuenta?.detalleSaldo ?? "SinDetalle",
    manejaConciliacionBancaria: cuenta?.manejaConciliacionBancaria ?? false,
    manejaInventario: cuenta?.manejaInventario ?? false,
    controlPresupuestal: cuenta?.controlPresupuestal ?? false,
    bloqueada: cuenta?.bloqueada ?? false,
  };
}

/* ── Controles reutilizables ── */

function Interruptor({ label, checked, onChange, disabled, ayuda }) {
  return (
    <label className={`cc-switch-row${disabled ? " is-disabled" : ""}`}>
      <span className="cc-switch-label">
        {label}
        {ayuda && (
          <span className="cc-ayuda" title={ayuda}>
            <InfoCircle size={11} />
          </span>
        )}
      </span>
      <span className={`cc-switch${checked ? " is-on" : ""}`}>
        <input
          type="checkbox"
          checked={!!checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="cc-switch-thumb" />
      </span>
    </label>
  );
}

function Tarjeta({ titulo, icono, children, accion }) {
  return (
    <section className="cc-card">
      <header className="cc-card-header">
        <h4>
          {icono}
          {titulo}
        </h4>
        {accion}
      </header>
      <div className="cc-card-body">{children}</div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   DetalleCuenta
   ───────────────────────────────────────────────────────── */
export function DetalleCuenta({
  cuenta,
  ruta = [],
  onGuardar,
  onEliminar,
  saving,
  onCrearHijo,
  onSeleccionar,
}) {
  const [form, setForm] = useState(formEdicion(cuenta));
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    setForm(formEdicion(cuenta));
    setMensaje(null);
  }, [cuenta]);

  if (!cuenta) return null;

  const editable = cuenta.esPropia && !cuenta.esSistema;
  const nivel = Number(cuenta.nivel || 1);
  const siguienteNivel = labelNivelDesdeNumero(nivel + 1);

  const handleChange = (campo, valor) =>
    setForm((p) => ({ ...p, [campo]: valor }));

  const handleGuardar = async () => {
    const result = await onGuardar(form);
    if (result?.ok) {
      setMensaje("Cambios guardados");
      setTimeout(() => setMensaje(null), 3000);
    }
  };

  const handleEliminar = async () => {
    const confirmado = window.confirm(
      `¿Inactivar la cuenta ${cuenta.codigo} — ${cuenta.nombre}?\n` +
        "La cuenta no se borra: queda inactiva y deja de aparecer en los listados.",
    );
    if (confirmado) await onEliminar(cuenta.id);
  };

  return (
    <div className="cc-detalle">
      {/* ── Cabecera de la cuenta ── */}
      <header className="cc-detalle-hero">
        <div className="cc-hero-linea1">
          <CodigoSegmentado
            codigo={cuenta.codigo}
            className={cuenta.esFiscal ? "is-fiscal" : ""}
          />
          <span className="cc-hero-badges">
            <span className="cc-tag cc-tag-nivel">{cuenta.nombreNivel}</span>
            <span
              className={`cc-tag ${
                cuenta.naturaleza === "D" ? "cc-tag-debito" : "cc-tag-credito"
              }`}
            >
              {cuenta.naturaleza === "D" ? "Débito" : "Crédito"}
            </span>
            {cuenta.permiteMovimiento && (
              <span className="cc-tag cc-tag-trans">Transaccional</span>
            )}
            {cuenta.esFiscal && (
              <span className="cc-tag cc-tag-fiscal">Fiscal / NIIF</span>
            )}
            {!cuenta.activa && (
              <span className="cc-tag cc-tag-off">Inactiva</span>
            )}
            {!cuenta.esPropia && (
              <span className="cc-tag cc-tag-puc">PUC estándar</span>
            )}
          </span>
        </div>
        <h3 className="cc-hero-nombre">{cuenta.nombre}</h3>
      </header>

      {/* ── Jerarquía ── */}
      <Tarjeta
        titulo="Jerarquía"
        accion={
          nivel < 6 && (
            <button
              type="button"
              className="cc-btn cc-btn-suave"
              onClick={() => onCrearHijo(cuenta)}
            >
              <Plus size={14} /> Crear {siguienteNivel}
            </button>
          )
        }
      >
        <ol className="cc-ruta">
          {ruta.map((item) => {
            const esActual = item.codigo === cuenta.codigo;
            return (
              <li
                key={item.codigo}
                className={`cc-ruta-item${esActual ? " is-actual" : ""}`}
              >
                <span className="cc-ruta-nivel">{item.nombreNivel}</span>
                {esActual ? (
                  <>
                    <span className="cc-ruta-codigo">{item.codigo}</span>
                    <span className="cc-ruta-nombre">{item.nombre}</span>
                  </>
                ) : (
                  <button
                    type="button"
                    className="cc-ruta-link"
                    onClick={() => onSeleccionar(item)}
                  >
                    <span className="cc-ruta-codigo">{item.codigo}</span>
                    <span className="cc-ruta-nombre">{item.nombre}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </Tarjeta>

      {/* ── Información general ── */}
      <Tarjeta titulo="Información general">
        <div className="cc-campo">
          <label htmlFor="cc-nombre">Nombre</label>
          <input
            id="cc-nombre"
            type="text"
            value={form.nombre}
            maxLength={200}
            disabled={!editable}
            onChange={(e) => handleChange("nombre", e.target.value)}
          />
        </div>

        <div className="cc-campo">
          <label htmlFor="cc-descripcion">Descripción</label>
          <textarea
            id="cc-descripcion"
            rows={2}
            value={form.descripcion ?? ""}
            disabled={!editable}
            placeholder="Notas internas sobre el uso de esta cuenta…"
            onChange={(e) => handleChange("descripcion", e.target.value)}
          />
        </div>

        <div className="cc-campo-doble">
          <div className="cc-campo">
            <label>Naturaleza</label>
            <div className="cc-radio-group" role="radiogroup">
              {[
                { v: "D", l: "Débito" },
                { v: "C", l: "Crédito" },
              ].map(({ v, l }) => (
                <label
                  key={v}
                  className={`cc-radio${form.naturaleza === v ? " is-activo" : ""}`}
                >
                  <input
                    type="radio"
                    name="naturaleza"
                    value={v}
                    checked={form.naturaleza === v}
                    disabled={!editable}
                    onChange={() => handleChange("naturaleza", v)}
                  />
                  {l}
                </label>
              ))}
            </div>
          </div>

          <div className="cc-campo">
            <label>Clase</label>
            <span className="cc-valor-fijo">
              {cuenta.clasePUC} — {cuenta.nombreClase || ""}
            </span>
          </div>
        </div>

        <Interruptor
          label="Cuenta activa"
          checked={form.activa}
          disabled={!editable}
          onChange={(v) => handleChange("activa", v)}
        />
      </Tarjeta>

      {/* ── Características ── */}
      <Tarjeta titulo="Características">
        <div className="cc-switch-grid">
          <Interruptor
            label="Transaccional"
            ayuda="Permite registrar movimientos directamente. Las cuentas con hijos solo acumulan."
            checked={form.permiteMovimiento}
            disabled={!editable}
            onChange={(v) => handleChange("permiteMovimiento", v)}
          />
          <Interruptor
            label="Requiere tercero"
            ayuda="Exige NIT o cédula al registrar movimientos."
            checked={form.requiereTercero}
            disabled={!editable}
            onChange={(v) => handleChange("requiereTercero", v)}
          />
          <Interruptor
            label="Requiere centro de costo"
            checked={form.requiereCentroCosto}
            disabled={!editable}
            onChange={(v) => handleChange("requiereCentroCosto", v)}
          />
          <Interruptor
            label="Requiere documento"
            ayuda="Exige documento soporte (factura, remisión…)."
            checked={form.requiereDocumento}
            disabled={!editable}
            onChange={(v) => handleChange("requiereDocumento", v)}
          />
          <Interruptor
            label="Diferencia fiscal / ajustes NIIF"
            ayuda="Cuenta usada para diferencias entre lo contable y lo fiscal. Se resalta en rojo."
            checked={form.esFiscal}
            disabled={!editable}
            onChange={(v) => handleChange("esFiscal", v)}
          />
          <Interruptor
            label="Conciliación bancaria"
            checked={form.manejaConciliacionBancaria}
            disabled={!editable}
            onChange={(v) => handleChange("manejaConciliacionBancaria", v)}
          />
          <Interruptor
            label="Maneja inventario"
            checked={form.manejaInventario}
            disabled={!editable}
            onChange={(v) => handleChange("manejaInventario", v)}
          />
          <Interruptor
            label="Control presupuestal"
            checked={form.controlPresupuestal}
            disabled={!editable}
            onChange={(v) => handleChange("controlPresupuestal", v)}
          />
          <Interruptor
            label="Bloqueada"
            ayuda="Impide registrar movimientos sin inactivar la cuenta."
            checked={form.bloqueada}
            disabled={!editable}
            onChange={(v) => handleChange("bloqueada", v)}
          />
        </div>
      </Tarjeta>

      {/* ── Parametrización transaccional ── */}
      <Tarjeta titulo="Parametrización transaccional">
        <div className="cc-campo">
          <label htmlFor="cc-categoria">Categoría</label>
          <select
            id="cc-categoria"
            value={form.categoria ?? ""}
            disabled={!editable}
            onChange={(e) => handleChange("categoria", e.target.value)}
          >
            <option value="">Sin categoría</option>
            {CATEGORIAS_CUENTA.map((cat) => (
              <option key={cat.valor} value={cat.valor}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="cc-campo">
          <label htmlFor="cc-detalle-saldo">
            Detalle de saldos de cartera o proveedores
          </label>
          <select
            id="cc-detalle-saldo"
            value={form.detalleSaldo}
            disabled={!editable}
            onChange={(e) => handleChange("detalleSaldo", e.target.value)}
          >
            {DETALLES_SALDO.map((d) => (
              <option key={d.valor} value={d.valor}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
      </Tarjeta>

      {/* ── Automatización ── */}
      <Tarjeta
        titulo="Automatización contable"
        icono={<Lightning size={13} className="cc-card-icono" />}
      >
        <div className="cc-campo">
          <label htmlFor="cc-uso">Proceso que usa esta cuenta por defecto</label>
          <select
            id="cc-uso"
            value={form.usoSistema ?? ""}
            disabled={!editable}
            onChange={(e) => handleChange("usoSistema", e.target.value)}
          >
            <option value="">Sin automatización</option>
            {USOS_SISTEMA.map((u) => (
              <option key={u.valor} value={u.valor}>
                {u.label}
              </option>
            ))}
          </select>
          <p className="cc-campo-nota">
            Al facturar, comprar o registrar pagos, el sistema contabiliza
            automáticamente en la cuenta asignada a cada proceso.
          </p>
        </div>
      </Tarjeta>

      {!cuenta.esPropia && (
        <p className="cc-nota-global">
          <InfoCircle size={12} /> Esta cuenta pertenece al PUC estándar y es de
          solo lectura. Crea un {siguienteNivel.toLowerCase()} dentro de ella
          para personalizar tu plan de cuentas.
        </p>
      )}

      {/* ── Pie de acciones ── */}
      {editable && (
        <footer className="cc-detalle-footer">
          {mensaje && <span className="cc-success-msg">✓ {mensaje}</span>}
          <button
            className="cc-btn cc-btn-peligro"
            type="button"
            onClick={handleEliminar}
            disabled={saving}
          >
            Inactivar
          </button>
          <button
            className="cc-btn cc-btn-primario"
            type="button"
            onClick={handleGuardar}
            disabled={saving || !form.nombre.trim()}
          >
            {saving ? "Guardando…" : "Guardar cambios"}
          </button>
        </footer>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   FormCrearCuenta — creación guiada
   El backend sugiere el siguiente consecutivo; el usuario
   solo escribe el nombre (y puede ajustar el sufijo).
   ───────────────────────────────────────────────────────── */
export function FormCrearCuenta({
  form,
  cargando,
  onChange,
  onCrear,
  onCancelar,
  saving,
  error,
}) {
  if (cargando || !form)
    return (
      <div className="cc-panel-vacio">
        <span className="cc-spinner" aria-hidden="true" />
        <p>Calculando el siguiente código disponible…</p>
      </div>
    );

  const codigoCompleto = `${form.prefijo}${form.sufijo}`;
  const sufijoValido = form.sufijo.length === form.longitudSufijo;
  const puedeCrear = sufijoValido && form.nombre.trim().length > 0;

  return (
    <div className="cc-detalle">
      <header className="cc-detalle-hero">
        <div className="cc-hero-linea1">
          <span className="cc-tag cc-tag-nivel">Nueva {form.labelNivel}</span>
          <span
            className={`cc-tag ${
              form.naturaleza === "D" ? "cc-tag-debito" : "cc-tag-credito"
            }`}
          >
            {form.naturaleza === "D" ? "Débito" : "Crédito"}
          </span>
        </div>
        {form.nombrePadre ? (
          <h3 className="cc-hero-nombre">
            en {form.codigoPadre} — {form.nombrePadre}
          </h3>
        ) : (
          <h3 className="cc-hero-nombre">Nueva clase del plan de cuentas</h3>
        )}
      </header>

      <Tarjeta titulo="Código">
        <div className="cc-codigo-builder">
          {form.prefijo && (
            <span className="cc-codigo-prefijo" title="Heredado del padre">
              {form.prefijo}
            </span>
          )}
          <input
            className="cc-codigo-sufijo"
            style={{ width: `${Math.max(form.longitudSufijo, 1) + 1.5}ch` }}
            value={form.sufijo}
            maxLength={form.longitudSufijo}
            autoFocus
            aria-label="Consecutivo de la cuenta"
            onChange={(e) =>
              onChange("sufijo", e.target.value.replace(/\D/g, ""))
            }
          />
        </div>
        <p className="cc-campo-nota">
          {sufijoValido ? (
            <>
              Código completo: <strong>{codigoCompleto}</strong> · sugerido
              automáticamente, puedes ajustar el consecutivo.
            </>
          ) : (
            <>
              El consecutivo debe tener {form.longitudSufijo}{" "}
              {form.longitudSufijo === 1 ? "dígito" : "dígitos"}.
            </>
          )}
        </p>
      </Tarjeta>

      <Tarjeta titulo="Información general">
        <div className="cc-campo">
          <label htmlFor="cc-nuevo-nombre">Nombre</label>
          <input
            id="cc-nuevo-nombre"
            type="text"
            value={form.nombre}
            maxLength={200}
            placeholder={`Nombre de la ${form.labelNivel?.toLowerCase()}`}
            onChange={(e) => onChange("nombre", e.target.value)}
          />
        </div>

        <div className="cc-campo">
          <label htmlFor="cc-nueva-desc">Descripción (opcional)</label>
          <textarea
            id="cc-nueva-desc"
            rows={2}
            value={form.descripcion}
            placeholder="Notas internas…"
            onChange={(e) => onChange("descripcion", e.target.value)}
          />
        </div>

        <div className="cc-campo">
          <label>Naturaleza</label>
          <div className="cc-radio-group" role="radiogroup">
            {[
              { v: "D", l: "Débito" },
              { v: "C", l: "Crédito" },
            ].map(({ v, l }) => (
              <label
                key={v}
                className={`cc-radio${form.naturaleza === v ? " is-activo" : ""}`}
              >
                <input
                  type="radio"
                  name="naturaleza-nueva"
                  value={v}
                  checked={form.naturaleza === v}
                  onChange={() => onChange("naturaleza", v)}
                />
                {l}
              </label>
            ))}
          </div>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Características">
        <div className="cc-switch-grid">
          <Interruptor
            label="Transaccional"
            ayuda="Permite registrar movimientos directamente."
            checked={form.permiteMovimiento}
            onChange={(v) => onChange("permiteMovimiento", v)}
          />
          <Interruptor
            label="Requiere tercero"
            checked={form.requiereTercero}
            onChange={(v) => onChange("requiereTercero", v)}
          />
          <Interruptor
            label="Requiere centro de costo"
            checked={form.requiereCentroCosto}
            onChange={(v) => onChange("requiereCentroCosto", v)}
          />
          <Interruptor
            label="Diferencia fiscal / NIIF"
            checked={form.esFiscal}
            onChange={(v) => onChange("esFiscal", v)}
          />
        </div>
      </Tarjeta>

      <details className="cc-avanzado">
        <summary>Parametrización avanzada</summary>
        <div className="cc-avanzado-body">
          <div className="cc-campo">
            <label htmlFor="cc-nueva-categoria">Categoría</label>
            <select
              id="cc-nueva-categoria"
              value={form.categoria ?? ""}
              onChange={(e) => onChange("categoria", e.target.value || null)}
            >
              <option value="">Sin categoría</option>
              {CATEGORIAS_CUENTA.map((cat) => (
                <option key={cat.valor} value={cat.valor}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="cc-campo">
            <label htmlFor="cc-nuevo-detalle">Detalle de saldos</label>
            <select
              id="cc-nuevo-detalle"
              value={form.detalleSaldo}
              onChange={(e) => onChange("detalleSaldo", e.target.value)}
            >
              {DETALLES_SALDO.map((d) => (
                <option key={d.valor} value={d.valor}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="cc-campo">
            <label htmlFor="cc-nuevo-uso">Automatización contable</label>
            <select
              id="cc-nuevo-uso"
              value={form.usoSistema ?? ""}
              onChange={(e) => onChange("usoSistema", e.target.value || null)}
            >
              <option value="">Sin automatización</option>
              {USOS_SISTEMA.map((u) => (
                <option key={u.valor} value={u.valor}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>

          <div className="cc-switch-grid">
            <Interruptor
              label="Requiere documento"
              checked={form.requiereDocumento}
              onChange={(v) => onChange("requiereDocumento", v)}
            />
            <Interruptor
              label="Conciliación bancaria"
              checked={form.manejaConciliacionBancaria}
              onChange={(v) => onChange("manejaConciliacionBancaria", v)}
            />
            <Interruptor
              label="Maneja inventario"
              checked={form.manejaInventario}
              onChange={(v) => onChange("manejaInventario", v)}
            />
            <Interruptor
              label="Control presupuestal"
              checked={form.controlPresupuestal}
              onChange={(v) => onChange("controlPresupuestal", v)}
            />
          </div>
        </div>
      </details>

      {error && (
        <div className="cc-alert-error" role="alert">
          {error}
        </div>
      )}

      <footer className="cc-detalle-footer">
        <button
          className="cc-btn cc-btn-secundario"
          type="button"
          onClick={onCancelar}
          disabled={saving}
        >
          Cancelar
        </button>
        <button
          className="cc-btn cc-btn-primario"
          type="button"
          onClick={onCrear}
          disabled={saving || !puedeCrear}
        >
          {saving ? "Creando…" : `Crear ${form.labelNivel?.toLowerCase()}`}
        </button>
      </footer>
    </div>
  );
}

export default DetalleCuenta;
