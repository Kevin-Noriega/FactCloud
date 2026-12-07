// ─────────────────────────────────────────────────────────────────────────
// ClientModal.jsx
// Alta rápida de cliente desde el POS (estilo Siigo). Reutiliza el mismo
// modelo/clientes del usuario vía POST /pos/clients/quick (idempotente por
// identificación). Al crear, selecciona el cliente para la venta en curso.
// ─────────────────────────────────────────────────────────────────────────
import React, { useState } from "react";
import { X, Search } from "lucide-react";
import { usePos } from "../../../contexts/pos/PosContext";
import { useCreateQuickClient } from "../../../hooks/pos/usePosHooks";

const TIPOS_ID = [
  { value: "CC", label: "Cédula de ciudadanía" },
  { value: "NIT", label: "NIT" },
  { value: "CE", label: "Cédula de extranjería" },
  { value: "PASAPORTE", label: "Pasaporte" },
  { value: "TI", label: "Tarjeta de identidad" },
];

const FORM_INICIAL = {
  tipoIdentificacion: "CC",
  numeroIdentificacion: "",
  digitoVerificacion: "",
  nombre: "",
  apellido: "",
  correo: "",
  indicativo: "+57",
  telefono: "",
  ciudad: "",
  direccion: "",
};

export function ClientModal() {
  const { state, dispatch } = usePos();
  const crearCliente = useCreateQuickClient();

  const [tipoPersona, setTipoPersona] = useState("Natural");
  const [form, setForm] = useState(FORM_INICIAL);
  const [showComplementarios, setShowComplementarios] = useState(false);
  const [error, setError] = useState("");

  if (!state.isNewClientModalOpen) return null;

  const esEmpresa = tipoPersona === "Juridica";
  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const cerrar = () => {
    setForm(FORM_INICIAL);
    setTipoPersona("Natural");
    setShowComplementarios(false);
    setError("");
    dispatch({ type: "TOGGLE_NEW_CLIENT_MODAL" });
  };

  const puedeCrear =
    form.nombre.trim().length > 0 &&
    form.numeroIdentificacion.trim().length > 0 &&
    !crearCliente.isPending;

  const handleCrear = async () => {
    setError("");
    try {
      await crearCliente.mutateAsync({
        nombre: form.nombre.trim(),
        apellido: esEmpresa ? null : form.apellido.trim() || null,
        tipoPersona,
        tipoIdentificacion: esEmpresa ? "NIT" : form.tipoIdentificacion,
        numeroIdentificacion: form.numeroIdentificacion.trim(),
        digitoVerificacion: form.digitoVerificacion
          ? Number(form.digitoVerificacion)
          : null,
        correo: form.correo.trim() || null,
        telefono: form.telefono.trim() || null,
        ciudad: form.ciudad.trim() || null,
        direccion: form.direccion.trim() || null,
      });
      // useCreateQuickClient ya hace SET_CLIENT con el cliente creado.
      cerrar();
    } catch (e) {
      setError(
        e.response?.data?.mensaje ||
          e.response?.data?.title ||
          "No se pudo crear el cliente.",
      );
    }
  };

  return (
    <div style={S.overlay} onClick={cerrar}>
      <div style={S.drawer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={S.header}>
          <h3 style={S.titulo}>Crear cliente</h3>
          <button style={S.closeBtn} onClick={cerrar} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <div style={S.body}>
          {/* Tipo de cliente */}
          <p style={S.seccion}>Tipo de cliente</p>
          {[
            { v: "Natural", l: "Persona" },
            { v: "Juridica", l: "Empresa" },
          ].map((op) => (
            <label key={op.v} style={S.radioRow}>
              <span>{op.l}</span>
              <input
                type="radio"
                name="tipoPersona"
                checked={tipoPersona === op.v}
                onChange={() => setTipoPersona(op.v)}
                style={{ accentColor: "#1565C0", width: 18, height: 18 }}
              />
            </label>
          ))}

          {/* Datos básicos */}
          <p style={{ ...S.seccion, marginTop: 18 }}>Datos básicos</p>

          {!esEmpresa && (
            <Field label="Tipo de identificación" requerido>
              <select
                value={form.tipoIdentificacion}
                onChange={(e) => set("tipoIdentificacion", e.target.value)}
                style={S.input}
              >
                {TIPOS_ID.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}>
              <input
                placeholder="Número de identificación"
                value={form.numeroIdentificacion}
                onChange={(e) =>
                  set("numeroIdentificacion", e.target.value.replace(/\D/g, ""))
                }
                style={S.input}
              />
            </div>
            <div style={{ width: 90 }}>
              <input
                placeholder="DV"
                value={form.digitoVerificacion}
                onChange={(e) =>
                  set("digitoVerificacion", e.target.value.replace(/\D/g, "").slice(0, 1))
                }
                style={S.input}
              />
            </div>
          </div>

          <input
            placeholder={esEmpresa ? "Razón social" : "Nombres"}
            value={form.nombre}
            onChange={(e) => set("nombre", e.target.value)}
            style={S.input}
          />

          {!esEmpresa && (
            <input
              placeholder="Apellidos"
              value={form.apellido}
              onChange={(e) => set("apellido", e.target.value)}
              style={S.input}
            />
          )}

          <input
            placeholder="Correo electrónico"
            value={form.correo}
            onChange={(e) => set("correo", e.target.value)}
            style={S.input}
          />

          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ width: 100 }}>
              <input
                placeholder="Indicativo"
                value={form.indicativo}
                onChange={(e) => set("indicativo", e.target.value)}
                style={S.input}
              />
            </div>
            <div style={{ flex: 1 }}>
              <input
                placeholder="Teléfono / Celular"
                value={form.telefono}
                onChange={(e) => set("telefono", e.target.value)}
                style={S.input}
              />
            </div>
          </div>

          {/* Complementarios */}
          <label style={S.toggleRow}>
            <span
              onClick={() => setShowComplementarios((v) => !v)}
              style={{
                ...S.toggle,
                background: showComplementarios ? "#1565C0" : "#ccc",
              }}
            >
              <span
                style={{
                  ...S.toggleDot,
                  transform: showComplementarios
                    ? "translateX(20px)"
                    : "translateX(0)",
                }}
              />
            </span>
            <strong style={{ fontSize: 14, color: "#333" }}>
              Añadir datos complementarios
            </strong>
          </label>

          {showComplementarios && (
            <>
              <div style={{ position: "relative" }}>
                <Search
                  size={16}
                  color="#999"
                  style={{ position: "absolute", left: 12, top: 13 }}
                />
                <input
                  placeholder="Ciudad"
                  value={form.ciudad}
                  onChange={(e) => set("ciudad", e.target.value)}
                  style={{ ...S.input, paddingLeft: 36 }}
                />
              </div>
              <input
                placeholder="Dirección"
                value={form.direccion}
                onChange={(e) => set("direccion", e.target.value)}
                style={S.input}
              />
            </>
          )}

          {error && <p style={S.error}>{error}</p>}
        </div>

        {/* Footer */}
        <div style={S.footer}>
          <button
            style={{
              ...S.crearBtn,
              opacity: puedeCrear ? 1 : 0.5,
              cursor: puedeCrear ? "pointer" : "not-allowed",
            }}
            onClick={handleCrear}
            disabled={!puedeCrear}
          >
            {crearCliente.isPending ? "Creando..." : "Crear cliente"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, requerido, children }) {
  return (
    <div style={{ position: "relative", marginBottom: 12 }}>
      <label style={S.floatLabel}>
        {label} {requerido && <span style={{ color: "#f59e0b" }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const S = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.4)",
    zIndex: 1100,
    display: "flex",
    justifyContent: "flex-end",
  },
  drawer: {
    width: 540,
    maxWidth: "100%",
    height: "100vh",
    background: "#fff",
    display: "flex",
    flexDirection: "column",
    boxShadow: "-4px 0 24px rgba(0,0,0,0.15)",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "18px 22px",
    borderBottom: "1px solid #eee",
  },
  titulo: { margin: 0, fontSize: 20, fontWeight: 600, color: "#2b3a4a" },
  closeBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "#1565C0",
  },
  body: { flex: 1, overflowY: "auto", padding: "18px 22px" },
  seccion: {
    fontSize: 15,
    fontWeight: 600,
    color: "#2b3a4a",
    margin: "0 0 10px",
  },
  radioRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 2px",
    borderBottom: "1px solid #f0f0f0",
    fontSize: 15,
    color: "#333",
    cursor: "pointer",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #dcdfe4",
    borderRadius: 8,
    padding: "12px 12px",
    fontSize: 14,
    color: "#333",
    outline: "none",
    marginBottom: 12,
    background: "#fff",
  },
  floatLabel: {
    position: "absolute",
    top: -8,
    left: 10,
    background: "#fff",
    padding: "0 5px",
    fontSize: 12,
    color: "#6b7280",
  },
  toggleRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    margin: "6px 0 14px",
  },
  toggle: {
    width: 42,
    height: 22,
    borderRadius: 22,
    position: "relative",
    display: "inline-block",
    cursor: "pointer",
    transition: "background .2s",
    flexShrink: 0,
  },
  toggleDot: {
    position: "absolute",
    top: 2,
    left: 2,
    width: 18,
    height: 18,
    borderRadius: "50%",
    background: "#fff",
    transition: "transform .2s",
  },
  error: { color: "#e53935", fontSize: 13, marginTop: 8 },
  footer: {
    padding: "14px 22px",
    borderTop: "1px solid #eee",
    display: "flex",
    justifyContent: "flex-end",
  },
  crearBtn: {
    background: "#1592E6",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "12px 26px",
    fontSize: 15,
    fontWeight: 600,
  },
};
