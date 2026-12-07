import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import { useUsuarios } from "../../hooks/useUsuarios";

/* ────────────────────────────────────────────────────────────
   Helpers
──────────────────────────────────────────────────────────── */
const fmt = (n) =>
  Number(n || 0).toLocaleString("es-CO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtFecha = (str) => {
  if (!str) return "—";
  const d = new Date(str);
  return d.toLocaleDateString("es-CO", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
};

const fmtHora = (str) => {
  if (!str) return "";
  const d = new Date(str);
  return d.toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
};

const ESTADO_LABEL = {
  0: "Emitida",
  1: "Enviada",
  2: "Validada",
  3: "Pagada",
  4: "Borrador",
  5: "Anulada",
  6: "Vencida",
  7: "Pendiente",
  8: "Cancelada",
};

const FORMA_PAGO = { 1: "Contado", 2: "Crédito" };

const MEDIO_PAGO = {
  10: "Efectivo",
  20: "Cheque",
  42: "Transferencia bancaria",
  48: "Tarjeta crédito",
  49: "Tarjeta débito",
  ZZZ: "Otro",
};

const firstValue = (...values) =>
  values.find(
    (value) => value !== undefined && value !== null && String(value).trim() !== "",
  );

const joinParts = (parts, separator = " - ") =>
  parts.filter((part) => firstValue(part)).join(separator);

const getLocalUsuario = () => {
  try {
    return JSON.parse(localStorage.getItem("usuario") || "{}");
  } catch {
    return {};
  }
};

/* convierte número a letras (pesos colombianos) */
function numeroALetras(n) {
  const entero = Math.floor(Math.abs(n));
  const unidades = [
    "",
    "UN",
    "DOS",
    "TRES",
    "CUATRO",
    "CINCO",
    "SEIS",
    "SIETE",
    "OCHO",
    "NUEVE",
    "DIEZ",
    "ONCE",
    "DOCE",
    "TRECE",
    "CATORCE",
    "QUINCE",
    "DIECISÉIS",
    "DIECISIETE",
    "DIECIOCHO",
    "DIECINUEVE",
  ];
  const decenas = [
    "",
    "",
    "VEINTE",
    "TREINTA",
    "CUARENTA",
    "CINCUENTA",
    "SESENTA",
    "SETENTA",
    "OCHENTA",
    "NOVENTA",
  ];
  const centenas = [
    "",
    "CIENTO",
    "DOSCIENTOS",
    "TRESCIENTOS",
    "CUATROCIENTOS",
    "QUINIENTOS",
    "SEISCIENTOS",
    "SETECIENTOS",
    "OCHOCIENTOS",
    "NOVECIENTOS",
  ];

  const grupo = (num) => {
    if (num === 0) return "";
    if (num === 100) return "CIEN";
    const c = Math.floor(num / 100);
    const r = num % 100;
    const decena = Math.floor(r / 10);
    const unidad = r % 10;
    let txt = c ? centenas[c] + " " : "";
    if (r < 20) txt += unidades[r];
    else txt += decenas[decena] + (unidad ? " Y " + unidades[unidad] : "");
    return txt.trim();
  };

  if (entero === 0) return "CERO PESOS M/CTE";

  const millones = Math.floor(entero / 1_000_000);
  const miles = Math.floor((entero % 1_000_000) / 1_000);
  const resto = entero % 1_000;

  let res = "";
  if (millones)
    res += grupo(millones) + (millones === 1 ? " MILLÓN " : " MILLONES ");
  if (miles === 1) res += "MIL ";
  else if (miles) res += grupo(miles) + " MIL ";
  if (resto) res += grupo(resto);

  return res.trim() + " PESOS M/CTE";
}

/* ────────────────────────────────────────────────────────────
   Estilos
──────────────────────────────────────────────────────────── */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    background: #e8ecf0;
    font-family: 'Inter', Arial, sans-serif;
    font-size: 11px;
    color: #1a1a2e;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .toolbar {
    position: fixed; top: 0; left: 0; right: 0; z-index: 100;
    background: #1e2d5a;
    color: #fff;
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 24px;
    gap: 12px;
    box-shadow: 0 2px 8px rgba(0,0,0,.25);
  }
  .toolbar-left { display: flex; align-items: center; gap: 10px; }
  .toolbar-logo { font-size: 14px; font-weight: 700; letter-spacing: .5px; color: #fff; }
  .toolbar-badge {
    background: #3b82f6; color: #fff;
    font-size: 10px; font-weight: 600;
    padding: 2px 8px; border-radius: 10px;
  }
  .toolbar-right { display: flex; gap: 8px; }
  .btn-toolbar {
    display: flex; align-items: center; gap: 6px;
    background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.22);
    color: #fff; cursor: pointer; padding: 6px 14px;
    border-radius: 6px; font-size: 11px; font-weight: 500;
    transition: background .15s;
  }
  .btn-toolbar:hover { background: rgba(255,255,255,.22); }
  .btn-toolbar.primary { background: #3b82f6; border-color: #3b82f6; }
  .btn-toolbar.primary:hover { background: #2563eb; }

  .page-wrap {
    margin-top: 54px;
    padding: 28px 16px 48px;
    display: flex; flex-direction: column; align-items: center;
  }

  .sheet {
    background: #fff;
    width: 794px;
    min-height: 1123px;
    padding: 36px 44px 56px;
    box-shadow: 0 4px 24px rgba(0,0,0,.14);
    position: relative;
  }

  .doc-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
  .company-block { flex: 1; }
  .company-heading { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; color: #94a3b8; margin-bottom: 8px; }
  .company-main { display: flex; align-items: flex-start; gap: 12px; }
  .company-logo {
    width: 58px; height: 58px; flex: 0 0 58px;
    border: 1px solid #e2e8f0; border-radius: 6px;
    object-fit: contain; padding: 5px; background: #fff;
  }
  .company-logo-placeholder {
    width: 58px; height: 58px; flex: 0 0 58px;
    border-radius: 6px; background: #1e2d5a; color: #fff;
    display: flex; align-items: center; justify-content: center;
    font-size: 18px; font-weight: 700; letter-spacing: .4px;
  }
  .company-name { font-size: 16px; font-weight: 700; color: #1e2d5a; margin-bottom: 2px; }
  .company-nit { font-size: 11px; color: #64748b; margin-bottom: 8px; }
  .company-info { font-size: 10px; color: #475569; line-height: 1.6; }
  .regime-tags { margin-top: 6px; display: flex; flex-wrap: wrap; gap: 4px; }
  .regime-tag {
    font-size: 9px; font-weight: 500;
    background: #eff6ff; color: #1d4ed8;
    border: 1px solid #bfdbfe; border-radius: 3px;
    padding: 1px 6px;
  }

  .doc-title-block { text-align: right; min-width: 200px; }
  .doc-title { font-size: 13px; font-weight: 700; color: #1e2d5a; letter-spacing: .3px; margin-bottom: 4px; }
  .doc-numero { font-size: 18px; font-weight: 700; color: #1e3a8a; margin-bottom: 8px; }
  .doc-dates { font-size: 10px; color: #475569; line-height: 1.7; }
  .doc-dates span { font-weight: 600; color: #1e2d5a; }

  .estado-badge {
    display: inline-block;
    margin-top: 8px;
    font-size: 10px; font-weight: 600; padding: 3px 10px;
    border-radius: 4px; text-transform: uppercase; letter-spacing: .4px;
  }
  .estado-Pagada    { background:#dcfce7; color:#166534; border:1px solid #bbf7d0; }
  .estado-Pendiente { background:#fef3c7; color:#92400e; border:1px solid #fde68a; }
  .estado-Borrador  { background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; }
  .estado-Anulada   { background:#fee2e2; color:#991b1b; border:1px solid #fecaca; }
  .estado-default   { background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; }

  .divider { height: 1px; background: #e2e8f0; margin: 14px 0; }
  .divider-bold { height: 2px; background: #1e2d5a; margin: 14px 0; }

  .invoice-data-grid {
    display: grid; grid-template-columns: repeat(4, 1fr);
    border: 1px solid #e2e8f0; border-radius: 4px;
    overflow: hidden; margin-bottom: 18px;
  }
  .invoice-data-item { padding: 8px 10px; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; background: #fff; }
  .invoice-data-item:nth-child(4n) { border-right: none; }
  .invoice-data-item:nth-last-child(-n+4) { border-bottom: none; }
  .invoice-data-label { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .45px; color: #94a3b8; margin-bottom: 2px; }
  .invoice-data-value { font-size: 10px; color: #1e293b; font-weight: 600; line-height: 1.35; }

  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; margin-bottom: 18px; }
  .info-label { font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: .5px; color: #94a3b8; margin-bottom: 2px; }
  .info-value { font-size: 11px; color: #1e293b; font-weight: 500; line-height: 1.4; }
  .info-value.muted { color: #64748b; font-weight: 400; }

  .section-title {
    font-size: 9px; font-weight: 700; text-transform: uppercase;
    letter-spacing: .6px; color: #fff;
    background: #1e2d5a; padding: 5px 10px;
    margin-bottom: 0;
  }

  .items-table { width: 100%; border-collapse: collapse; font-size: 10px; }
  .items-table thead tr { background: #f8fafc; }
  .items-table th {
    padding: 6px 8px; text-align: right;
    font-size: 9px; font-weight: 600; text-transform: uppercase;
    letter-spacing: .4px; color: #64748b;
    border-bottom: 1px solid #e2e8f0;
  }
  .items-table th:first-child { text-align: left; width: 36px; }
  .items-table th:nth-child(2) { text-align: left; }
  .items-table td {
    padding: 7px 8px; vertical-align: top; text-align: right;
    border-bottom: 1px solid #f1f5f9; color: #1e293b;
  }
  .items-table td:first-child { text-align: center; color: #64748b; font-size: 10px; }
  .items-table td:nth-child(2) { text-align: left; }
  .items-table td .item-desc { font-weight: 500; color: #1e293b; }
  .items-table td .item-code { font-size: 9px; color: #94a3b8; margin-top: 1px; }
  .items-table tbody tr:last-child td { border-bottom: none; }
  .items-table tbody tr:hover { background: #f8fafc; }
  .items-table .tax-badge {
    display: inline-block; font-size: 8px; font-weight: 600;
    background: #eff6ff; color: #1d4ed8;
    border: 1px solid #bfdbfe; border-radius: 3px; padding: 0 4px;
  }

  .totals-section { display: flex; justify-content: flex-end; margin-top: 16px; }
  .totals-box { width: 260px; }
  .totals-row { display: flex; justify-content: space-between; align-items: center; padding: 4px 0; }
  .totals-row .lbl { color: #64748b; font-size: 10px; }
  .totals-row .val { font-size: 10px; font-weight: 500; color: #1e293b; }
  .totals-row.total-final {
    border-top: 2px solid #1e2d5a; margin-top: 4px; padding-top: 8px;
  }
  .totals-row.total-final .lbl { font-size: 12px; font-weight: 700; color: #1e2d5a; }
  .totals-row.total-final .val { font-size: 14px; font-weight: 700; color: #1e2d5a; }

  .valor-letras {
    margin-top: 16px;
    background: #f8fafc; border: 1px solid #e2e8f0;
    border-left: 3px solid #1e2d5a;
    padding: 8px 12px; border-radius: 4px;
    font-size: 10px; color: #475569;
  }
  .valor-letras strong { color: #1e2d5a; }

  .pago-grid { display: flex; gap: 24px; flex-wrap: wrap; margin-top: 4px; }
  .pago-item { font-size: 10px; color: #1e293b; }
  .pago-item span { color: #64748b; font-size: 9px; display: block; margin-bottom: 1px; }

  .dian-block {
    background: #f0f9ff; border: 1px solid #bae6fd;
    border-radius: 6px; padding: 10px 14px; margin-top: 16px;
    font-size: 10px; color: #0c4a6e;
  }
  .dian-block .dian-title { font-weight: 700; margin-bottom: 4px; font-size: 11px; }
  .dian-block .cufe-text { word-break: break-all; font-size: 9px; color: #0369a1; font-family: monospace; }

  .obs-block {
    margin-top: 16px; padding: 10px 12px;
    background: #fffbeb; border: 1px solid #fde68a; border-radius: 4px;
    font-size: 10px; color: #78350f; line-height: 1.5;
  }
  .obs-block strong { display: block; margin-bottom: 3px; font-size: 9px; text-transform: uppercase; letter-spacing: .4px; }

  .firmas { display: flex; justify-content: space-between; margin-top: 56px; gap: 40px; }
  .firma-box { flex: 1; text-align: center; }
  .firma-line { border-top: 1px solid #94a3b8; margin-bottom: 6px; }
  .firma-label { font-size: 9px; text-transform: uppercase; letter-spacing: .5px; color: #64748b; }
  .firma-name { font-size: 10px; font-weight: 600; color: #1e293b; margin-top: 2px; }

  .watermark {
    position: absolute; inset: 0; pointer-events: none;
    display: flex; align-items: center; justify-content: center;
    z-index: 10;
  }
  .watermark span {
    font-size: 80px; font-weight: 900; color: rgba(220,38,38,.08);
    transform: rotate(-30deg); letter-spacing: 4px; user-select: none;
  }

  .center-msg {
    display: flex; flex-direction: column; align-items: center;
    justify-content: center; height: 60vh; gap: 12px; color: #475569;
  }
  .spinner {
    width: 36px; height: 36px;
    border: 3px solid #e2e8f0; border-top-color: #3b82f6;
    border-radius: 50%; animation: spin .7s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  @media print {
    .toolbar { display: none !important; }
    .page-wrap { margin-top: 0; padding: 0; background: none; }
    .sheet { box-shadow: none; width: 100%; min-height: auto; }
    body { background: #fff; }
  }
`;

/* ────────────────────────────────────────────────────────────
   Componente principal
──────────────────────────────────────────────────────────── */
export default function FacturaDocumento() {
  const { id } = useParams();
  const [factura, setFactura] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const sheetRef = useRef(null);
  const { data: usuarioData, isLoading: loadingUsuario } = useUsuarios();

  useEffect(() => {
    if (!id) return;

    axiosClient
      .get(`/Facturas/${id}`)
      .then((res) => {
        const responseData = res?.data?.data ?? res?.data ?? res;
        const data = Array.isArray(responseData) ? responseData[0] : responseData;
        if (!data || typeof data !== "object") {
          throw new Error("La factura no tiene datos disponibles");
        }
        setFactura(data);
      })
      .catch((err) => {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Error al cargar factura",
        );
      })
      .finally(() => setLoading(false));
  }, [id]);

  const imprimir = () => window.print();

  const descargarPDF = async () => {
    window.print();
  };

  const empresa = () => {
    const u = getLocalUsuario();
    const negocio = usuarioData?.negocio || u?.negocio || {};
    const usuario = usuarioData?.usuario || u || {};
    const nit = firstValue(
      negocio.nit,
      usuario.nitNegocio,
      usuarioData?.negocioNit,
      u.nitNegocio,
      u.nitEmpresa,
      u.nit,
    );
    const dv = firstValue(negocio.dvNit, usuario.dvNitNegocio, u.dvNitNegocio, u.dvNit);
    const nombre = firstValue(
      negocio.nombreNegocio,
      usuario.nombreNegocio,
      usuarioData?.nombreNegocio,
      u.nombreNegocio,
      u.nombreEmpresa,
      u.razonSocial,
      "Empresa",
    );

    return {
      nombre,
      iniciales: nombre
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase(),
      nit: nit ? `${nit}${dv ? `-${dv}` : ""}` : "—",
      direccion: firstValue(
        negocio.direccion,
        usuario.direccionNegocio,
        u.direccionNegocio,
        u.direccion,
        "—",
      ),
      ciudad: joinParts([
        firstValue(negocio.ciudad, usuario.ciudadNegocio, u.ciudadNegocio, u.ciudad),
        firstValue(
          negocio.departamento,
          usuario.departamentoNegocio,
          u.departamentoNegocio,
          u.departamento,
        ),
        "Colombia",
      ]),
      telefono: firstValue(
        negocio.telefono,
        usuario.telefonoNegocio,
        usuario.telefono,
        u.telefonoNegocio,
        u.telefono,
      ),
      email: firstValue(
        negocio.correo,
        usuario.correoNegocio,
        usuario.correo,
        u.correoNegocio,
        u.email,
        u.correo,
      ),
      regimenFiscal: firstValue(negocio.regimenFiscal, usuario.regimenFiscal, u.regimenFiscal),
      responsableIVA: firstValue(
        negocio.responsableIVA,
        usuario.responsableIVA,
        u.responsableIVA,
      ),
      logo: firstValue(negocio.logoNegocio, usuario.logoNegocio, u.logoNegocio),
      prefijoAutorizadoDIAN: firstValue(
        negocio.prefijoAutorizadoDIAN,
        usuario.prefijoAutorizadoDIAN,
        u.prefijoAutorizadoDIAN,
        "",
      ),
    };
  };

  const emp = empresa();

  const nombreCliente = (c) => {
    if (!c) return "—";
    return [
      c.nombre ?? c.Nombre,
      c.apellido ?? c.Apellido,
      c.razonSocial ?? c.RazonSocial,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();
  };

  const estadoLabel = (f) => {
    const estado = f?.estado ?? f?.Estado;
    if (typeof estado === "number") return ESTADO_LABEL[estado] ?? "—";
    return estado ?? "—";
  };

  const estadoClass = (f) => {
    const lbl = estadoLabel(f);
    const map = {
      Pagada: "estado-Pagada",
      Pendiente: "estado-Pendiente",
      Borrador: "estado-Borrador",
      Anulada: "estado-Anulada",
    };
    return map[lbl] || "estado-default";
  };

  const comprobante = (f) => {
    const prefijo = f?.prefijo ?? f?.Prefijo;
    const numeroFactura = f?.numeroFactura ?? f?.NumeroFactura;
    const idFactura = f?.id ?? f?.Id;

    if (prefijo && numeroFactura) return `${prefijo}${numeroFactura}`;
    if (numeroFactura) return numeroFactura;
    return `FV-${idFactura}`;
  };

  if (loading || loadingUsuario)
    return (
      <>
        <style>{CSS}</style>
        <div className="center-msg">
          <div className="spinner" />
          <p>Cargando factura…</p>
        </div>
      </>
    );

  if (error || !factura)
    return (
      <>
        <style>{CSS}</style>
        <div className="center-msg">
          <p style={{ color: "#dc2626", fontWeight: 600 }}>
            {error || "Factura no encontrada"}
          </p>
          <button className="btn-toolbar" onClick={() => window.close()}>
            Cerrar
          </button>
        </div>
      </>
    );

  const cliente = factura.cliente || factura.Cliente || null;

  const det =
    factura.detallesFactura ||
    factura.detalleFacturas ||
    factura.DetalleFacturas ||
    factura.detalles ||
    factura.items ||
    factura.detalle ||
    [];

  const totales = {
    subtotal: factura.subtotal ?? factura.Subtotal ?? 0,
    totalDescuentos: factura.totalDescuentos ?? factura.TotalDescuentos ?? 0,
    totalIVA: factura.totalIVA ?? factura.TotalIVA ?? 0,
    totalINC: factura.totalINC ?? factura.TotalINC ?? 0,
    totalICA: factura.totalICA ?? factura.TotalICA ?? 0,
    totalRetenciones: factura.totalRetenciones ?? factura.TotalRetenciones ?? 0,
    totalFactura: factura.totalFactura ?? factura.TotalFactura ?? 0,
  };

  const fechaEmision = factura.fechaEmision ?? factura.FechaEmision;
  const fechaVencimiento = factura.fechaVencimiento ?? factura.FechaVencimiento;
  const horaEmision = factura.horaEmision ?? factura.HoraEmision;
  const formaPago = factura.formaPago ?? factura.FormaPago;
  const medioPago = factura.medioPago ?? factura.MedioPago;
  const formasPago = factura.formasPago ?? factura.FormasPago ?? [];
  const cufe = factura.cufe ?? factura.Cufe;
  const numeroAutorizacion =
    factura.numeroAutorizacion ?? factura.NumeroAutorizacion;
  const resolucionDIAN =
    factura.resolucionDIAN ?? factura.ResolucionDIAN ?? numeroAutorizacion;
  const tipoFactura =
    factura.tipoFactura ?? factura.TipoFactura ?? "Factura electrónica de venta";
  const observaciones = factura.observaciones ?? factura.Observaciones;
  const moneda = factura.moneda ?? factura.Moneda ?? "COP";
  const facturaData = [
    ["Tipo", tipoFactura],
    ["Número", comprobante(factura)],
    ["Estado", estadoLabel(factura)],
    ["Moneda", moneda],
    ["Fecha emisión", fmtFecha(fechaEmision)],
    ["Hora emisión", horaEmision || fmtHora(fechaEmision) || "—"],
    ["Vencimiento", fmtFecha(fechaVencimiento)],
    ["Forma de pago", FORMA_PAGO[formaPago] || formaPago || "—"],
  ];

  const esAnulada = estadoLabel(factura) === "Anulada";

  return (
    <>
      <style>{CSS}</style>

      <div className="toolbar">
        <div className="toolbar-left">
          <span className="toolbar-logo">FactCloud</span>
          <span className="toolbar-badge">Factura Electrónica</span>
        </div>
        <div className="toolbar-right">
          <button className="btn-toolbar" onClick={() => window.close()}>
            ✕ Cerrar
          </button>
          <button className="btn-toolbar" onClick={imprimir}>
            🖨 Imprimir
          </button>
          <button className="btn-toolbar primary" onClick={descargarPDF}>
            ⬇ Descargar PDF
          </button>
        </div>
      </div>

      <div className="page-wrap">
        <div className="sheet" ref={sheetRef}>
          {esAnulada && (
            <div className="watermark">
              <span>ANULADA</span>
            </div>
          )}

          <div className="doc-header">
            <div className="company-block">
              <div className="company-heading">Información de la empresa</div>
              <div className="company-main">
                {emp.logo ? (
                  <img className="company-logo" src={emp.logo} alt={emp.nombre} />
                ) : (
                  <div className="company-logo-placeholder">
                    {emp.iniciales || "FC"}
                  </div>
                )}
                <div>
                  <div className="company-name">{emp.nombre}</div>
                  <div className="company-nit">NIT: {emp.nit}</div>
                  <div className="company-info">
                    {emp.direccion && (
                      <div>
                        {emp.direccion}
                        {emp.ciudad ? ` — ${emp.ciudad}` : ""}
                      </div>
                    )}
                    {emp.telefono && <div>Tel: {emp.telefono}</div>}
                    {emp.email && <div>{emp.email}</div>}
                  </div>
                  <div className="regime-tags">
                    {emp.regimenFiscal && (
                      <span className="regime-tag">{emp.regimenFiscal}</span>
                    )}
                    {emp.responsableIVA !== undefined && (
                      <span className="regime-tag">
                        {emp.responsableIVA
                          ? "Responsable de IVA"
                          : "No responsable de IVA"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="doc-title-block">
              <div className="doc-title">FACTURA ELECTRÓNICA DE VENTA</div>
              <div className="doc-numero">{comprobante(factura)}</div>
              <div className="doc-dates">
                Generación <span>{fmtFecha(fechaEmision)}</span>{" "}
                {fmtHora(fechaEmision)}
                <br />
                Expedición <span>{fmtFecha(fechaEmision)}</span>
                {fechaVencimiento && (
                  <>
                    <br />
                    Vencimiento <span>{fmtFecha(fechaVencimiento)}</span>
                  </>
                )}
              </div>
              <div>
                <span className={`estado-badge ${estadoClass(factura)}`}>
                  {estadoLabel(factura)}
                </span>
              </div>
            </div>
          </div>

          <div className="divider-bold" />

          <div className="section-title">Datos de la factura</div>
          <div className="invoice-data-grid">
            {facturaData.map(([label, value]) => (
              <div className="invoice-data-item" key={label}>
                <div className="invoice-data-label">{label}</div>
                <div className="invoice-data-value">{value || "—"}</div>
              </div>
            ))}
          </div>

          <div className="section-title">Datos del cliente</div>
          <div className="info-grid">
            <div className="info-block">
              <div className="info-label">Cliente</div>
              <div className="info-value">{nombreCliente(cliente)}</div>
            </div>

            <div className="info-block">
              <div className="info-label">NIT / Identificación</div>
              <div className="info-value">
                {cliente?.numeroIdentificacion ||
                  cliente?.NumeroIdentificacion ||
                  cliente?.nit ||
                  cliente?.Nit ||
                  "—"}
              </div>
            </div>

            <div className="info-block">
              <div className="info-label">Dirección</div>
              <div className="info-value muted">
                {cliente?.direccion || cliente?.Direccion || "—"}
              </div>
            </div>

            <div className="info-block">
              <div className="info-label">Ciudad</div>
              <div className="info-value muted">
                {[
                  cliente?.municipio ?? cliente?.Municipio,
                  cliente?.departamento ?? cliente?.Departamento,
                  "COLOMBIA",
                ]
                  .filter(Boolean)
                  .join(" — ")}
              </div>
            </div>

            {(cliente?.email ||
              cliente?.Email ||
              cliente?.correo ||
              cliente?.Correo) && (
              <div className="info-block">
                <div className="info-label">Correo</div>
                <div className="info-value muted">
                  {cliente?.email ||
                    cliente?.Email ||
                    cliente?.correo ||
                    cliente?.Correo}
                </div>
              </div>
            )}

            {(cliente?.telefono || cliente?.Telefono) && (
              <div className="info-block">
                <div className="info-label">Teléfono</div>
                <div className="info-value muted">
                  {cliente?.telefono || cliente?.Telefono}
                </div>
              </div>
            )}
          </div>

          <div className="divider" />

          <div className="section-title">Detalle de productos / servicios</div>
          <table className="items-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Descripción</th>
                <th>Unid</th>
                <th>Cant</th>
                <th>V. Unit</th>
                <th>Desc.</th>
                <th>IVA</th>
                <th>Valor Total</th>
              </tr>
            </thead>
            <tbody>
              {det.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    style={{
                      textAlign: "center",
                      color: "#94a3b8",
                      padding: "20px",
                    }}
                  >
                    Sin detalles registrados
                  </td>
                </tr>
              ) : (
                det.map((item, i) => {
                  const descripcion = item.descripcion ?? item.Descripcion;
                  const codigoInterno =
                    item.codigoInterno ?? item.CodigoInterno;
                  const unidadMedida = item.unidadMedida ?? item.UnidadMedida;
                  const cantidad = item.cantidad ?? item.Cantidad;
                  const precioUnitario =
                    item.precioUnitario ?? item.PrecioUnitario;
                  const porcentajeDescuento =
                    item.porcentajeDescuento ?? item.PorcentajeDescuento ?? 0;
                  const totalLinea = item.totalLinea ?? item.TotalLinea;

                  const tarifaIVAPlano =
                    item.tarifaIVA ??
                    item.TarifaIVA ??
                    item.impuestos?.find(
                      (x) => (x.codigoDIAN ?? x.CodigoDIAN) === "01",
                    )?.tarifa ??
                    item.Impuestos?.find(
                      (x) => (x.codigoDIAN ?? x.CodigoDIAN) === "01",
                    )?.tarifa ??
                    0;

                  return (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>
                        <div className="item-desc">{descripcion || "—"}</div>
                        {codigoInterno && (
                          <div className="item-code">Cód: {codigoInterno}</div>
                        )}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        {unidadMedida || "UN"}
                      </td>
                      <td>{Number(cantidad || 0).toLocaleString("es-CO")}</td>
                      <td>{fmt(precioUnitario)}</td>
                      <td>
                        {porcentajeDescuento > 0
                          ? `${porcentajeDescuento}%`
                          : "—"}
                      </td>
                      <td>
                        {tarifaIVAPlano > 0 && (
                          <span className="tax-badge">{tarifaIVAPlano}%</span>
                        )}
                      </td>
                      <td style={{ fontWeight: 600 }}>{fmt(totalLinea)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          <div className="totals-section">
            <div className="totals-box">
              <div className="totals-row">
                <span className="lbl">Total Bruto</span>
                <span className="val">$ {fmt(totales.subtotal)}</span>
              </div>

              {totales.totalDescuentos > 0 && (
                <div className="totals-row">
                  <span className="lbl">Descuentos</span>
                  <span className="val" style={{ color: "#dc2626" }}>
                    – $ {fmt(totales.totalDescuentos)}
                  </span>
                </div>
              )}

              {totales.totalIVA > 0 && (
                <div className="totals-row">
                  <span className="lbl">IVA</span>
                  <span className="val">$ {fmt(totales.totalIVA)}</span>
                </div>
              )}

              {totales.totalINC > 0 && (
                <div className="totals-row">
                  <span className="lbl">INC</span>
                  <span className="val">$ {fmt(totales.totalINC)}</span>
                </div>
              )}

              {totales.totalICA > 0 && (
                <div className="totals-row">
                  <span className="lbl">ICA</span>
                  <span className="val">$ {fmt(totales.totalICA)}</span>
                </div>
              )}

              {totales.totalRetenciones > 0 && (
                <div className="totals-row">
                  <span className="lbl">Retenciones</span>
                  <span className="val" style={{ color: "#dc2626" }}>
                    – $ {fmt(totales.totalRetenciones)}
                  </span>
                </div>
              )}

              <div className="totals-row total-final">
                <span className="lbl">Total a Pagar</span>
                <span className="val">$ {fmt(totales.totalFactura)} COP</span>
              </div>
            </div>
          </div>

          <div className="valor-letras">
            <strong>Valor en letras:</strong>{" "}
            {numeroALetras(totales.totalFactura)}
          </div>

          <div className="divider" style={{ marginTop: 16 }} />

          <div className="section-title" style={{ marginTop: 12 }}>
            Condición de pago
          </div>
          <div className="pago-grid" style={{ marginTop: 8 }}>
            <div className="pago-item">
              <span>Forma de pago</span>
              {FORMA_PAGO[formaPago] || formaPago || "—"}
            </div>
            <div className="pago-item">
              <span>Medio de pago</span>
              {MEDIO_PAGO[medioPago] || medioPago || "—"}
            </div>

            {formasPago
              ?.filter((f) => f.metodoPagoCodigo || f.MetodoPagoCodigo)
              .map((fp, i) => {
                const metodo = fp.metodoPagoCodigo ?? fp.MetodoPagoCodigo;
                const valor = fp.valor ?? fp.Valor;
                return (
                  <div key={i} className="pago-item">
                    <span>{MEDIO_PAGO[metodo] || metodo}</span>$ {fmt(valor)}
                  </div>
                );
              })}
          </div>

          {(cufe || numeroAutorizacion) && (
            <div className="dian-block">
              <div className="dian-title">🔒 Validado por la DIAN</div>
              {cufe && (
                <>
                  <div style={{ marginBottom: 2, fontWeight: 600 }}>CUFE:</div>
                  <div className="cufe-text">{cufe}</div>
                </>
              )}
              {numeroAutorizacion && (
                <div style={{ marginTop: 4 }}>
                  N° Autorización: <strong>{numeroAutorizacion}</strong>
                </div>
              )}
            </div>
          )}

          {observaciones && (
            <div className="obs-block">
              <strong>Observaciones</strong>
              {observaciones}
            </div>
          )}

          <div className="firmas">
            <div className="firma-box">
              <div className="firma-line" />
              <div className="firma-label">Firma Elaborado por</div>
              <div className="firma-name">ADMINISTRADOR</div>
            </div>
            <div className="firma-box">
              <div className="firma-line" />
              <div className="firma-label">Firma Recibido</div>
              <div className="firma-name">&nbsp;</div>
            </div>
          </div>

          <div className="divider" style={{ marginTop: 24 }} />
          <div
            style={{
              textAlign: "center",
              fontSize: 9,
              color: "#94a3b8",
              marginTop: 8,
            }}
          >
            Elaborado, impreso y enviado electrónicamente por FactCloud SAS
            &nbsp;·&nbsp; Moneda: {moneda}
            &nbsp;·&nbsp; {fmtFecha(fechaEmision)}
          </div>
        </div>
      </div>
    </>
  );
}
