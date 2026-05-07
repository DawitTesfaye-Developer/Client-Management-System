import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { addFollowup } from "../lib/followupService";
import type { Client } from "../types";

interface Props {
  clients: Client[];
  defaultClientId?: string;
  onClose: () => void;
}

export default function FollowupForm({ clients, defaultClientId, onClose }: Props) {
  const { user } = useAuth();
  const [clientId, setClientId] = useState(defaultClientId || clients[0]?.id || "");
  const [note, setNote] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !note.trim()) return;
    setSaving(true);
    await addFollowup(user.uid, { clientId, note, dueDate, done: false });
    onClose();
  };

  const inp = "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-violet-400";

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-lg p-6">
        <h2 className="text-base font-medium text-gray-900 mb-4">Add follow-up</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Client</label>
            <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inp}>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Note</label>
            <input value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Send revised proposal" className={inp} required />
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