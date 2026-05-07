import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { addInvoice } from "../lib/invoiceService";
import type { Client, InvoiceStatus } from "../types";

const STATUSES: InvoiceStatus[] = ["Unpaid", "Partial", "Paid"];

interface Props {
  clients: Client[];
  defaultClientId?: string;
  onClose: () => void;
}

export default function InvoiceForm({ clients, defaultClientId, onClose }: Props) {
  const { user } = useAuth();
  const [clientId, setClientId] = useState(defaultClientId || clients[0]?.id || "");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<InvoiceStatus>("Unpaid");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !clientId) return;
    setSaving(true);
    await addInvoice(user.uid, { clientId, description, amount, dueDate, status });
    onClose();
  };

  const inp = "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-violet-400";

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-lg p-6">
        <h2 className="text-base font-medium text-gray-900 mb-4">Add invoice</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Client</label>
            <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inp}>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Website design — phase 1" className={inp} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Amount ($)</label>
              <input type="number" min={0} value={amount}
                onChange={(e) => setAmount(+e.target.value)} className={inp} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus)} className={inp}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Due date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inp} />
          </div>
          <div className="flex gap-2 justify-end pt-1">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm border border-gray-200 rounded-lg text-gray-500 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-violet-600 rounded-lg hover:bg-violet-700 disabled:opacity-60">
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}