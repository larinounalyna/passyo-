"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import "./advanced-calculator.css";
import Sidebar from "@/components/sidebar/sidebar";
import PageTitle from "@/components/page_title/page_title";
import { toast } from "sonner";
import {
  UploadCloud,
  FileText,
  Trash2,
  Download,
  Plus,
  RefreshCw,
} from "lucide-react";

const API_BASE =
  process.env.NEXT_PUBLIC_ESTIMATOR_URL || "http://localhost:8002";

const FETCH_TIMEOUT_MS = 120_000;

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        "Timeout — vérifiez que le backend tourne sur le port 8002."
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Component {
  id: string;
  ifc_type: string;
  description: string;
  quantity: number;
  unit: string;
  material_code?: string;
  base_material_price?: number;
  labor_hours_base?: number;
  labor_rate_per_hour?: number;
  plan_type?: string;
  floor_level?: string;
}

interface BoQItem {
  description: string;
  ifc_type: string;
  quantity: number;
  unit: string;
  material_cost: number;
  labor_cost: number;
  total_cost: number;
  material_unit_price?: number;
  labor_hours?: number;
  labor_rate?: number;
  formula?: {
    waste_factor?: number;
    site_multiplier?: number;
    transport_factor?: number;
    equipment_factor?: number;
    utility_factor?: number;
    narrowness_factor?: number;
    soil_factor?: number;
    concrete_method_factor?: number;
    accommodation_factor?: number;
    is_foundation?: boolean;
  };
}

interface HierarchicalBoQ {
  chapters: Record<string, {
    number: number;
    title: string;
    chapter_total: number;
    subchapters: Record<string, {
      number: number;
      title: string;
      subtotal: number;
      items: BoQItem[];
    }>;
  }>;
  grand_total: number;
}

interface EstimationResult {
  bid_id: string;
  project_name: string;
  created_at: string;
  summary?: {
    total_material_cost: number;
    total_labor_cost: number;
    net_cost: number;
    base_cost?: number;
    final_price?: number;
    final_bid_price?: number;
    margin_percent?: number;
    margin_amount?: number;
    details?: { items: BoQItem[] };
  };
  boq?: { items: BoQItem[] };
  hierarchical_boq?: HierarchicalBoQ;
}

interface SiteConfig {
  equipment_ownership: string;
  concrete_method: string;
  site_access: string;
  soil_type: string;
  utility_access: string;
  site_distance_km: number;
  site_narrowness: number;
  worker_accommodation_available: boolean;
  total_project_days: number;
  daily_worker_count: number;
}

interface PdfConfig {
  floor_height_h: number;
  num_levels: number;
  foundation_type: string;
  slab_type: string;
  column_section_width: number;
  column_section_depth: number;
  beam_height: number;
  footing_width: number;
  footing_depth: number;
  footing_excavation_depth: number;
}

// ─── Steps ────────────────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, name: "Import", icon: "📤" },
  { id: 2, name: "Vérifier & Valider", icon: "✓" },
  { id: 3, name: "Configuration", icon: "⚙️" },
  { id: 4, name: "Résultats", icon: "📊" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(val: number | string | undefined | null): string {
  const n = parseFloat(String(val ?? 0)) || 0;
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n) + " DZD";
}

