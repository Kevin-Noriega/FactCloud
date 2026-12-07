// ─────────────────────────────────────────────────────────────────────────
// HabilitacionDian.jsx
// Pantalla de selección de tipo de documento electrónico a habilitar.
// Cada tarjeta navega al wizard de 6 pasos correspondiente (FEV o DSE),
// que comparte el mismo flujo Factus parametrizado por tipo.
// ─────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useCallback } from "react";
import {
  InfoCircle,
  CheckCircleFill,
  ClockFill,
  FileEarmarkText,
  Building,
  ArrowRight,
  XLg,
} from "react-bootstrap-icons";
import axiosClient from "../../../api/axiosClient";
import "./Habilitaciones.css";
import { useNavigate } from "react-router-dom";

const BadgeEstado = ({ estado }) => {
  if (estado === "completado")
    return (
      <span className="hab-badge hab-badge-ok">
        <CheckCircleFill size={11} /> Habilitado
      </span>
    );
  if (estado === "en_proceso")
    return (
      <span className="hab-badge hab-badge-proceso">
        <ClockFill size={11} /> En proceso
      </span>
    );
  return <span className="hab-badge hab-badge-pendiente">Pendiente</span>;
};

// Deriva el estado de la tarjeta a partir de la respuesta de /estado.
function derivarEstado(data) {
  if (!data || !data.tieneNegocio) return "pendiente";
  if (data.habilitacionCompleta) return "completado";
  if (data.tieneResolucion || data.tieneCertificado || data.tieneTestSet)
    return "en_proceso";
  return "pendiente";
}

export default function HabilitacionDian() {
  const navigate = useNavigate();
  const [estadoFEV, setEstadoFEV] = useState("pendiente");
  const [estadoDSE, setEstadoDSE] = useState("pendiente");
  const [exito, setExito] = useState("");

  const cargarEstados = useCallback(async () => {
    // Ambos tipos comparten los pasos 1-3; se consultan por separado para
    // reflejar el avance real de cada documento.
    const [fev, dse] = await Promise.allSettled([
      axiosClient.get("/Habilitacion/estado"),
      axiosClient.get("/Habilitacion/estado?tipo=dse"),
    ]);
    if (fev.status === "fulfilled") setEstadoFEV(derivarEstado(fev.value.data));
    if (dse.status === "fulfilled") setEstadoDSE(derivarEstado(dse.value.data));
  }, []);

  useEffect(() => {
    cargarEstados();
  }, [cargarEstados]);

  // Texto del botón según el estado de habilitación.
  const textoBoton = (estado) =>
    estado === "completado"
      ? "Ver / Editar"
      : estado === "en_proceso"
        ? "Continuar"
        : "Configurar";

  const documentos = [
    {
      key: "fev",
      icono: <FileEarmarkText size={34} className="hab-card-icon" />,
      titulo: "Facturación electrónica de venta",
      descripcion:
        "Emite facturas electrónicas de venta directamente desde tu aplicación con validación previa ante la DIAN.",
      estado: estadoFEV,
      ruta: "/habilitacion-dian/factura-electronica",
    },
    {
      key: "dse",
      icono: <Building size={34} className="hab-card-icon" />,
      titulo: "Documento soporte electrónico",
      descripcion:
        "Registra transacciones electrónicas para compras a sujetos no obligados a facturar.",
      estado: estadoDSE,
      ruta: "/habilitacion-dian/documento-soporte",
    },
  ];

  return (
    <div className="hab-wrapper">
      <h5 className="hab-titulo">Configuración de documentos electrónicos</h5>
      <p className="hab-subtitulo">
        Para iniciar a facturar electrónicamente debes realizar el proceso de
        habilitación de tus documentos. Selecciona el que se ajuste a tus
        necesidades.
      </p>

      {/* Alerta éxito global */}
      {exito && (
        <div className="hab-alert hab-alert-ok">
          <CheckCircleFill size={15} /> {exito}
          <button className="hab-alert-close" onClick={() => setExito("")}>
            <XLg size={12} />
          </button>
        </div>
      )}

      {/* Banner informativo */}
      <div className="hab-info-box">
        <InfoCircle size={20} className="hab-info-icon" />
        <div>
          <strong>
            Recuerda que debes tener a la mano los siguientes datos:
          </strong>
          <ol className="hab-info-list">
            <li>
              Datos del RUT (Registro único tributario) y del representante
              legal.
            </li>
            <li>
              Acceso a tu cuenta de la DIAN en{" "}
              <a
                href="https://muisca.dian.gov.co"
                target="_blank"
                rel="noreferrer"
              >
                muisca.dian.gov.co
              </a>
              .
            </li>
            <li>Identificador del set de pruebas ante la DIAN.</li>
          </ol>
        </div>
      </div>

      {/* Cards */}
      <div className="hab-cards">
        {documentos.map((doc) => (
          <div className="hab-card" key={doc.key}>
            <div className="hab-card-icon-wrap">{doc.icono}</div>
            <div className="hab-card-body">
              <div className="hab-card-header-row">
                <h6 className="hab-card-titulo">{doc.titulo}</h6>
                <BadgeEstado estado={doc.estado} />
              </div>
              <p className="hab-card-desc">{doc.descripcion}</p>
              <div className="hab-card-actions">
                <a
                  className="hab-link-ayuda"
                  href="https://www.dian.gov.co"
                  target="_blank"
                  rel="noreferrer"
                >
                  ¿Necesitas Ayuda?
                </a>
                <button
                  className="hab-btn-continuar"
                  onClick={() => navigate(doc.ruta)}
                >
                  {textoBoton(doc.estado)} <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
