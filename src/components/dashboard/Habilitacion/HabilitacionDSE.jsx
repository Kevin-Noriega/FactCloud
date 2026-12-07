// ─────────────────────────────────────────────────────────────────────────
// HabilitacionDSE.jsx
// Habilitación del Documento Soporte Electrónico (DSE, documento Factus 24).
// Reutiliza EXACTAMENTE el mismo wizard de 6 pasos que la Factura Electrónica,
// parametrizado por tipo. Todo el proceso Factus (resolución, rango, prefijos,
// sincronización) es idéntico; solo cambia el código de documento (21 → 24).
// ─────────────────────────────────────────────────────────────────────────
import HabilitacionFacturacionFE from "./HabilitacionFacturacionFE";

export default function HabilitacionDSE() {
  return <HabilitacionFacturacionFE tipo="DSE" />;
}
