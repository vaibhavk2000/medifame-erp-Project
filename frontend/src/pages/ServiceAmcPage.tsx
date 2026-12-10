import React from "react";

export const ServiceAmcPage: React.FC<{ tickets: any[]; amcs: any[]; parts: any[] }> = ({
  tickets,
  amcs,
  parts,
}) => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
    <div className="bg-white p-4 rounded-xl border space-y-2">
      <h3 className="font-bold">Service Tickets ({tickets.length})</h3>
      {tickets.map((t) => (
        <div key={t.id} className="p-2.5 border rounded text-xs">
          <div className="font-mono font-bold text-teal-700">{t.ticket_number}</div>
          <div>{t.engineer_notes}</div>
        </div>
      ))}
    </div>
    <div className="bg-white p-4 rounded-xl border space-y-2">
      <h3 className="font-bold">AMC Contracts ({amcs.length})</h3>
      {amcs.map((a) => (
        <div key={a.id} className="p-2.5 border rounded text-xs">
          <div className="font-bold">{a.amc_number}</div>
          <div>Next PM: {a.next_pm_due_date}</div>
        </div>
      ))}
    </div>
    <div className="bg-white p-4 rounded-xl border space-y-2">
      <h3 className="font-bold">Spare Parts ({parts.length})</h3>
      {parts.map((p) => (
        <div key={p.id} className="p-2.5 border rounded text-xs flex justify-between">
          <span>{p.part_name}</span>
          <strong>{p.stock_quantity}</strong>
        </div>
      ))}
    </div>
  </div>
);
