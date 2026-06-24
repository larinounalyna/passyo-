import React from "react";
import "./ResourceManagementTable.css";

// ── MOCK EQUIPMENT ─────────────────────────────────────────────────────────
const MOCK_ROWS = [
  {
    item: "Grue à tour Liebherr 280 EC-H",
    po: "EQ-001",
    supplier: { name: "Fleet Dept — Internal", initials: "FD" },
    qty: "1 Unit",
    status: "ON SITE",       statusType: "success",
    pipeline: { maint: 100, insp: 100, deploy: 100 },
    eta: { headline: "Active", sub: "Checked: 15 Jun 2026" },
  },
  {
    item: "Pompe à béton Schwing S42SX",
    po: "EQ-002",
    supplier: { name: "STP Algérie", initials: "ST" },
    qty: "1 Unit",
    status: "ON SITE",       statusType: "success",
    pipeline: { maint: 100, insp: 100, deploy: 100 },
    eta: { headline: "Active", sub: "Ready for dispatch" },
  },
  {
    item: "Échafaudage modulaire Layher",
    po: "EQ-003",
    supplier: { name: "Fleet Dept — Internal", initials: "FD" },
    qty: "5 Sets",
    status: "MAINTENANCE",   statusType: "neutral",
    pipeline: { maint: 45, insp: 100, deploy: 0 },
    eta: { headline: "Pending", sub: "Révision en cours — retour J+3" },
  },
  {
    item: "Générateur Caterpillar 350 kVA",
    po: "EQ-004",
    supplier: { name: "CAT Algérie", initials: "CA" },
    qty: "2 Units",
    status: "ON SITE",       statusType: "success",
    pipeline: { maint: 100, insp: 100, deploy: 100 },
    eta: { headline: "Active", sub: "Checked: 18 Jun 2026" },
  },
  {
    item: "Pelle hydraulique Komatsu PC210",
    po: "EQ-005",
    supplier: { name: "Fleet Dept — Internal", initials: "FD" },
    qty: "1 Unit",
    status: "IN TRANSIT",    statusType: "info",
    pipeline: { maint: 100, insp: 100, deploy: 0 },
    eta: { headline: "Pending", sub: "ETA: 27 Jun 2026" },
  },
];

const pipelines = (row) => [
  { label: "Maint",  val: row.pipeline.maint },
  { label: "Insp",   val: row.pipeline.insp },
  { label: "Deploy", val: row.pipeline.deploy },
];

export default function ResourceManagementTable() {
  return (
    <div className="res-table-box">
      <div className="res-table-header">
        <div>
          <div className="res-table-title">Equipment &amp; Resources Tracking</div>
          <div className="res-table-sub">Status &amp; deployment overview</div>
        </div>
        <button className="btn btn-primary" style={{ height: 32, fontSize: 12 }}>
          + Add resource
        </button>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table className="res-table">
          <thead>
            <tr>
              <th>Equipment / ID</th>
              <th>Supplier</th>
              <th>Qty</th>
              <th>Status</th>
              <th>Pipeline</th>
              <th>Availability / ETA</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_ROWS.map((row, i) => (
              <tr key={i}>
                <td>
                  <div className="res-item-name">{row.item}</div>
                  <div className="res-item-po">{row.po}</div>
                </td>
                <td>
                  <div className="res-supplier">
                    <div className="supplier-avatar">{row.supplier.initials}</div>
                    <span className="supplier-name">{row.supplier.name}</span>
                  </div>
                </td>
                <td>{row.qty}</td>
                <td>
                  <span className={`res-status-pill ${row.statusType}`}>{row.status}</span>
                </td>
                <td>
                  <div className="pipeline-wrap">
                    {pipelines(row).map(({ label, val }) => (
                      <div key={label} className="pipeline-row">
                        <span className="pipeline-label">{label}</span>
                        <div className="pipeline-track">
                          <div className={`pipeline-fill ${val === 100 ? "complete" : val === 0 ? "zero" : ""}`} style={{ width: `${val}%` }} />
                        </div>
                        <span className="pipeline-pct">{val}%</span>
                      </div>
                    ))}
                  </div>
                </td>
                <td>
                  <div className="eta-headline">{row.eta.headline}</div>
                  <div className="eta-sub">{row.eta.sub}</div>
                </td>
                <td>
                  <button className="res-action-btn">VIEW LOGS</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
