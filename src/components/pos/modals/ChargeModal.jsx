// ─────────────────────────────────────────────────────────────────────────
// ChargeModal.jsx — "Registrar pago" estilo Siigo POS.
// Dos pestañas: Contado (efectivo + tarjeta + pagos en línea) y Crédito.
// Panel derecho "Información de pago" con totales, restante y cambio.
// Al cobrar arma el arreglo `pagos` que entiende el backend (POST /pos/sales).
// ─────────────────────────────────────────────────────────────────────────
import React, { useMemo, useState, useEffect } from "react";
import { ArrowLeft, Trash2, Plus, Calendar, CheckCircle } from "lucide-react";
import { usePos } from "../../../contexts/pos/PosContext";
import { useCurrency, useCreateSale } from "../../../hooks/pos/usePosHooks";

const TIPOS_TARJETA = ["Visa", "Mastercard", "American Express", "Débito", "Otra"];
const TIPOS_LINEA = ["Nequi", "Daviplata", "Transferencia", "PSE", "Otro"];

const nuevoId = () => Math.random().toString(36).slice(2, 9);

export function ChargeModal() {
  const { state, dispatch, activeAccount, cartSubtotal, cartTax, cartTotal } =
    usePos();
  const { format } = useCurrency();
  const createSale = useCreateSale();

  const total = cartTotal;
  const items = activeAccount?.items ?? [];

  // Totales para el panel de información.
  const bruto = useMemo(
    () => items.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
    [items],
  );
  const descuento = useMemo(
    () => items.reduce((s, i) => s + i.unitPrice * i.quantity * (i.discount / 100), 0),
    [items],
  );

  const [tab, setTab] = useState("contado");
  const [efectivo, setEfectivo] = useState(0);
  const [tarjetas, setTarjetas] = useState([]);
  const [enLinea, setEnLinea] = useState([]);
  const [observaciones, setObservaciones] = useState("");
  const [fechaCredito, setFechaCredito] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const isProcessing = createSale.isPending;

  useEffect(() => {
    if (state.isChargeModalOpen) {
      setTab("contado");
      setEfectivo(0);
      setTarjetas([]);
      setEnLinea([]);
      setObservaciones("");
      setFechaCredito("");
      setIsSuccess(false);
    }
  }, [state.isChargeModalOpen]);

  if (!state.isChargeModalOpen) return null;

  const totalTarjetas = tarjetas.reduce((s, t) => s + (Number(t.monto) || 0), 0);
  const totalLinea = enLinea.reduce((s, t) => s + (Number(t.monto) || 0), 0);
  const totalPagado = (Number(efectivo) || 0) + totalTarjetas + totalLinea;

  const esCredito = tab === "credito";
  const restante = esCredito ? 0 : Math.max(0, total - totalPagado);
  const cambio = esCredito ? 0 : Math.max(0, totalPagado - total);

  const puedeCobrar = esCredito
    ? Boolean(fechaCredito)
    : totalPagado >= total && total > 0;

  const cliente = state.activeClient?.name || "Consumidor Final";

  // Sugerencias de efectivo (exacto + denominaciones mayores).
  const denominaciones = [1000, 2000, 5000, 10000, 20000, 50000, 100000];
  const sugerenciasEfectivo = [
    total,
    ...denominaciones.filter((d) => d > total),
  ].slice(0, 4);

  const cerrar = () => {
    if (!isProcessing) dispatch({ type: "TOGGLE_CHARGE_MODAL" });
  };

  const setTarjeta = (id, campo, valor) =>
    setTarjetas((prev) => prev.map((t) => (t.id === id ? { ...t, [campo]: valor } : t)));
  const setLinea = (id, campo, valor) =>
    setEnLinea((prev) => prev.map((t) => (t.id === id ? { ...t, [campo]: valor } : t)));

  const handleCobrar = async () => {
    const itemsDto = items.map((i) => ({
      productoId: /^\d+$/.test(i.product.id) ? Number(i.product.id) : null,
      nombre: i.product.name,
      cantidad: i.quantity,
      precioUnitario: i.unitPrice,
      descuento: i.discount || 0,
    }));

    // Construcción de pagos según la pestaña.
    let pagos;
    if (esCredito) {
      pagos = [{ metodo: "Credito", monto: total }];
    } else {
      const otros = totalTarjetas + totalLinea;
      // El efectivo que se aplica al total (el resto es cambio, no ingresa a caja).
      const efectivoAplicado = Math.max(0, Math.min(Number(efectivo) || 0, total - otros));
      pagos = [];
      if (efectivoAplicado > 0) pagos.push({ metodo: "Efectivo", monto: efectivoAplicado });
      if (totalTarjetas > 0) pagos.push({ metodo: "Tarjeta", monto: totalTarjetas });
      if (totalLinea > 0) pagos.push({ metodo: "PagosLinea", monto: totalLinea });
    }

    try {
      await createSale.mutateAsync({
        clienteNombre: cliente,
        clienteId: state.activeClient?.id ?? null,
        items: itemsDto,
        pagos,
      });
      setIsSuccess(true);
      setTimeout(() => {
        dispatch({ type: "TOGGLE_CHARGE_MODAL" });
        dispatch({ type: "CLEAR_CART" });
      }, 1500);
    } catch (err) {
      alert(err.response?.data?.message || "No se pudo registrar la venta.");
    }
  };

  return (
    <div style={S.overlay}>
      <div style={S.screen}>
        {isSuccess ? (
          <div style={S.successBox}>
            <CheckCircle size={72} color="#4CAF50" />
            <p style={{ fontSize: 22, fontWeight: 700, color: "#2b3a4a" }}>
              ¡Venta registrada!
            </p>
            {cambio > 0 && (
              <p style={{ fontSize: 15, color: "#555" }}>
                Cambio: <strong>{format(cambio)}</strong>
              </p>
            )}
          </div>
        ) : (
          <>
            {/* ── Columna izquierda: formularios ── */}
            <div style={S.left}>
              <div style={S.topbar}>
                <button style={S.back} onClick={cerrar} aria-label="Volver">
                  <ArrowLeft size={22} />
                </button>
                <span style={S.topTitle}>Registrar pago</span>
                <div style={S.tabs}>
                  {[
                    { k: "contado", l: "Contado" },
                    { k: "credito", l: "Crédito" },
                  ].map((t) => (
                    <button
                      key={t.k}
                      onClick={() => setTab(t.k)}
                      style={{ ...S.tab, ...(tab === t.k ? S.tabActive : {}) }}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
              </div>

              <div style={S.leftBody}>
                {tab === "contado" ? (
                  <>
                    {/* Efectivo */}
                    <Card titulo="Pagos en efectivo">
                      <div style={S.quickGrid}>
                        {sugerenciasEfectivo.map((amt, i) => (
                          <button
                            key={i}
                            onClick={() => setEfectivo(amt)}
                            style={S.quickBtn}
                          >
                            {format(amt)}
                          </button>
                        ))}
                      </div>
                      <MoneyInput
                        value={efectivo}
                        onChange={setEfectivo}
                        placeholder="$0,00"
                      />
                    </Card>

                    {/* Tarjeta */}
                    <Card
                      titulo="Pagos con tarjeta"
                      contador={tarjetas.length}
                      onAdd={() =>
                        setTarjetas((p) => [
                          ...p,
                          { id: nuevoId(), tipo: "", voucher: "", monto: "" },
                        ])
                      }
                    >
                      {tarjetas.length === 0 && (
                        <p style={S.vacio}>Agrega un pago con tarjeta con el botón +.</p>
                      )}
                      {tarjetas.map((t) => (
                        <div key={t.id} style={S.rowPago}>
                          <select
                            value={t.tipo}
                            onChange={(e) => setTarjeta(t.id, "tipo", e.target.value)}
                            style={{ ...S.input, flex: 1 }}
                          >
                            <option value="">Tipo *</option>
                            {TIPOS_TARJETA.map((x) => (
                              <option key={x} value={x}>{x}</option>
                            ))}
                          </select>
                          <input
                            placeholder="Nro. voucher"
                            value={t.voucher}
                            onChange={(e) => setTarjeta(t.id, "voucher", e.target.value)}
                            style={{ ...S.input, flex: 1 }}
                          />
                          <div style={{ flex: 1 }}>
                            <MoneyInput
                              value={t.monto}
                              onChange={(v) => setTarjeta(t.id, "monto", v)}
                              placeholder="$0,00"
                              compact
                            />
                          </div>
                          <button
                            style={S.delBtn}
                            onClick={() =>
                              setTarjetas((p) => p.filter((x) => x.id !== t.id))
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                      <ResumenLinea label="Valor en tarjetas" valor={format(totalTarjetas)} />
                    </Card>

                    {/* Pagos en línea */}
                    <Card
                      titulo="Pagos en línea"
                      contador={enLinea.length}
                      onAdd={() =>
                        setEnLinea((p) => [
                          ...p,
                          { id: nuevoId(), tipo: "", monto: "" },
                        ])
                      }
                    >
                      {enLinea.length === 0 && (
                        <p style={S.vacio}>Agrega un pago en línea con el botón +.</p>
                      )}
                      {enLinea.map((t) => (
                        <div key={t.id} style={S.rowPago}>
                          <select
                            value={t.tipo}
                            onChange={(e) => setLinea(t.id, "tipo", e.target.value)}
                            style={{ ...S.input, flex: 2 }}
                          >
                            <option value="">Tipo *</option>
                            {TIPOS_LINEA.map((x) => (
                              <option key={x} value={x}>{x}</option>
                            ))}
                          </select>
                          <div style={{ flex: 1 }}>
                            <MoneyInput
                              value={t.monto}
                              onChange={(v) => setLinea(t.id, "monto", v)}
                              placeholder="$0,00"
                              compact
                            />
                          </div>
                          <button
                            style={S.delBtn}
                            onClick={() =>
                              setEnLinea((p) => p.filter((x) => x.id !== t.id))
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                      <ResumenLinea label="Valor pago en línea" valor={format(totalLinea)} />
                    </Card>
                  </>
                ) : (
                  /* Crédito */
                  <Card titulo="Crédito">
                    <div style={{ display: "flex", gap: 12 }}>
                      <div style={{ flex: 1, position: "relative" }}>
                        <Calendar
                          size={16}
                          color="#999"
                          style={{ position: "absolute", left: 12, top: 13 }}
                        />
                        <input
                          type="date"
                          value={fechaCredito}
                          onChange={(e) => setFechaCredito(e.target.value)}
                          style={{ ...S.input, paddingLeft: 36 }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={S.readonlyLabel}>Valor</div>
                        <div style={S.readonlyVal}>{format(total)}</div>
                      </div>
                    </div>
                  </Card>
                )}

                {/* Observaciones */}
                <textarea
                  placeholder="Observaciones"
                  maxLength={256}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  style={S.textarea}
                />
                <div style={S.charCount}>{observaciones.length}/256</div>
              </div>
            </div>

            {/* ── Columna derecha: información de pago ── */}
            <div style={S.right}>
              <h3 style={S.rightTitle}>Información de pago</h3>

              <div style={{ padding: "0 24px" }}>
                <p style={S.metaLine}>
                  <strong>Nro. de productos:</strong> {items.length}
                </p>
                <p style={S.metaLine}>
                  <strong>Cliente:</strong> {cliente}
                </p>

                <div style={{ marginTop: 22 }}>
                  <SumRow label="Total bruto:" valor={format(bruto)} />
                  <SumRow label="Descuento aplicado:" valor={format(descuento)} />
                  <SumRow label="Subtotal:" valor={format(cartSubtotal)} />
                  <SumRow label="Total IVA:" valor={format(cartTax)} />
                </div>
              </div>

              <div style={S.rightFooter}>
                <div style={S.totalBox}>
                  <span style={{ fontSize: 14, color: "#2b3a4a" }}>Total a pagar</span>
                  <span style={{ fontSize: 24, fontWeight: 800, color: "#1b2a3a" }}>
                    {format(total)}
                  </span>
                </div>

                <SumRow
                  label="Restante:"
                  valor={format(restante)}
                  color={restante > 0 ? "#e53935" : "#2e7d32"}
                />
                <SumRow label="Cambio:" valor={format(cambio)} />

                <button
                  onClick={handleCobrar}
                  disabled={!puedeCobrar || isProcessing}
                  style={{
                    ...S.cobrarBtn,
                    background: puedeCobrar ? "#7DC243" : "#c8c8c8",
                    cursor: puedeCobrar ? "pointer" : "not-allowed",
                  }}
                >
                  {isProcessing ? "Procesando..." : "Guardar y cobrar"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Subcomponentes ────────────────────────────────────────────────────────────

function Card({ titulo, contador, onAdd, children }) {
  return (
    <div style={S.card}>
      <div style={S.cardHeader}>
        <span style={S.cardTitle}>{titulo}</span>
        {onAdd && (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={S.counter}>{contador}</span>
            <button style={S.addBtn} onClick={onAdd}>
              <Plus size={16} />
            </button>
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

function MoneyInput({ value, onChange, placeholder, compact }) {
  return (
    <div style={{ ...S.moneyWrap, ...(compact ? { padding: "2px 10px" } : {}) }}>
      <span style={{ color: "#999", fontWeight: 600 }}>$</span>
      <input
        type="number"
        min={0}
        value={value === 0 ? "" : value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        style={S.moneyInput}
      />
    </div>
  );
}

function ResumenLinea({ label, valor }) {
  return (
    <div style={S.resumenLinea}>
      <span>{label}:</span>
      <strong>{valor}</strong>
    </div>
  );
}

function SumRow({ label, valor, color }) {
  return (
    <div style={S.sumRow}>
      <span style={{ color: "#5b6b7b" }}>{label}</span>
      <span style={{ fontWeight: 600, color: color || "#2b3a4a" }}>{valor}</span>
    </div>
  );
}

// ─── Estilos ────────────────────────────────────────────────────────────────────

const S = {
  overlay: { position: "fixed", inset: 0, background: "#fff", zIndex: 1000 },
  screen: { display: "flex", height: "100%", width: "100%", background: "#f4f7fb" },

  successBox: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },

  left: { flex: 1, display: "flex", flexDirection: "column", minWidth: 0 },
  topbar: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "14px 24px",
    borderBottom: "2px solid #e6ecf3",
    background: "#fff",
  },
  back: { background: "none", border: "none", cursor: "pointer", color: "#1592E6" },
  topTitle: { fontSize: 18, fontWeight: 600, color: "#2b3a4a" },
  tabs: { display: "flex", marginLeft: 20, alignSelf: "stretch" },
  tab: {
    border: "none",
    background: "none",
    padding: "0 22px",
    fontSize: 15,
    color: "#5b6b7b",
    cursor: "pointer",
    borderBottom: "3px solid transparent",
  },
  tabActive: { color: "#1592E6", fontWeight: 600, borderBottomColor: "#1592E6" },

  leftBody: { flex: 1, overflowY: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 18 },

  card: {
    background: "#fff",
    border: "1px solid #e6ecf3",
    borderRadius: 10,
    padding: 18,
  },
  cardHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  cardTitle: { fontSize: 15, fontWeight: 600, color: "#2b3a4a" },
  counter: {
    minWidth: 26,
    textAlign: "center",
    fontSize: 14,
    color: "#2b3a4a",
    border: "1px solid #e0e6ee",
    borderRadius: 6,
    padding: "2px 8px",
  },
  addBtn: {
    background: "#eaf4fd",
    border: "none",
    borderRadius: 6,
    width: 30,
    height: 30,
    cursor: "pointer",
    color: "#1592E6",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  quickGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 10,
    marginBottom: 12,
  },
  quickBtn: {
    border: "1px solid #d6e4f5",
    background: "#fff",
    color: "#1592E6",
    borderRadius: 8,
    padding: "12px",
    fontSize: 15,
    cursor: "pointer",
  },

  moneyWrap: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    border: "1px solid #dbe1ea",
    borderRadius: 8,
    padding: "8px 12px",
    background: "#fff",
  },
  moneyInput: {
    border: "none",
    outline: "none",
    fontSize: 15,
    width: "100%",
    color: "#333",
    background: "none",
  },

  rowPago: { display: "flex", gap: 10, alignItems: "center", marginBottom: 10 },
  input: {
    border: "1px solid #dbe1ea",
    borderRadius: 8,
    padding: "10px 12px",
    fontSize: 14,
    color: "#333",
    outline: "none",
    background: "#fff",
    width: "100%",
    boxSizing: "border-box",
  },
  delBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "#1592E6",
    padding: 4,
  },
  vacio: { fontSize: 13, color: "#9aa7b4", margin: "4px 0 12px" },
  resumenLinea: {
    background: "#f2f8ff",
    borderRadius: 8,
    padding: "10px 14px",
    display: "flex",
    justifyContent: "space-between",
    fontSize: 13,
    color: "#5b6b7b",
    marginTop: 4,
  },

  readonlyLabel: { fontSize: 12, color: "#8a97a5", marginBottom: 4 },
  readonlyVal: {
    border: "1px solid #e6ecf3",
    background: "#f4f6f9",
    borderRadius: 8,
    padding: "10px 12px",
    fontSize: 15,
    color: "#5b6b7b",
  },

  textarea: {
    border: "1px solid #e6ecf3",
    borderRadius: 10,
    padding: 14,
    fontSize: 14,
    minHeight: 90,
    resize: "vertical",
    outline: "none",
    background: "#fff",
    fontFamily: "inherit",
  },
  charCount: { textAlign: "right", fontSize: 12, color: "#9aa7b4", marginTop: -10 },

  right: {
    width: 380,
    background: "#fff",
    borderLeft: "1px solid #e6ecf3",
    display: "flex",
    flexDirection: "column",
  },
  rightTitle: { fontSize: 18, fontWeight: 600, color: "#2b3a4a", padding: "20px 24px 6px" },
  metaLine: { fontSize: 14, color: "#3b4a5a", margin: "6px 0" },
  sumRow: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 14,
    padding: "7px 0",
  },
  rightFooter: { marginTop: "auto", padding: 24, borderTop: "1px solid #eef2f6" },
  totalBox: {
    background: "#eaf4fd",
    borderRadius: 10,
    padding: "14px 18px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
    marginBottom: 12,
  },
  cobrarBtn: {
    width: "100%",
    marginTop: 14,
    padding: "14px",
    border: "none",
    borderRadius: 8,
    color: "#fff",
    fontSize: 16,
    fontWeight: 600,
  },
};
