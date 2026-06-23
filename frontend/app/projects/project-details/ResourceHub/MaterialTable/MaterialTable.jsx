import React, { useState, useEffect, useCallback } from "react";
import "./MaterialTable.css";
import { apiRequest } from "@/lib/api/client";

export default function MaterialTable() {
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMaterials = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiRequest("/resources/");
      const materials = data.filter(
        (r) => r.type === "material" || r.type === "raw_material"
      );

      const mapped = materials.map((m) => {
        const statusRaw = (m.status || "").toUpperCase();
        const isAvailable = statusRaw === "AVAILABLE" || statusRaw === "ON_SITE";
        const isOrdered = statusRaw === "ORDERED" || statusRaw === "IN_TRANSIT";
        return {
          item: m.name,
          po: `RES-${m.id}`,
          supplier: {
            name: m.supply_for || "Internal Store",
            initials: (m.supply_for || "IS").slice(0, 2).toUpperCase(),
          },
          qty: `${m.available ?? m.total ?? 0} / ${m.total ?? 0}`,
          status: isAvailable ? "ON SITE" : isOrdered ? "IN TRANSIT" : "DELAYED",
          statusType: isAvailable ? "success" : isOrdered ? "info" : "danger",
          pipeline: {
            fab: isAvailable ? 100 : isOrdered ? 60 : 20,
            ship: isAvailable ? 100 : isOrdered ? 40 : 0,
            site: isAvailable ? 100 : 0,
          },
          eta: {
            headline: isAvailable ? "Delivered" : "Pending",
            sub: m.note || "Awaiting update",
          },
          action: "VIEW DETAILS",
        };
      });
      setRows(mapped);
    } catch (err) {
      console.error("Failed to fetch materials:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  return (
    <div className="material-table-container">
      <div className="table-header">
        <div className="table-title">Materials Tracking</div>
        <div className="table-subtitle">Live inventory & supply status</div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <table className="material-table">
          <thead>
            <tr>
              <th>ITEM NAME / ID</th>
              <th>SUPPLY FOR</th>
              <th>QTY (avail / total)</th>
              <th>STATUS & PIPELINE</th>
              <th>TRACKING / ETA</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row, index) => (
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

                <td>
                  <div className="qty">{row.qty}</div>
                </td>

                <td>
                  <span className={`status ${row.statusType}`}>{row.status}</span>
                  <div className="pipeline">
                    <div className="pipeline-item">
                      <span className="pipeline-label">FAB</span>
                      <div className="pipeline-bar">
                        <div className="pipeline-fill warn" style={{ width: `${row.pipeline.fab}%` }} />
                      </div>
                      <span className="pipeline-value">{row.pipeline.fab}%</span>
                    </div>
                    <div className="pipeline-item">
                      <span className="pipeline-label">SHIP</span>
                      <div className="pipeline-bar">
                        <div className="pipeline-fill info" style={{ width: `${row.pipeline.ship}%` }} />
                      </div>
                      <span className="pipeline-value">{row.pipeline.ship}%</span>
                    </div>
                    <div className="pipeline-item">
                      <span className="pipeline-label">SITE</span>
                      <div className="pipeline-bar">
                        <div className="pipeline-fill success" style={{ width: `${row.pipeline.site}%` }} />
                      </div>
                      <span className="pipeline-value">{row.pipeline.site}%</span>
                    </div>
                  </div>
                </td>

                <td>
                  <div className="eta-info">
                    <div className="eta-main">{row.eta.headline}</div>
                    <div className="eta-sub">{row.eta.sub}</div>
                  </div>
                </td>

                <td>
                  <button className="action-btn">{row.action}</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan="6" className="text-center py-12 text-gray-500">
                  No materials found in catalog.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}