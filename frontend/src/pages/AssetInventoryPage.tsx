import React, { useState } from "react";
import { QrCode } from "lucide-react";
import { SerializedAsset, EquipmentModel } from "../types/erp";

export const AssetInventoryPage: React.FC<{
  assets: SerializedAsset[];
  models: EquipmentModel[];
  onTransition: (id: number, target: string, notes: string) => void;
}> = ({ assets, models, onTransition }) => {
  const [filter, setFilter] = useState("");
  const modelName = (id: number) => models.find((m) => m.id === id)?.model_name || `#${id}`;

  return (
    <div className="space-y-4">
      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Search by Asset Tag or Serial Number..."
        className="w-full max-w-sm border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
      />
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3">Asset Tag</th>
              <th className="p-3">Model</th>
              <th className="p-3">Serial</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {assets
              .filter((a) => `${a.asset_tag} ${a.serial_number}`.toLowerCase().includes(filter.toLowerCase()))
              .map((a) => (
                <tr key={a.id}>
                  <td className="p-3 font-mono font-semibold text-teal-700 flex items-center gap-1.5">
                    <QrCode className="w-4 h-4" /> {a.asset_tag}
                  </td>
                  <td className="p-3">{modelName(a.model_id)}</td>
                  <td className="p-3 font-mono text-xs">{a.serial_number}</td>
                  <td className="p-3 text-xs font-semibold">{a.status}</td>
                  <td className="p-3">
                    {a.status === "RETURNED_QUARANTINE" && (
                      <button
                        onClick={() => onTransition(a.id, "SANITIZED_READY", "Disinfected & filter replaced")}
                        className="text-xs bg-amber-600 text-white px-2.5 py-1 rounded"
                      >
                        Sanitize
                      </button>
                    )}
                    {a.status === "SANITIZED_READY" && (
                      <button
                        onClick={() => onTransition(a.id, "QC_PASSED", "Biomedical QC verified")}
                        className="text-xs bg-emerald-600 text-white px-2.5 py-1 rounded"
                      >
                        QC Pass
                      </button>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
