import React, { useState, useEffect } from "react";
import {
  Activity, Package, Truck, Wrench, FileText, ShieldCheck,
  AlertTriangle, QrCode, Plus, CheckCircle2, PhoneCall,
  Printer, RefreshCw, UserCheck, Stethoscope, IndianRupee
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from "recharts";

const API_BASE = "http://localhost:8000/api/v1";

type TabKey = "dashboard" | "inventory" | "rentals" | "service" | "billing";
type Role = "ADMIN" | "OPERATIONS_MANAGER" | "BIOMEDICAL_ENGINEER";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const [role, setRole] = useState<Role>("ADMIN");
  const [summary, setSummary] = useState<any>(null);
  const [assets, setAssets] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [rentals, setRentals] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [parts, setParts] = useState<any[]>([]);
  const [amcs, setAmcs] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);

  // Modals & Interactive State
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [inventorySubTab, setInventorySubTab] = useState<"all" | "quarantine">("all");
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  // Dispatch Wizard State
  const [dispatchForm, setDispatchForm] = useState({
    customer_id: 2,
    asset_id: 2,
    billing_cycle: "MONTHLY",
    days: 30,
    delivery_pickup_charges: 400,
    power_cord: true,
    humidifier_bottle: true,
    o2_purity_verified_pct: 95.5,
  });

  const loadAllData = async () => {
    try {
      const [sumRes, astRes, modRes, cusRes, rntRes, tktRes, prtRes, amcRes, invRes] = await Promise.all([
        fetch(`${API_BASE}/dashboard/summary`).then((r) => r.json()),
        fetch(`${API_BASE}/inventory/assets`).then((r) => r.json()),
        fetch(`${API_BASE}/inventory/models`).then((r) => r.json()),
        fetch(`${API_BASE}/customers`).then((r) => r.json()),
        fetch(`${API_BASE}/rentals`).then((r) => r.json()),
        fetch(`${API_BASE}/service/tickets`).then((r) => r.json()),
        fetch(`${API_BASE}/service/spare-parts`).then((r) => r.json()),
        fetch(`${API_BASE}/service/amc`).then((r) => r.json()),
        fetch(`${API_BASE}/billing/invoices`).then((r) => r.json()),
      ]);
      setSummary(sumRes);
      setAssets(astRes);
      setModels(modRes);
      setCustomers(cusRes);
      setRentals(rntRes);
      setTickets(tktRes);
      setParts(prtRes);
      setAmcs(amcRes);
      setInvoices(invRes);
    } catch (e) {
      console.error("Backend connection failed. Ensure FastAPI is running on :8000", e);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const handleStateTransition = async (assetId: number, targetStatus: string, notes: string) => {
    const res = await fetch(`${API_BASE}/inventory/assets/${assetId}/transition`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target_status: targetStatus, notes }),
    });
    if (res.ok) {
      loadAllData();
      setSelectedAsset(null);
    } else {
      const err = await res.json();
      alert(err.detail);
    }
  };

  const handleCreateDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date();
    const end = new Date();
    end.setDate(today.getDate() + Number(dispatchForm.days));

    const res = await fetch(`${API_BASE}/rentals/dispatch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_id: Number(dispatchForm.customer_id),
        asset_id: Number(dispatchForm.asset_id),
        start_date: today.toISOString().split("T")[0],
        expected_end_date: end.toISOString().split("T")[0],
        billing_cycle: dispatchForm.billing_cycle,
        delivery_pickup_charges: Number(dispatchForm.delivery_pickup_charges),
        handover_checklist: {
          power_cord: dispatchForm.power_cord,
          humidifier_bottle: dispatchForm.humidifier_bottle,
          o2_purity_verified_pct: dispatchForm.o2_purity_verified_pct,
        },
      }),
    });
    if (res.ok) {
      setShowDispatchModal(false);
      loadAllData();
    } else {
      const err = await res.json();
      alert(err.detail);
    }
  };

  const handleReturnAsset = async (contractId: number) => {
    const todayStr = new Date().toISOString().split("T")[0];
    const res = await fetch(`${API_BASE}/rentals/${contractId}/return`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actual_return_date: todayStr,
        damage_or_late_fee: 0,
        return_notes: "Picked up by field tech; moved to Quarantine",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      alert(`Asset returned to Quarantine! Net Refundable Deposit: ₹${data.net_deposit_refund}`);
      loadAllData();
    }
  };

  const getModelName = (id: number) => models.find((m) => m.id === id)?.model_name || `Model #${id}`;
  const getCustomer = (id: number) => customers.find((c) => c.id === id);

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      QC_PASSED: "bg-emerald-100 text-emerald-800 border-emerald-200",
      IN_STOCK: "bg-teal-100 text-teal-800 border-teal-200",
      SANITIZED_READY: "bg-cyan-100 text-cyan-800 border-cyan-200",
      OUT_ON_RENT: "bg-blue-100 text-blue-800 border-blue-200",
      RETURNED_QUARANTINE: "bg-amber-100 text-amber-800 border-amber-200",
      UNDER_REPAIR: "bg-rose-100 text-rose-800 border-rose-200",
    };
    return (
      <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${map[status] || "bg-slate-100 text-slate-700"}`}>
        {status.replace(/_/g, " ")}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col justify-between shrink-0">
        <div>
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            <div className="bg-teal-500 p-2 rounded-lg text-slate-950">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight">MEDIFAME</h1>
              <p className="text-[11px] text-teal-400 font-medium">Biomedical Services ERP</p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {[
              { key: "dashboard", label: "Executive Dashboard", icon: Activity },
              { key: "inventory", label: "Serialized Assets & QC", icon: Package },
              { key: "rentals", label: "Rentals & Dispatch", icon: Truck },
              { key: "service", label: "Service, Repairs & AMC", icon: Wrench },
              { key: "billing", label: "Sales & GST Billing", icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key as TabKey)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                    activeTab === item.key
                      ? "bg-teal-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Role Switcher for RBAC Demo */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <label className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1.5">
            Active RBAC Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            className="w-full bg-slate-800 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-white"
          >
            <option value="ADMIN">Admin / Owner (Vaibhav)</option>
            <option value="OPERATIONS_MANAGER">Operations Manager (Sneha)</option>
            <option value="BIOMEDICAL_ENGINEER">Biomedical Engineer (Rohan)</option>
          </select>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 md:p-8 overflow-y-auto">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 capitalize">
              {activeTab === "dashboard" && "Operations & Clinical Fleet Overview"}
              {activeTab === "inventory" && "Serialized Asset & Quarantine Control"}
              {activeTab === "rentals" && "B2B Hospital & Home-Care Rentals"}
              {activeTab === "service" && "Biomedical Service, Calibration & AMC"}
              {activeTab === "billing" && "GST Tax Invoicing & Payments"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Medifame Biomedical Services • Amravati & Vidarbha Hub • Call: 9767167565
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => { setActiveTab("rentals"); setShowDispatchModal(true); }}
              className="bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" /> New Rental Dispatch
            </button>
            <button
              onClick={() => setActiveTab("service")}
              className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
            >
              <Wrench className="w-4 h-4 text-teal-600" /> Log Repair Ticket
            </button>
            <button
              onClick={() => setActiveTab("billing")}
              className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
            >
              <IndianRupee className="w-4 h-4 text-teal-600" /> Create GST Invoice
            </button>
          </div>
        </header>

        {/* 1. EXECUTIVE DASHBOARD */}
        {activeTab === "dashboard" && summary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-medium text-slate-500 uppercase">Active Rentals</p>
                <p className="text-3xl font-bold text-teal-700 mt-1">{summary.active_rentals}</p>
                <p className="text-xs text-slate-500 mt-2">Home-care & ICU units deployed</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-medium text-slate-500 uppercase">Ready vs. Under Repair</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {summary.assets_available} <span className="text-base font-normal text-slate-400">/</span>{" "}
                  <span className="text-rose-600">{summary.assets_under_repair}</span>
                </p>
                <p className="text-xs text-amber-600 mt-2">{summary.assets_quarantine} unit(s) in Sanitization Quarantine</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-medium text-slate-500 uppercase">Open Critical Tickets</p>
                <p className="text-3xl font-bold text-rose-600 mt-1">{summary.open_critical_tickets}</p>
                <p className="text-xs text-slate-500 mt-2">4-Hr ICU SLA active</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-medium text-slate-500 uppercase">Monthly Gross Revenue</p>
                <p className="text-3xl font-bold text-emerald-700 mt-1">₹3,27,380</p>
                <p className="text-xs text-slate-500 mt-2">Rentals + Direct Sales + AMC</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="font-semibold text-slate-800 mb-4">Revenue Stream Split (INR)</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.revenue_breakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="stream" />
                      <YAxis />
                      <Tooltip formatter={(val: number) => `₹${val.toLocaleString("en-IN")}`} />
                      <Bar dataKey="amount" fill="#0d9488" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" /> Clinical & Ops Alerts
                </h3>
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs">
                  <p className="font-semibold text-amber-900">Rental Renewal Due (48 Hrs)</p>
                  <p className="text-amber-700 mt-0.5">RNT-2026-0041 • Rajeshwar Joshi (Philips EverFlo 5LPM)</p>
                </div>
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs">
                  <p className="font-semibold text-rose-900">Low Spare Part Stock</p>
                  {summary.low_stock_parts?.map((p: any) => (
                    <p key={p.id} className="text-rose-700 mt-0.5">
                      {p.part_name} ({p.sku}): {p.stock_quantity} left (Min: {p.reorder_threshold})
                    </p>
                  ))}
                </div>
                <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs">
                  <p className="font-semibold text-teal-900">Quarantine Sanitization Pending</p>
                  <p className="text-teal-700 mt-0.5">MF-SUC-309 (Yuwell Suction Unit) awaits disinfection & QC.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. SERIALIZED ASSET & INVENTORY MANAGER */}
        {activeTab === "inventory" && (
          <div className="space-y-4">
            <div className="flex gap-2 border-b border-slate-200 pb-3">
              <button
                onClick={() => setInventorySubTab("all")}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium ${
                  inventorySubTab === "all" ? "bg-teal-600 text-white" : "bg-white border border-slate-300"
                }`}
              >
                All Serialized Assets ({assets.length})
              </button>
              <button
                onClick={() => setInventorySubTab("quarantine")}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 ${
                  inventorySubTab === "quarantine" ? "bg-amber-600 text-white" : "bg-white border border-slate-300"
                }`}
              >
                <ShieldCheck className="w-4 h-4" /> Quarantine & Sanitization Queue (
                {assets.filter((a) => ["RETURNED_QUARANTINE", "SANITIZED_READY"].includes(a.status)).length})
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-100 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="p-3.5">Asset Tag / QR</th>
                    <th className="p-3.5">Equipment Model</th>
                    <th className="p-3.5">Serial No.</th>
                    <th className="p-3.5">Calibration Due</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {assets
                    .filter((a) =>
                      inventorySubTab === "quarantine"
                        ? ["RETURNED_QUARANTINE", "SANITIZED_READY"].includes(a.status)
                        : true
                    )
                    .map((asset) => (
                      <tr key={asset.id} className="hover:bg-slate-50">
                        <td className="p-3.5 font-mono font-semibold text-teal-700 flex items-center gap-2">
                          <QrCode className="w-4 h-4 text-slate-400" /> {asset.asset_tag}
                        </td>
                        <td className="p-3.5 font-medium">{getModelName(asset.model_id)}</td>
                        <td className="p-3.5 font-mono text-xs text-slate-600">{asset.serial_number}</td>
                        <td className="p-3.5 text-xs">{asset.calibration_due_date || "N/A"}</td>
                        <td className="p-3.5">{statusBadge(asset.status)}</td>
                        <td className="p-3.5 space-x-2">
                          <button
                            onClick={() => setSelectedAsset(asset)}
                            className="text-xs bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded font-medium"
                          >
                            Lifecycle & QR
                          </button>
                          {asset.status === "RETURNED_QUARANTINE" && (
                            <button
                              onClick={() =>
                                handleStateTransition(
                                  asset.id,
                                  "SANITIZED_READY",
                                  "Disinfected with Virex II 256 & bacterial filter replaced"
                                )
                              }
                              className="text-xs bg-amber-600 text-white px-2.5 py-1 rounded font-medium"
                            >
                              Mark Sanitized
                            </button>
                          )}
                          {asset.status === "SANITIZED_READY" && (
                            <button
                              onClick={() =>
                                handleStateTransition(
                                  asset.id,
                                  "QC_PASSED",
                                  "Biomedical flow/pressure QC signed off"
                                )
                              }
                              className="text-xs bg-emerald-600 text-white px-2.5 py-1 rounded font-medium"
                            >
                              Biomed QC Pass
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Asset Lifecycle & Printable QR Drawer/Modal */}
            {selectedAsset && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-bold">{selectedAsset.asset_tag} — Lifecycle Audit</h3>
                      <p className="text-xs text-slate-500">Serial: {selectedAsset.serial_number}</p>
                    </div>
                    <button onClick={() => setSelectedAsset(null)} className="text-slate-400 hover:text-slate-700">✕</button>
                  </div>

                  {/* Printable QR Sticker Preview */}
                  <div className="border-2 border-dashed border-slate-300 rounded-lg p-3 flex items-center justify-between bg-slate-50">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-teal-700">Medifame Biomedical Services</p>
                      <p className="font-mono font-bold text-sm">{selectedAsset.asset_tag}</p>
                      <p className="text-xs text-slate-600">{getModelName(selectedAsset.model_id)}</p>
                      <p className="text-[11px] text-slate-500">Helpline: 9767167565</p>
                    </div>
                    <div className="bg-white p-2 border rounded text-center">
                      <QrCode className="w-12 h-12 text-slate-900 mx-auto" />
                      <span className="text-[9px] font-mono">SCAN FOR LOGS</span>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    <p className="text-xs font-semibold uppercase text-slate-500">Audit Trail</p>
                    {selectedAsset.lifecycle_logs?.map((log: any, idx: number) => (
                      <div key={idx} className="p-2.5 bg-slate-50 rounded border border-slate-200 text-xs">
                        <span className="font-semibold text-teal-700">{log.date}:</span> {log.event}{" "}
                        <span className="text-slate-400">({log.by})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. RENTAL LIFECYCLE & DISPATCH */}
        {activeTab === "rentals" && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-100 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="p-3.5">Contract #</th>
                    <th className="p-3.5">Patient / Hospital</th>
                    <th className="p-3.5">Cycle & Rate</th>
                    <th className="p-3.5">Deposit Held</th>
                    <th className="p-3.5">Expected Return</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rentals.map((r) => {
                    const cust = getCustomer(r.customer_id);
                    const waMsg = encodeURIComponent(
                      `Hello ${cust?.name}, reminder from Medifame Biomedical Services: Rental ${r.contract_number} is due on ${r.expected_end_date}. Reply to extend or schedule pickup.`
                    );
                    return (
                      <tr key={r.id}>
                        <td className="p-3.5 font-mono font-semibold">{r.contract_number}</td>
                        <td className="p-3.5">
                          <div className="font-medium">{cust?.name}</div>
                          <div className="text-xs text-slate-500">{cust?.contact_phone}</div>
                        </td>
                        <td className="p-3.5">
                          ₹{r.rate_applied} / {r.billing_cycle}
                        </td>
                        <td className="p-3.5 font-semibold text-emerald-700">₹{r.security_deposit_collected}</td>
                        <td className="p-3.5 text-xs">{r.expected_end_date}</td>
                        <td className="p-3.5">{statusBadge(r.status)}</td>
                        <td className="p-3.5 flex flex-wrap gap-2">
                          <a
                            href={`https://wa.me/${cust?.contact_phone}?text=${waMsg}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded flex items-center gap-1"
                          >
                            <PhoneCall className="w-3 h-3" /> WhatsApp
                          </a>
                          {r.status === "ACTIVE" && (
                            <button
                              onClick={() => handleReturnAsset(r.id)}
                              className="text-xs bg-slate-900 text-white px-2.5 py-1 rounded"
                            >
                              Return & Settle Deposit
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* New Rental Dispatch Wizard Modal */}
            {showDispatchModal && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                <form onSubmit={handleCreateDispatch} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
                  <h3 className="text-lg font-bold text-slate-900">New Equipment Rental Dispatch</h3>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Select Customer (KYC Verified)</label>
                    <select
                      className="w-full mt-1 border rounded-lg p-2 text-sm"
                      value={dispatchForm.customer_id}
                      onChange={(e) => setDispatchForm({ ...dispatchForm, customer_id: Number(e.target.value) })}
                    >
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.customer_type})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Select QC-Passed Asset</label>
                    <select
                      className="w-full mt-1 border rounded-lg p-2 text-sm"
                      value={dispatchForm.asset_id}
                      onChange={(e) => setDispatchForm({ ...dispatchForm, asset_id: Number(e.target.value) })}
                    >
                      {assets
                        .filter((a) => a.status === "QC_PASSED")
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.asset_tag} — {getModelName(a.model_id)}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-600">Billing Cycle</label>
                      <select
                        className="w-full mt-1 border rounded-lg p-2 text-sm"
                        value={dispatchForm.billing_cycle}
                        onChange={(e) => setDispatchForm({ ...dispatchForm, billing_cycle: e.target.value })}
                      >
                        <option value="DAILY">Daily</option>
                        <option value="WEEKLY">Weekly</option>
                        <option value="MONTHLY">Monthly</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600">Tenure (Days)</label>
                      <input
                        type="number"
                        className="w-full mt-1 border rounded-lg p-2 text-sm"
                        value={dispatchForm.days}
                        onChange={(e) => setDispatchForm({ ...dispatchForm, days: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="bg-teal-50 p-3 rounded-lg text-xs space-y-1.5">
                    <p className="font-semibold text-teal-900">Biomedical Handover Checklist</p>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={dispatchForm.power_cord} readOnly /> Power Cord & Stabilizer Tested
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={dispatchForm.humidifier_bottle} readOnly /> Sterile Humidifier & Tubing Sealed
                    </label>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowDispatchModal(false)}
                      className="px-4 py-2 text-sm border rounded-lg"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="px-4 py-2 text-sm bg-teal-600 text-white rounded-lg font-medium">
                      Confirm Dispatch
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* 4. BIOMEDICAL SERVICE, REPAIR & AMC */}
        {activeTab === "service" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
              <h3 className="font-bold text-slate-800">Active Service & Calibration Tickets</h3>
              {tickets.map((t) => (
                <div key={t.id} className="p-4 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-sm text-teal-700">{t.ticket_number}</span>
                    <span className="px-2 py-0.5 text-xs font-bold bg-rose-100 text-rose-800 rounded">
                      {t.priority}
                    </span>
                  </div>
                  <p className="text-sm font-medium">{getCustomer(t.customer_id)?.name}</p>
                  <p className="text-xs text-slate-600">{t.engineer_notes}</p>
                  <div className="flex justify-between items-center pt-2 text-xs text-slate-500">
                    <span>Type: {t.issue_type}</span>
                    <span>Status: {t.status}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-6">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h3 className="font-bold text-slate-800">Hospital AMC Contracts & PM Schedule</h3>
                {amcs.map((a) => (
                  <div key={a.id} className="p-4 bg-teal-50/50 border border-teal-200 rounded-lg text-sm space-y-1">
                    <div className="flex justify-between font-bold text-teal-900">
                      <span>{a.amc_number}</span>
                      <span>₹{a.annual_value.toLocaleString("en-IN")}/yr</span>
                    </div>
                    <p className="text-xs text-slate-700">{a.covered_equipment_summary}</p>
                    <p className="text-xs font-semibold text-amber-700 pt-1">
                      Next Quarterly PM Visit Due: {a.next_pm_due_date}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="font-bold text-slate-800 mb-3">Biomedical Spare Parts Inventory</h3>
                <div className="space-y-2 text-xs">
                  {parts.map((p) => (
                    <div key={p.id} className="flex justify-between items-center p-2.5 border rounded-lg">
                      <div>
                        <p className="font-semibold">{p.part_name}</p>
                        <p className="text-slate-500">{p.sku} • {p.compatible_models}</p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded font-bold ${
                          p.stock_quantity <= p.reorder_threshold
                            ? "bg-rose-100 text-rose-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {p.stock_quantity} in stock
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 5. SALES & GST BILLING */}
        {activeTab === "billing" && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-100 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="p-3.5">Invoice #</th>
                    <th className="p-3.5">Customer</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Taxable</th>
                    <th className="p-3.5">CGST + SGST / IGST</th>
                    <th className="p-3.5">Grand Total</th>
                    <th className="p-3.5">Template</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="p-3.5 font-mono font-bold">{inv.invoice_number}</td>
                      <td className="p-3.5">{getCustomer(inv.customer_id)?.name}</td>
                      <td className="p-3.5 text-xs">{inv.invoice_type}</td>
                      <td className="p-3.5">₹{inv.subtotal.toLocaleString("en-IN")}</td>
                      <td className="p-3.5 text-xs">
                        ₹{(inv.cgst_amount + inv.sgst_amount + inv.igst_amount).toLocaleString("en-IN")}
                      </td>
                      <td className="p-3.5 font-bold text-teal-700">₹{inv.total_amount.toLocaleString("en-IN")}</td>
                      <td className="p-3.5">
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded flex items-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" /> View GST Bill
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Printable GST Tax Invoice Preview */}
            {selectedInvoice && (
              <div className="bg-white p-8 rounded-xl border-2 border-slate-300 max-w-2xl mx-auto shadow-lg space-y-5">
                <div className="flex justify-between items-start border-b pb-4">
                  <div>
                    <h3 className="text-xl font-bold text-teal-800">MEDIFAME BIOMEDICAL SERVICES</h3>
                    <p className="text-xs text-slate-600">Medical Equipment Rental, Sales, Repair & AMC</p>
                    <p className="text-xs text-slate-600">Amravati, Maharashtra • GSTIN: 27AAAFM8421B1Z9</p>
                    <p className="text-xs text-slate-600">Ph: 9767167565 / WhatsApp: 7385805560</p>
                  </div>
                  <div className="text-right">
                    <span className="bg-teal-100 text-teal-900 px-3 py-1 rounded text-xs font-bold">
                      TAX INVOICE
                    </span>
                    <p className="font-mono font-bold text-sm mt-2">{selectedInvoice.invoice_number}</p>
                  </div>
                </div>

                <div className="text-xs">
                  <p className="font-bold text-slate-700">Billed To:</p>
                  <p className="font-semibold text-sm">{getCustomer(selectedInvoice.customer_id)?.name}</p>
                  <p className="text-slate-600">{getCustomer(selectedInvoice.customer_id)?.address}</p>
                  {getCustomer(selectedInvoice.customer_id)?.gstin && (
                    <p className="font-mono text-slate-700">
                      GSTIN: {getCustomer(selectedInvoice.customer_id)?.gstin}
                    </p>
                  )}
                </div>

                <table className="w-full text-xs border">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-2 border text-left">Description</th>
                      <th className="p-2 border">HSN</th>
                      <th className="p-2 border">Qty</th>
                      <th className="p-2 border text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedInvoice.line_items?.map((li: any, i: number) => (
                      <tr key={i}>
                        <td className="p-2 border">{li.description}</td>
                        <td className="p-2 border text-center font-mono">{li.hsn}</td>
                        <td className="p-2 border text-center">{li.qty}</td>
                        <td className="p-2 border text-right">₹{li.rate.toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex justify-between items-end pt-2 text-xs">
                  <div className="text-slate-500 space-y-0.5">
                    <p className="font-semibold text-slate-700">UPI / Bank Details:</p>
                    <p>UPI ID: medifame.biomed@icici</p>
                    <p>Jurisdiction: Amravati, Maharashtra</p>
                  </div>
                  <div className="text-right space-y-1">
                    <p>Subtotal: ₹{selectedInvoice.subtotal.toLocaleString("en-IN")}</p>
                    <p>CGST (6%): ₹{selectedInvoice.cgst_amount.toLocaleString("en-IN")}</p>
                    <p>SGST (6%): ₹{selectedInvoice.sgst_amount.toLocaleString("en-IN")}</p>
                    <p className="text-base font-bold text-teal-800 border-t pt-1">
                      Grand Total: ₹{selectedInvoice.total_amount.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    onClick={() => window.print()}
                    className="bg-teal-600 text-white px-4 py-1.5 rounded text-xs font-medium"
                  >
                    Print / Save PDF
                  </button>
                  <button
                    onClick={() => setSelectedInvoice(null)}
                    className="border px-4 py-1.5 rounded text-xs"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