function escapeHtml(str: string): string {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

// safely parse JSON; on failure return the raw text so we can show it
async function safeJson(res: Response): Promise<{ data: any; raw: string }> {
  const raw = await res.text();
  try {
    return { data: JSON.parse(raw), raw };
  } catch {
    return { data: null, raw };
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdvancedCalculator() {
  const [activeStep, setActiveStep] = useState(1);
  const [uploadType, setUploadType] = useState<"bim" | "pdf">("bim");
  const [isLoading, setIsLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [fileData, setFileData] = useState<any>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [results, setResults] = useState<EstimationResult | null>(null);
  const [boqView, setBoqView] = useState<"hierarchical" | "flat">("flat");

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [validationIssues, setValidationIssues] = useState<string[]>([]);

  const [planType, setPlanType] = useState("tous");
  const [floorLevel, setFloorLevel] = useState("");

  const [pdfConfig, setPdfConfig] = useState<PdfConfig>({
    floor_height_h: 3.0,
    num_levels: 1,
    foundation_type: "isolee",
    slab_type: "creux",
    column_section_width: 0.30,
    column_section_depth: 0.30,
    beam_height: 0.30,
    footing_width: 1.20,
    footing_depth: 0.40,
    footing_excavation_depth: 1.20,
  });

  const [siteConfig, setSiteConfig] = useState<SiteConfig>({
    equipment_ownership: "rented",
    concrete_method: "ready_mix",
    site_access: "urban",
    soil_type: "mixed",
    utility_access: "full",
    site_distance_km: 10,
    site_narrowness: 0.5,
    worker_accommodation_available: false,
    total_project_days: 120,
    daily_worker_count: 20,
  });

  const fileInputBimRef = useRef<HTMLInputElement>(null);
  const fileInputPdfRef = useRef<HTMLInputElement>(null);
  const chartRef = useRef<any>(null);
  const chartInstance = useRef<any>(null);

  // ── Validation ──────────────────────────────────────────────────────────────

  const computeValidationIssues = useCallback((comps: Component[]) => {
    const issues: string[] = [];
    comps.forEach((c, i) => {
      if (!c.description || c.description.trim() === "")
        issues.push(`Composant ${i + 1} : désignation manquante`);
      if (!c.quantity || c.quantity <= 0)
        issues.push(`Composant ${i + 1} : quantité invalide`);
    });
    return issues;
  }, []);

  useEffect(() => {
    setValidationIssues(computeValidationIssues(components));
  }, [components, computeValidationIssues]);

  // ── Chart ───────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (activeStep !== 4 || !results) return;
    const timer = setTimeout(() => renderChart(), 100);
    return () => clearTimeout(timer);
  }, [activeStep, results]);

  function renderChart() {
    if (typeof window === "undefined") return;
    const canvas = chartRef.current;
    if (!canvas || !results) return;

    const ChartModule = (window as any).Chart;
    if (!ChartModule) return;

    if (chartInstance.current) {
      chartInstance.current.destroy();
      chartInstance.current = null;
    }

    const items = results.boq?.items || results.summary?.details?.items || [];
    if (!items.length) return;

    const typeCosts: Record<string, number> = {};
    for (const item of items) {
      const type = item.ifc_type || "Autre";
      typeCosts[type] = (typeCosts[type] || 0) + (parseFloat(String(item.total_cost)) || 0);
    }

    chartInstance.current = new ChartModule(canvas, {
      type: "bar",
      data: {
        labels: Object.keys(typeCosts),
        datasets: [{
          label: "Coût Total (DZD)",
          data: Object.values(typeCosts),
          backgroundColor: "#2563eb",
          borderRadius: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }

  // ── File Upload ─────────────────────────────────────────────────────────────

  async function handleFileUpload(file: File) {
    if (uploading) {
      toast.warning("Import en cours, veuillez patienter...");
      return;
    }

    const ext = "." + file.name.split(".").pop()!.toLowerCase();

    if (ext === ".rvt" || ext === ".pln") {
      toast.error(`Les fichiers ${ext} doivent être exportés en IFC avant import.`);
      return;
    }

    if (ext === ".pdf" && uploadType !== "pdf") {
      toast.warning("Passez en mode PDF pour importer des fichiers PDF.");
      return;
    }

    const validBim = [".ifc", ".xlsx", ".xls"];
    if (ext !== ".pdf" && !validBim.includes(ext)) {
      toast.error("Format invalide. Formats supportés : IFC, Excel, PDF.");
      return;
    }

    const endpoint = ext === ".pdf"
      ? `${API_BASE}/api/v2/upload/pdf-file`
      : `${API_BASE}/api/v2/upload/bim-file`;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetchWithTimeout(endpoint, { method: "POST", body: formData });
      const { data, raw } = await safeJson(res);

      console.log("STATUS:", res.status);
      console.log("RAW RESPONSE:", raw);
      console.log("JSON RESPONSE:", data);
      
      if (!res.ok) {
        throw new Error(raw);
      }

      if (data.status === "success") {
        if (ext === ".pdf" && data.components) {
          data.components.forEach((c: Component) => {
            if (planType !== "tous") c.plan_type = planType;
            if (floorLevel) c.floor_level = floorLevel;
          });
        }
        setFileData(data);
        setComponents((data.components || []).map((c: Component, i: number) => ({ ...c, _idx: i })));
        toast.success(`${data.total_components} composants extraits de ${data.filename || file.name}`);
        setActiveStep(2);
      } else {
        throw new Error(data.detail || data.message || data.error || "Erreur d'analyse du fichier");
      }
    } catch (err: any) {
      toast.error("Erreur d'import : " + err.message, { duration: 8000 });
    } finally {
      setUploading(false);
      if (fileInputBimRef.current) fileInputBimRef.current.value = "";
      if (fileInputPdfRef.current) fileInputPdfRef.current.value = "";
    }
  }

  // ── Components helpers ──────────────────────────────────────────────────────

  function updateComponent(idx: number, field: string, value: any) {
    setComponents((prev) => {
      const next = [...prev];
      (next[idx] as any)[field] = value;
      return next;
    });
  }

  function removeComponent(idx: number) {
    setComponents((prev) => prev.filter((_, i) => i !== idx));
  }

  function addManualComponent() {
    setComponents((prev) => [
      ...prev,
      {
        id: `manual_${Date.now()}`,
        ifc_type: "IfcWall",
        description: "Nouveau Composant",
        quantity: 1,
        unit: "m3",
        material_code: "CUSTOM",
        base_material_price: 0,
        labor_hours_base: 1,
        labor_rate_per_hour: 25,
      },
    ]);
    toast.info("Composant ajouté. Remplissez les détails.");
  }

  const filteredComponents = components.filter((c) => {
    const matchSearch =
      !searchTerm ||
      (c.description || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.material_code || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchType = !typeFilter || c.ifc_type === typeFilter;
    return matchSearch && matchType;
  });

  // ── Generate Estimate ───────────────────────────────────────────────────────

  async function handleGenerateEstimate() {
    if (!components.length) {
      toast.error("Aucun composant chargé. Veuillez d'abord importer un fichier.");
      return;
    }
    const issues = computeValidationIssues(components);
    if (issues.length > 0) {
      toast.error("Corrigez les erreurs de validation avant de continuer.");
      return;
    }

    setIsLoading(true);
    toast.info("Génération de l'estimation en cours...");

    try {
      const mappedComponents = components.map((c, i) => ({
        id: c.id || `comp_${i}`,
        ifc_type: c.ifc_type || "Unknown",
        description: c.description || "Composant",
        quantity: parseFloat(String(c.quantity)) || 1,
        unit: c.unit || "m3",
        material_code: c.material_code || "STANDARD",
        base_material_price: parseFloat(String(c.base_material_price)) || 0,
        labor_hours_base: parseFloat(String(c.labor_hours_base)) || 1,
        labor_rate_per_hour: parseFloat(String(c.labor_rate_per_hour)) || 25,
      }));

      const payload: any = {
        project_name: fileData?.filename || "Projet Estimia",
        components: mappedComponents,
        contextual_wizard: { ...siteConfig },
        profit_margin_percent: 10.0,
      };

      if (uploadType === "pdf") {
        payload.algerian_config = {
          enabled: true,
          ...pdfConfig,
          beton_proprete_thickness: 0.10,
        };
      }

      const res = await fetchWithTimeout(`${API_BASE}/api/v2/estimate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const { data, raw } = await safeJson(res);

      if (!res.ok || data === null) {
        const preview = raw.slice(0, 200).replace(/\n/g, " ");
        throw new Error(data?.detail || data?.error || `Erreur ${res.status} : ${preview}`);
      }

      setResults(data);
      toast.success("Estimation générée avec succès !");
      if (data.hierarchical_boq) setBoqView("hierarchical");
      else setBoqView("flat");
      setActiveStep(4);
    } catch (err: any) {
      toast.error("Erreur : " + err.message, { duration: 8000 });
    } finally {
      setIsLoading(false);
    }
  }

  // ── Export ──────────────────────────────────────────────────────────────────

  function buildExportHTML(): string {
    if (!results) return "";
    const s = results.summary || {};
    const finalPrice = parseFloat(String(s.final_price ?? s.final_bid_price ?? 0)) || 0;
    const netCost = parseFloat(String(s.net_cost ?? s.base_cost ?? 0)) || 0;
    const matCost = parseFloat(String(s.total_material_cost)) || 0;
    const labCost = parseFloat(String(s.total_labor_cost)) || 0;
    const marginPct = s.margin_percent || 10;
    const marginAmt = parseFloat(String(s.margin_amount)) || 0;

    let html = `<!DOCTYPE html><html><head><meta charset="utf-8">
    <title>BdQ - ${escapeHtml(results.project_name)}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:20px;color:#000;font-size:12px;}
      h1{text-align:center;margin-bottom:20px;font-size:20px;}
      h2{font-size:15px;margin-top:20px;}
      table{width:100%;border-collapse:collapse;margin-bottom:20px;}
      th,td{border:1px solid #ccc;padding:5px 8px;}
      th{background:#f0f0f0;text-align:left;}
      .right{text-align:right;}
      .total-row{background:#e8f4f8;font-weight:bold;}
      .footer{margin-top:20px;font-size:10px;color:#666;}
      @media print{body{margin:0;}}
    </style></head><body>`;

    html += `<h1>Bordereau des Quantités</h1>`;
    html += `<p><strong>Projet :</strong> ${escapeHtml(results.project_name)}</p>`;
    html += `<p><strong>Réf :</strong> ${results.bid_id}</p>`;
    html += `<p><strong>Généré le :</strong> ${new Date(results.created_at).toLocaleString("fr-FR")}</p><hr>`;
    html += `<h2>Récapitulatif</h2><table>`;
    html += `<tr><td>Coût Matériaux</td><td class="right">${formatCurrency(matCost)}</td></tr>`;
    html += `<tr><td>Coût Main-d'œuvre</td><td class="right">${formatCurrency(labCost)}</td></tr>`;
    html += `<tr><td>Coût Net</td><td class="right">${formatCurrency(netCost)}</td></tr>`;
    html += `<tr><td>Marge (${marginPct}%)</td><td class="right">${formatCurrency(marginAmt)}</td></tr>`;
    html += `<tr class="total-row"><td>PRIX FINAL</td><td class="right">${formatCurrency(finalPrice)}</td></tr>`;
    html += `</table>`;

    const boqItems = results.boq?.items || results.summary?.details?.items || [];
    if (boqItems.length > 0) {
      html += `<h2>Bordereau Détaillé des Quantités</h2><table>`;
      html += `<tr><th>Désignation</th><th>Type</th><th>Qté</th><th>Unité</th><th>Matériaux</th><th>Main-d'œuvre</th><th>Total</th></tr>`;
      let grandTotal = 0;
      for (const item of boqItems) {
        const tc = parseFloat(String(item.total_cost)) || 0;
        grandTotal += tc;
        html += `<tr>
          <td>${escapeHtml(item.description)}</td>
          <td>${item.ifc_type || ""}</td>
          <td class="right">${parseFloat(String(item.quantity)).toFixed(2)}</td>
          <td>${item.unit || ""}</td>
          <td class="right">${formatCurrency(item.material_cost)}</td>
          <td class="right">${formatCurrency(item.labor_cost)}</td>
          <td class="right">${formatCurrency(tc)}</td>
        </tr>`;
      }
      html += `<tr class="total-row"><td colspan="6">TOTAL</td><td class="right">${formatCurrency(grandTotal)}</td></tr>`;
      html += `</table>`;
    }

    html += `<p class="footer">Généré par Estimia — Smart Estimator</p></body></html>`;
    return html;
  }

  function exportPDF() {
    if (!results) { toast.warning("Générez d'abord une estimation."); return; }
    const win = window.open("", "_blank");
    if (!win) { toast.error("Pop-up bloqué. Autorisez les pop-ups pour ce site."); return; }
    win.document.write(buildExportHTML());
    win.document.close();
    win.onload = () => win.print();
    toast.info("Boîte d'impression ouverte — choisissez « Enregistrer en PDF ».", { duration: 6000 });
  }

  function exportWord() {
    if (!results) { toast.warning("Générez d'abord une estimation."); return; }
    const blob = new Blob([buildExportHTML()], { type: "application/msword" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `bdq-${results.bid_id}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Document Word exporté !");
  }

  function copyResults() {
    if (!results) { toast.warning("Générez d'abord une estimation."); return; }
    const s = results.summary || {};
    const boqItems = results.boq?.items || results.summary?.details?.items || [];
    let text = `Bordereau des Quantités\nProjet : ${results.project_name}\nRéf : ${results.bid_id}\n\n--- Récapitulatif ---\n`;
    text += `Coût Matériaux :    ${formatCurrency(s.total_material_cost)}\n`;
    text += `Coût Main-d'œuvre : ${formatCurrency(s.total_labor_cost)}\n`;
    text += `Coût Net :          ${formatCurrency(s.net_cost ?? s.base_cost)}\n`;
    text += `Marge :             ${formatCurrency(s.margin_amount)}\n`;
    text += `PRIX FINAL :        ${formatCurrency(s.final_price ?? s.final_bid_price)}\n\n`;
    if (boqItems.length > 0) {
      text += `--- BdQ (${boqItems.length} éléments) ---\n`;
      for (const item of boqItems) {
        text += `${item.description} | ${item.ifc_type} | ${parseFloat(String(item.quantity)).toFixed(2)} ${item.unit} | ${formatCurrency(item.total_cost)}\n`;
      }
    }
    navigator.clipboard.writeText(text)
      .then(() => toast.success("Résultats copiés dans le presse-papiers !"))
      .catch(() => {
        const win = window.open("", "_blank");
        if (win) { win.document.write(`<pre style="font-family:monospace;padding:20px">${escapeHtml(text)}</pre>`); win.document.close(); }
        toast.info("Ouvert dans une nouvelle fenêtre.");
      });
  }

  function resetApp() {
    if (!confirm("Réinitialiser toutes les données ? Cette action est irréversible.")) return;
    setFileData(null);
    setComponents([]);
    setResults(null);
    setActiveStep(1);
    if (chartInstance.current) { chartInstance.current.destroy(); chartInstance.current = null; }
    toast.info("Application réinitialisée. Prêt pour un nouveau projet.");
  }

  // ── BoQ row helper ──────────────────────────────────────────────────────────

  function renderBoQRow(item: BoQItem) {
    const materialCost = parseFloat(String(item.material_cost)) || 0;
    const laborCost    = parseFloat(String(item.labor_cost))    || 0;
    const totalCost    = parseFloat(String(item.total_cost))    || 0;
    const qty          = parseFloat(String(item.quantity))      || 0;
    const unitPrice    = parseFloat(String(item.material_unit_price)) || 0;
    const labHrs       = parseFloat(String(item.labor_hours))   || 0;
    const labRate      = parseFloat(String(item.labor_rate))    || 0;
    const f = item.formula || {};
    const waste       = parseFloat(String(f.waste_factor))             || 0;
    const siteMult    = parseFloat(String(f.site_multiplier))          || 1;
    const transportF  = parseFloat(String(f.transport_factor))         || 1;
    const equipF      = parseFloat(String(f.equipment_factor))         || 1;
    const utilityF    = parseFloat(String(f.utility_factor))           || 1;
    const narrowness  = parseFloat(String(f.narrowness_factor))        || 1;
    const soilFactor  = parseFloat(String(f.soil_factor))              || 1;
    const concreteF   = parseFloat(String(f.concrete_method_factor))   || 1;
    const accomF      = parseFloat(String(f.accommodation_factor))     || 1;
    const isFoundation = f.is_foundation || false;

    const matFactors = [`(1 + ${(waste * 100).toFixed(0)}% déchet)`];
    if (siteMult   !== 1) matFactors.push(`${siteMult}x site`);
    if (transportF !== 1) matFactors.push(`${transportF.toFixed(2)}x transport`);
    if (equipF     !== 1) matFactors.push(`${equipF.toFixed(2)}x équipement`);
    if (utilityF   !== 1) matFactors.push(`${utilityF.toFixed(2)}x réseaux`);
    const materialFormula = `${formatCurrency(unitPrice)}/${item.unit} × ${qty.toFixed(2)} × ${matFactors.join(" × ")} = ${formatCurrency(materialCost)}`;

    const labFactors: string[] = [];
    if (narrowness !== 1) labFactors.push(`${narrowness.toFixed(2)}x étroitesse`);
    if (isFoundation && soilFactor !== 1) labFactors.push(`${soilFactor.toFixed(1)}x sol`);
    if (concreteF !== 1) labFactors.push(`${concreteF.toFixed(2)}x béton`);
    if (accomF    !== 1) labFactors.push(`${accomF.toFixed(2)}x hébergement`);
    let laborFormula = `${labHrs.toFixed(1)} hrs × ${qty.toFixed(2)} × ${formatCurrency(labRate)}/hr`;
    if (labFactors.length) laborFormula += ` × ${labFactors.join(" × ")}`;
    laborFormula += ` = ${formatCurrency(laborCost)}`;

    return { materialFormula, laborFormula, materialCost, laborCost, totalCost, qty };
  }

  // ── Derived values for Step 4 ───────────────────────────────────────────────

  const summary    = results?.summary || {};
  const finalPrice = parseFloat(String(summary.final_price    ?? summary.final_bid_price ?? 0)) || 0;
  const netCost    = parseFloat(String(summary.net_cost       ?? summary.base_cost       ?? 0)) || 0;
  const matCost    = parseFloat(String(summary.total_material_cost)) || 0;
  const labCost    = parseFloat(String(summary.total_labor_cost))    || 0;
  const marginPct  = summary.margin_percent || 10;
  const marginAmt  = parseFloat(String(summary.margin_amount)) || 0;
  const boqItems: BoQItem[] = results?.boq?.items || results?.summary?.details?.items || [];

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="calc-right-side app-shell">
      <Sidebar />
      <main className="calc-content app-content">

        {/* Header */}
        <div className="calc-header page-header-block">
          <PageTitle title="Smart Estimator" />
          <button className="calc-reset-btn" onClick={resetApp}>
            <RefreshCw size={16} /><span>Réinitialiser</span>
          </button>
        </div>

        {/* Stepper */}
        <nav className="calc-stepper">
          <div className="calc-stepper-track">
            {STEPS.map((step, i) => (
              <div key={step.id} className="calc-stepper-item-wrap">
                <button
                  className={`step-item ${activeStep === step.id ? "active" : ""} ${activeStep > step.id ? "completed" : ""}`}
                  onClick={() => { if (step.id <= Math.max(1, activeStep)) setActiveStep(step.id); }}
                >
                  <span className="step-icon">{step.icon}</span>
                  <small>{step.name}</small>
                </button>
                {i < STEPS.length - 1 && (
                  <div className={`step-connector${activeStep > step.id ? " completed" : ""}`} />
                )}
              </div>
            ))}
          </div>
        </nav>

        <section className="calc-surface">

          {/* ══ STEP 1 — IMPORT ══ */}
          {activeStep === 1 && (
            <div className="step-card">
              <div className="step-header">
                <h2>Importer un Fichier</h2>
                <p>Importez votre fichier BIM ou PDF pour extraire les composants de construction</p>
              </div>

              <div className="upload-type-selector">
                <button className={`upload-type-btn${uploadType === "bim" ? " active" : ""}`} onClick={() => setUploadType("bim")}>
                  <FileText size={24} /><span>Fichier BIM</span><small>IFC, Excel</small>
                </button>
                <button className={`upload-type-btn${uploadType === "pdf" ? " active" : ""}`} onClick={() => setUploadType("pdf")}>
                  <FileText size={24} /><span>Fichier PDF</span><small>Export AutoCAD</small>
                </button>
              </div>

              <div
                className={`upload-dropzone${uploading ? " uploading" : ""}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]); }}
                onClick={() => uploadType === "bim" ? fileInputBimRef.current?.click() : fileInputPdfRef.current?.click()}
              >
                <div className="dropzone-icon"><UploadCloud size={48} /></div>
                <h3>Glissez-déposez votre {uploadType === "bim" ? "fichier BIM" : "fichier PDF"} ici</h3>
                <p>{uploadType === "bim" ? "Formats supportés : IFC (.ifc), Excel (.xlsx)" : "PDF exporté depuis AutoCAD avec tableaux ou quantités"}</p>
                <button className="btn-primary" disabled={uploading}
                  onClick={(e) => { e.stopPropagation(); uploadType === "bim" ? fileInputBimRef.current?.click() : fileInputPdfRef.current?.click(); }}>
                  {uploading ? "Import en cours..." : "Choisir un Fichier"}
                </button>
                <input ref={fileInputBimRef} type="file" hidden accept=".ifc,.xlsx,.xls,.rvt,.pln"
                  onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
                <input ref={fileInputPdfRef} type="file" hidden accept=".pdf"
                  onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
              </div>

              {uploadType === "pdf" && (
                <div className="pdf-meta-fields">
                  <div className="pdf-meta-grid pdf-meta-grid-3">
                    <div className="pdf-meta-group">
                      <label className="pdf-meta-label">TYPE DE PLAN</label>
                      <div className="pdf-meta-select-wrapper">
                        <select value={planType} onChange={(e) => setPlanType(e.target.value)}>
                          <option value="tous">Tous les projets</option>
                          <option value="architecture">Architecture</option>
                          <option value="structure">Structure</option>
                          <option value="electricite">Électricité</option>
                          <option value="plomberie">Plomberie</option>
                          <option value="cvc">CVC (Climatisation)</option>
                        </select>
                      </div>
                    </div>
                    <div className="pdf-meta-group">
                      <label className="pdf-meta-label">NIVEAU / ÉTAGE</label>
                      <div className="pdf-meta-input-wrapper">
                        <input type="text" placeholder="RDC, 1er étage..." value={floorLevel} onChange={(e) => setFloorLevel(e.target.value)} />
                      </div>
                    </div>
                    <div className="pdf-meta-group pdf-meta-upload-group">
                      <label className="pdf-meta-label">TÉLÉCHARGER</label>
                      <button className="btn-primary pdf-upload-btn" disabled={uploading} onClick={() => fileInputPdfRef.current?.click()}>
                        <UploadCloud size={16} /> Télécharger Fichier
                      </button>
                    </div>
                  </div>

                  <div className="pdf-config-section">
                    <h4 className="pdf-config-title">Configuration de Construction</h4>
                    <div className="config-grid">
                      <div className="config-field">
                        <label>Hauteur Étage H (m)</label>
                        <input type="number" value={pdfConfig.floor_height_h} min={2.5} max={6} step={0.1}
                          onChange={(e) => setPdfConfig({ ...pdfConfig, floor_height_h: parseFloat(e.target.value) })} />
                      </div>
                      <div className="config-field">
                        <label>Nombre de Niveaux</label>
                        <input type="number" value={pdfConfig.num_levels} min={1} max={20}
                          onChange={(e) => setPdfConfig({ ...pdfConfig, num_levels: parseInt(e.target.value) })} />
                      </div>
                      <div className="config-field">
                        <label>Type de Fondation</label>
                        <select value={pdfConfig.foundation_type} onChange={(e) => setPdfConfig({ ...pdfConfig, foundation_type: e.target.value })}>
                          <option value="isolee">Semelle Isolée</option>
                          <option value="filante">Semelle Filante</option>
                          <option value="radier">Radier Général</option>
                        </select>
                      </div>
                      <div className="config-field">
                        <label>Type de Dalle</label>
                        <select value={pdfConfig.slab_type} onChange={(e) => setPdfConfig({ ...pdfConfig, slab_type: e.target.value })}>
                          <option value="creux">Plancher Creux (Hourdis)</option>
                          <option value="pleine">Dalle Pleine</option>
                        </select>
                      </div>
                    </div>
                    {(planType === "architecture" || planType === "tous") && (
                      <div className="structural-fields">
                        <p className="structural-hint">Ces dimensions sont nécessaires car le plan architectural ne contient pas les détails structurels.</p>
                        <div className="config-grid">
                          <div className="config-field">
                            <label>Section Poteaux - Largeur (m)</label>
                            <input type="number" value={pdfConfig.column_section_width} min={0.15} max={1} step={0.05}
                              onChange={(e) => setPdfConfig({ ...pdfConfig, column_section_width: parseFloat(e.target.value) })} />
                          </div>
                          <div className="config-field">
                            <label>Section Poteaux - Profondeur (m)</label>
                            <input type="number" value={pdfConfig.column_section_depth} min={0.15} max={1} step={0.05}
                              onChange={(e) => setPdfConfig({ ...pdfConfig, column_section_depth: parseFloat(e.target.value) })} />
                          </div>
                          <div className="config-field">
                            <label>Hauteur Poutre (m)</label>
                            <input type="number" value={pdfConfig.beam_height} min={0.15} max={1} step={0.05}
                              onChange={(e) => setPdfConfig({ ...pdfConfig, beam_height: parseFloat(e.target.value) })} />
                          </div>
                          <div className="config-field">
                            <label>Dimension Semelle (m)</label>
                            <input type="number" value={pdfConfig.footing_width} min={0.5} max={3} step={0.1}
                              onChange={(e) => setPdfConfig({ ...pdfConfig, footing_width: parseFloat(e.target.value) })} />
                          </div>
                          <div className="config-field">
                            <label>Épaisseur Semelle (m)</label>
                            <input type="number" value={pdfConfig.footing_depth} min={0.2} max={1.5} step={0.05}
                              onChange={(e) => setPdfConfig({ ...pdfConfig, footing_depth: parseFloat(e.target.value) })} />
                          </div>
                          <div className="config-field">
                            <label>Profondeur Fouille (m)</label>
                            <input type="number" value={pdfConfig.footing_excavation_depth} min={0.5} max={3} step={0.1}
                              onChange={(e) => setPdfConfig({ ...pdfConfig, footing_excavation_depth: parseFloat(e.target.value) })} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══ STEP 2 — VÉRIFIER & VALIDER ══ */}
          {activeStep === 2 && (
            <div className="step-card">
              <div className="step-header">
                <h2>Vérifier &amp; Valider les Composants</h2>
                <p>Total : {components.length} | Affichés : {filteredComponents.length}</p>
              </div>

              {validationIssues.length > 0 ? (
                <div className="validation-banner warning">
                  <strong>Attention :</strong> {validationIssues.length} problème(s) détecté(s). Vérifiez et corrigez avant de continuer.
                </div>
              ) : (
                <div className="validation-banner success">
                  <strong>Données validées.</strong> {components.length} composants prêts pour l'estimation.
                </div>
              )}

              <div className="controls-bar">
                <input type="text" className="search-input" placeholder="Rechercher des composants..."
                  value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                <select className="filter-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                  <option value="">Tous les Types</option>
                  <option value="IfcWall">Murs</option>
                  <option value="IfcWallStandardCase">Murs (Standard)</option>
                  <option value="IfcSlab">Dalles / Planchers</option>
                  <option value="IfcDoor">Portes</option>
                  <option value="IfcWindow">Fenêtres</option>
                  <option value="IfcBeam">Poutres</option>
                  <option value="IfcColumn">Poteaux</option>
                  <option value="IfcFooting">Semelles</option>
                  <option value="IfcRoof">Toitures</option>
                  <option value="IfcStair">Escaliers</option>
                </select>
                <button className="btn-small btn-secondary" onClick={addManualComponent}>
                  <Plus size={14} /> Ajouter
                </button>
              </div>

              <div className="components-table-wrapper">
                <table className="editable-table">
                  <thead>
                    <tr><th>Désignation</th><th>Type IFC</th><th>Qté</th><th>Unité</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredComponents.map((comp) => {
                      const realIdx = components.indexOf(comp);
                      return (
                        <tr key={realIdx}>
                          <td className="desc-cell">
                            <input type="text" value={comp.description || ""}
                              onChange={(e) => updateComponent(realIdx, "description", e.target.value)} />
                          </td>
                          <td className="type-cell">
                            <input type="text" value={comp.ifc_type || ""}
                              onChange={(e) => updateComponent(realIdx, "ifc_type", e.target.value)} />
                          </td>
                          <td className="num-cell">
                            <input type="number" value={comp.quantity || 0} min={0} step={0.1}
                              onChange={(e) => updateComponent(realIdx, "quantity", parseFloat(e.target.value))} />
                          </td>
                          <td className="unit-cell">
                            <input type="text" value={comp.unit || "m3"}
                              onChange={(e) => updateComponent(realIdx, "unit", e.target.value)} />
                          </td>
                          <td className="actions-cell">
                            <button className="btn-icon delete" onClick={() => removeComponent(realIdx)}>
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="step-actions">
                <button className="btn-ghost" onClick={() => setActiveStep(1)}>Retour</button>
                <button className="btn-primary" onClick={() => setActiveStep(3)}>Suivant : Configuration du Site</button>
              </div>
            </div>
          )}

          {/* ══ STEP 3 — CONFIGURATION DU SITE ══ */}
          {activeStep === 3 && (
            <div className="step-card">
              <div className="step-header">
                <h2>Configuration du Site</h2>
                <p>Configurez les conditions du site pour un calcul précis des coûts</p>
              </div>

              <div className="config-grid">
                <div className="config-field">
                  <label>Stratégie Équipement <span className="ref-badge">référence</span></label>
                  <select value={siteConfig.equipment_ownership} onChange={(e) => setSiteConfig({ ...siteConfig, equipment_ownership: e.target.value })}>
                    <option value="rented">Location</option>
                    <option value="owned">Propriété</option>
                    <option value="hybrid">Hybride</option>
                  </select>
                </div>
                <div className="config-field">
                  <label>Méthode Béton <span className="ref-badge">référence</span></label>
                  <select value={siteConfig.concrete_method} onChange={(e) => setSiteConfig({ ...siteConfig, concrete_method: e.target.value })}>
                    <option value="ready_mix">Béton Prêt à l'Emploi (BPE)</option>
                    <option value="on_site_mixing">Bétonnage sur Site</option>
                  </select>
                </div>
                <div className="config-field">
                  <label>Accessibilité du Site</label>
                  <select value={siteConfig.site_access} onChange={(e) => setSiteConfig({ ...siteConfig, site_access: e.target.value })}>
                    <option value="urban">Urbain — Accès facile (1.0x)</option>
                    <option value="remote">Éloigné — Hors ville (1.35x)</option>
                    <option value="extremely_remote">Très Éloigné — Isolé (1.75x)</option>
                  </select>
                </div>
                <div className="config-field">
                  <label>Type de Sol</label>
                  <select value={siteConfig.soil_type} onChange={(e) => setSiteConfig({ ...siteConfig, soil_type: e.target.value })}>
                    <option value="sandy">Sableux (1.0x)</option>
                    <option value="clay">Argileux (1.2x)</option>
                    <option value="mixed">Mixte (1.3x)</option>
                    <option value="rocky">Rocheux (1.5x)</option>
                  </select>
                </div>
                <div className="config-field">
                  <label>Réseaux (Eau &amp; Électricité)</label>
                  <select value={siteConfig.utility_access} onChange={(e) => setSiteConfig({ ...siteConfig, utility_access: e.target.value })}>
                    <option value="full">Les deux disponibles</option>
                    <option value="partial">Un seul disponible</option>
                    <option value="none">Aucun disponible</option>
                  </select>
                </div>
                <div className="config-field">
                  <label>Distance aux Fournisseurs (km)</label>
                  <input type="number" value={siteConfig.site_distance_km} min={1} max={500}
                    onChange={(e) => setSiteConfig({ ...siteConfig, site_distance_km: parseFloat(e.target.value) })} />
                </div>
                <div className="config-field">
                  <label>
                    Étroitesse du Site : <strong>{siteConfig.site_narrowness}</strong>
                    <small style={{ display: "block", fontWeight: 400, color: "#6b7280" }}>0 = Spacieux (1.0x) — 1 = Très Étroit (1.35x)</small>
                  </label>
                  <input type="range" value={siteConfig.site_narrowness} min={0} max={1} step={0.1}
                    onChange={(e) => setSiteConfig({ ...siteConfig, site_narrowness: parseFloat(e.target.value) })} />
                </div>
                <div className="config-field">
                  <label>Hébergement Ouvriers sur Site ?</label>
                  <select value={siteConfig.worker_accommodation_available ? "true" : "false"}
                    onChange={(e) => setSiteConfig({ ...siteConfig, worker_accommodation_available: e.target.value === "true" })}>
                    <option value="false">Non — Hébergement à fournir</option>
                    <option value="true">Oui — Déjà disponible</option>
                  </select>
                </div>
                <div className="config-field">
                  <label>Durée du Projet (jours)</label>
                  <input type="number" value={siteConfig.total_project_days} min={7} max={1825}
                    onChange={(e) => setSiteConfig({ ...siteConfig, total_project_days: parseFloat(e.target.value) })} />
                </div>
                <div className="config-field">
                  <label>Nombre d'Ouvriers par Jour</label>
                  <input type="number" value={siteConfig.daily_worker_count} min={1} max={500}
                    onChange={(e) => setSiteConfig({ ...siteConfig, daily_worker_count: parseFloat(e.target.value) })} />
                </div>
              </div>

              <div className="step-actions">
                <button className="btn-ghost" onClick={() => setActiveStep(2)}>Retour</button>
                <button className="btn-primary" onClick={handleGenerateEstimate} disabled={isLoading}>
                  {isLoading ? "Calcul en cours..." : "Générer l'Estimation"}
                </button>
              </div>
            </div>
          )}

          {/* ══ STEP 4 — RÉSULTATS ══ */}
          {activeStep === 4 && results && (
            <div className="step-card">
              <div className="step-header">
                <h2>Bordereau des Quantités</h2>
                <p>Projet : {results.project_name} | Réf : {results.bid_id} | Prix Final : <strong>{formatCurrency(finalPrice)}</strong></p>
              </div>

              {/* Summary cards */}
              <div className="summary-cards">
                {[
                  { label: "Coût Matériaux",     value: matCost,   highlight: false, formula: `Somme de (prix_unitaire × quantité × (1 + déchet%) × coeff_site)\npour chaque composant` },
                  { label: "Coût Main-d'œuvre",  value: labCost,   highlight: false, formula: `Somme de (heures × quantité × taux × coeff_étroitesse)\npour chaque composant` },
                  { label: "Coût Net",            value: netCost,   highlight: false, formula: `Coût Matériaux + Coût Main-d'œuvre\n${formatCurrency(matCost)} + ${formatCurrency(labCost)} = ${formatCurrency(netCost)}` },
                  { label: `Marge (${marginPct}%)`, value: marginAmt, highlight: false, formula: `Coût Net × ${marginPct}%\n${formatCurrency(netCost)} × ${marginPct}% = ${formatCurrency(marginAmt)}` },
                  { label: "Prix Final",          value: finalPrice, highlight: true, formula: `Coût Net + Marge\n${formatCurrency(netCost)} + ${formatCurrency(marginAmt)} = ${formatCurrency(finalPrice)}` },
                ].map((card) => (
                  <div key={card.label} className={`summary-card${card.highlight ? " highlight" : ""}`}
                    onClick={(e) => { (e.currentTarget as HTMLElement).querySelector(".card-formula")?.classList.toggle("visible"); }}>
                    <div className="card-label">{card.label}</div>
                    <div className="card-value">{formatCurrency(card.value)}</div>
                    <div className="card-formula">{card.formula}</div>
                  </div>
                ))}
              </div>

              {/* Chart */}
              <div className="charts-row" style={{ gridTemplateColumns: "1fr" }}>
                <div className="chart-container">
                  <h3>Coût par Type de Composant</h3>
                  <canvas ref={chartRef} id="componentTypeChart" />
                </div>
              </div>

              {/* BoQ */}
              <div className="boq-section">
                <div className="boq-header-row">
                  <h3>Bordereau Détaillé des Quantités</h3>
                  {results.hierarchical_boq && (
                    <div className="boq-mode-toggle">
                      <button className={`toggle-btn${boqView === "hierarchical" ? " active" : ""}`} onClick={() => setBoqView("hierarchical")}>Hiérarchique</button>
                      <button className={`toggle-btn${boqView === "flat" ? " active" : ""}`} onClick={() => setBoqView("flat")}>Tableau Simple</button>
                    </div>
                  )}
                </div>

                {boqView === "flat" && (
                  <div className="components-table-wrapper">
                    <table className="editable-table">
                      <thead>
                        <tr><th>Désignation</th><th>Type IFC</th><th>Qté</th><th>Unité</th><th>Coût Matériaux</th><th>Coût Main-d'œuvre</th><th>Coût Total</th></tr>
                      </thead>
                      <tbody>
                        {boqItems.map((item, idx) => {
                          const { materialFormula, laborFormula, materialCost, laborCost, totalCost, qty } = renderBoQRow(item);
                          const detailId = `boq-detail-${idx}`;
                          return (
                            <>
                              <tr key={`row-${idx}`} className="boq-row"
                                onClick={() => document.getElementById(detailId)?.classList.toggle("visible")}>
                                <td>{item.description}</td>
                                <td style={{ fontSize: "0.8rem" }}>{item.ifc_type || ""}</td>
                                <td style={{ textAlign: "right" }}>{qty.toFixed(2)}</td>
                                <td>{item.unit || ""}</td>
                                <td style={{ textAlign: "right" }}>{formatCurrency(materialCost)}</td>
                                <td style={{ textAlign: "right" }}>{formatCurrency(laborCost)}</td>
                                <td style={{ textAlign: "right", fontWeight: 600 }}>{formatCurrency(totalCost)}</td>
                              </tr>
                              <tr key={`detail-${idx}`} className="boq-detail-row" id={detailId}>
                                <td colSpan={7}>
                                  <div className="formula-box">
                                    <div className="formula-line"><span className="formula-label">Matériaux :</span> {materialFormula}</div>
                                    <div className="formula-line"><span className="formula-label">Main-d'œuvre :</span> {laborFormula}</div>
                                    <div className="formula-line formula-total"><span className="formula-label">Total :</span> {formatCurrency(materialCost)} + {formatCurrency(laborCost)} = {formatCurrency(totalCost)}</div>
                                  </div>
                                </td>
                              </tr>
                            </>
                          );
                        })}
                        <tr style={{ fontWeight: "bold", background: "#eff6ff" }}>
                          <td colSpan={6}>TOTAL</td>
                          <td style={{ textAlign: "right" }}>{formatCurrency(boqItems.reduce((s, i) => s + (parseFloat(String(i.total_cost)) || 0), 0))}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {boqView === "hierarchical" && results.hierarchical_boq && (
                  <div>
                    {Object.entries(results.hierarchical_boq.chapters).map(([, chapter]) => {
                      const chTotal = parseFloat(String(chapter.chapter_total)) || 0;
                      if (chTotal === 0) return null;
                      return (
                        <div key={chapter.number} className="boq-chapter">
                          <div className="chapter-title">{chapter.number}. {chapter.title}</div>
                          {Object.entries(chapter.subchapters).map(([, sub]) => {
                            if (!sub.items.length) return null;
                            return (
                              <div key={sub.number} className="boq-subchapter">
                                <div className="subchapter-title">{chapter.number}.{sub.number} {sub.title}</div>
                                <table className="v6-table">
                                  <thead>
                                    <tr><th>Désignation</th><th>Type</th><th>Quantité</th><th>Unité</th><th>Coût Matériaux</th><th>Coût Main-d'œuvre</th><th>Total</th></tr>
                                  </thead>
                                  <tbody>
                                    {sub.items.map((item, i) => (
                                      <tr key={i}>
                                        <td>{item.description}</td>
                                        <td style={{ fontSize: "0.8rem" }}>{item.ifc_type || ""}</td>
                                        <td style={{ textAlign: "right" }}>{parseFloat(String(item.quantity)).toFixed(2)}</td>
                                        <td>{item.unit || ""}</td>
                                        <td style={{ textAlign: "right" }}>{formatCurrency(item.material_cost)}</td>
                                        <td style={{ textAlign: "right" }}>{formatCurrency(item.labor_cost)}</td>
                                        <td style={{ textAlign: "right", fontWeight: 600 }}>{formatCurrency(item.total_cost)}</td>
                                      </tr>
                                    ))}
                                    <tr className="subtotal-row">
                                      <td colSpan={6} style={{ textAlign: "right" }}>Sous-total {sub.title}</td>
                                      <td style={{ textAlign: "right" }}>{formatCurrency(sub.subtotal)}</td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            );
                          })}
                          <div className="chapter-total">Total {chapter.title} : {formatCurrency(chTotal)}</div>
                        </div>
                      );
                    })}
                    <div className="boq-grand-total">TOTAL GÉNÉRAL : {formatCurrency(results.hierarchical_boq.grand_total)}</div>
                  </div>
                )}
              </div>

              <div className="export-buttons">
                <button className="btn-secondary" onClick={exportPDF}><Download size={15} /> Exporter PDF</button>
                <button className="btn-secondary" onClick={exportWord}><Download size={15} /> Exporter Word</button>
                <button className="btn-secondary" onClick={copyResults}>Copier les Résultats</button>
              </div>

              <div className="step-actions">
                <button className="btn-ghost" onClick={() => setActiveStep(3)}>Retour à la Configuration</button>
                <button className="btn-primary" onClick={resetApp}>Nouvelle Estimation</button>
              </div>
            </div>
          )}

        </section>
      </main>
      <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js" />
    </div>
  );
}