import React from "react";
import { Customer } from "../types/erp";

export const RentalDispatchPage: React.FC<{
  rentals: any[];
  customers: Customer[];
  onReturn: (contractId: number) => void;
}> = ({ rentals, customers, onReturn }) => (
  <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-100 text-xs uppercase text-slate-600">
        <tr>
          <th className="p-3">Contract</th>
          <th className="p-3">Customer</th>
          <th className="p-3">Deposit</th>
          <th className="p-3">Status</th>
          <th className="p-3">Return</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200">
        {rentals.map((r) => (
          <tr key={r.id}>
            <td className="p-3 font-mono font-semibold">{r.contract_number}</td>
            <td className="p-3">{customers.find((c) => c.id === r.customer_id)?.name}</td>
            <td className="p-3">₹{r.security_deposit_collected}</td>
            <td className="p-3 text-xs">{r.status}</td>
            <td className="p-3">
              {r.status === "ACTIVE" && (
                <button
                  onClick={() => onReturn(r.id)}
                  className="text-xs bg-slate-900 text-white px-2.5 py-1 rounded"
                >
                  Process Return
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
