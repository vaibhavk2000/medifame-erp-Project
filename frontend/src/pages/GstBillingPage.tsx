import React from "react";
import { Customer } from "../types/erp";

export const GstBillingPage: React.FC<{ invoices: any[]; customers: Customer[] }> = ({
  invoices,
  customers,
}) => (
  <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-100 text-xs uppercase text-slate-600">
        <tr>
          <th className="p-3">Invoice #</th>
          <th className="p-3">Customer</th>
          <th className="p-3">Subtotal</th>
          <th className="p-3">GST</th>
          <th className="p-3">Total</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200">
        {invoices.map((inv) => (
          <tr key={inv.id}>
            <td className="p-3 font-mono font-bold">{inv.invoice_number}</td>
            <td className="p-3">{customers.find((c) => c.id === inv.customer_id)?.name}</td>
            <td className="p-3">₹{inv.subtotal.toLocaleString("en-IN")}</td>
            <td className="p-3">₹{(inv.cgst_amount + inv.sgst_amount + inv.igst_amount).toLocaleString("en-IN")}</td>
            <td className="p-3 font-bold text-teal-700">₹{inv.total_amount.toLocaleString("en-IN")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
