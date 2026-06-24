import React from "react";
import "./MaterialTable.css";

// ── MOCK MATERIALS ─────────────────────────────────────────────────────────
const MOCK_ROWS = [
  {
    item: "Béton B30 — Grade 80",
    po: "RES-001",
    supplier: { name: "SCREG Algérie", initials: "SA" },
    qty: "62 m³",
    status: "ON SITE",       statusType: "success",
    pipeline: { fab: 100, ship: 100, site: 100 },
    eta: { headline: "Delivered", sub: "Restocked: 18 Jun 2026" },
  },
  {
    item: "Acier HA Ø16 — Grade S500",
    po: "RES-002",
    supplier: { name: "IMETAL Annaba", initials: "IM" },
    qty: "18.5 T",
    status: "IN TRANSIT",    statusType: "info",
    pipeline: { fab: 100, ship: 65, site: 0 },
    eta: { headline: "ETA: 26 Jun", sub: "Shipped from Annaba depot" },
  },
  {
    item: "Panneaux Coffrages Métalliques",
    po: "RES-003",
    supplier: { name: "Doka Algérie", initials: "DA" },
    qty: "210 U",
    status: "DELAYED",       statusType: "danger",
    pipeline: { fab: 100, ship: 30, site: 0 },
    eta: { headline: "Delayed", sub: "New ETA: 02 Jul 2026" },
  },
  {
    item: "Carburant Diesel 50ppm",
    po: "RES-004",
    supplier: { name: "Naftal SPA", initials: "NF" },
    qty: "1 400 L",
    status: "ON SITE",       statusType: "success",
    pipeline: { fab: 100, ship: 100, site: 100 },
    eta: { headline: "Delivered", sub: "Restocked: 20 Jun 2026" },
  },
  {
    item: "Briques Creuses 12×25×30",
    po: "RES-005",
    supplier: { name: "ERCE Blida", initials: "EB" },
    qty: "4 800 U",
    status: "IN TRANSIT",    statusType: "info",
    pipeline: { fab: 100, ship: 50, site: 0 },
    eta: { headline: "ETA: 28 Jun", sub: "En transit depuis Blida" },
  },
];

export default function MaterialTable() {
  return (
    <div className="material-table-container">
      <div className="table-header">
        <div className="table-title">Materials Tracking</div>
        <div className="table-subtitle">Live inventory &amp; supply status</div>
      </div>

      <table className="material-table">
        <thead>
          <tr>
            <th>ITEM NAME / ID</th>
            <th>SUPPLIER</th>
            <th>QTY</th>
            <th>STATUS &amp; PIPELINE</th>
            <th>TRACKING / ETA</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {MOCK_ROWS.map((row, index) => (
            <tr key={index}>
              <td>
                <div className="item-info">
                  <div className="item-name">{row.item}</div>
                  <div className="item-id">{row.po}</div>
                </div>
              </td>
              <td>
                <div className="supplier-info">
                  <div className="supplier-avatar">{row.supplier.initials}</div>
                  <div className="supplier-name">{row.supplier.name}</div>
                </div>
              </td>
              <td><div className="qty">{row.qty}</div></td>
              <td>
                <span className={`status ${row.statusType}`}>{row.status}</span>
                <div className="pipeline">
                  {[["FAB", row.pipeline.fab, "warn"], ["SHIP", row.pipeline.ship, "info"], ["SITE", row.pipeline.site, "success"]].map(([label, val, cls]) => (
                    <div key={label} className="pipeline-item">
                      <span className="pipeline-label">{label}</span>
                      <div className="pipeline-bar">
                        <div className={`pipeline-fill ${cls}`} style={{ width: `${val}%` }} />
                      </div>
                      <span className="pipeline-value">{val}%</span>
                    </div>
                  ))}
                </div>
              </td>
              <td>
                <div className="eta-info">
                  <div className="eta-main">{row.eta.headline}</div>
                  <div className="eta-sub">{row.eta.sub}</div>
                </div>
              </td>
              <td><button className="action-btn">VIEW DETAILS</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
