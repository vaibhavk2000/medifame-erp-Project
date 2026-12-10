import React from "react";
import { AlertTriangle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export const ExecutiveDashboard: React.FC<{ summary: any }> = ({ summary }) => {
  if (!summary) return <div className="text-sm text-slate-500">Loading dashboard metrics...</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Active Rentals</p>
          <p className="text-3xl font-bold text-teal-700 mt-1">{summary.active_rentals}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Ready / Under Repair</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">
            {summary.assets_available} / <span className="text-rose-600">{summary.assets_under_repair}</span>
          </p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Open Service Tickets</p>
          <p className="text-3xl font-bold text-rose-600 mt-1">{summary.open_critical_tickets}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">In Quarantine</p>
          <p className="text-3xl font-bold text-amber-600 mt-1">{summary.assets_quarantine}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">Revenue by Stream (INR)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.revenue_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="stream" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="amount" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Low Spare Parts
          </h3>
          {summary.low_stock_parts?.map((p: any) => (
            <div key={p.id} className="p-2.5 bg-rose-50 border border-rose-200 rounded text-xs">
              {p.part_name}: <strong>{p.stock_quantity}</strong> left
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
