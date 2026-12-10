import React from "react";
import { Activity, Package, Truck, Wrench, FileText, Stethoscope } from "lucide-react";
import { Role } from "../../types/erp";

export type NavKey = "dashboard" | "inventory" | "rentals" | "service" | "billing";

interface SidebarLayoutProps {
  activeTab: NavKey;
  setActiveTab: (tab: NavKey) => void;
  role: Role;
  setRole: (role: Role) => void;
  children: React.ReactNode;
}

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeTab,
  setActiveTab,
  role,
  setRole,
  children,
}) => {
  const navItems: Array<{ key: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "dashboard", label: "Executive Dashboard", icon: Activity },
    { key: "inventory", label: "Serialized Assets & QC", icon: Package },
    { key: "rentals", label: "Rentals & Dispatch", icon: Truck },
    { key: "service", label: "Service, Repairs & AMC", icon: Wrench },
    { key: "billing", label: "Sales & GST Billing", icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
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
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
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

        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <label className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1.5">
            Active RBAC Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            className="w-full bg-slate-800 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-white"
          >
            <option value="ADMIN">Admin / Owner</option>
            <option value="OPERATIONS_MANAGER">Operations Manager</option>
            <option value="BIOMEDICAL_ENGINEER">Biomedical Engineer</option>
          </select>
        </div>
      </aside>

      <main className="flex-1 p-5 md:p-8 overflow-y-auto">{children}</main>
    </div>
  );
};
