import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { createClient, updateClient } from "../lib/clientService";
import type { Client, ClientStatus } from "../types";

const STATUSES: ClientStatus[] = ["Lead", "Proposal", "Active", "Inactive"];

interface Props {
  client?: Client;
  onClose: () => void;
}

const empty = {
  name: "",
  company: "",
  email: "",
  phone: "",
  status: "Lead" as ClientStatus,
  project: "",
  deadline: "",
  value: 0,
  notes: [],
};

export default function ClientForm({ client, onClose }: Props) {
  const { user } = useAuth();
  const [form, setForm] = useState(client ?? empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.name.trim()) return;
    setSaving(true);
    setError("");
    try {
      if (client) {
        await updateClient(client.id, form);
   
      } else {
        await createClient({ ...form, uid: user.uid, createdAt: new Date().toISOString() });
   
   
      }
      onClose();
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  };

  const input =
    "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-violet-400 bg-white";

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-lg">
        <div className="p-6">
          <h2 className="text-base font-medium text-gray-900 mb-4">
            {client ? "Edit client" : "Add client"}
          </h2>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name" required>
                <input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  className={input}
                  placeholder="Full name"
                  required
                />
              </Field>
              <Field label="Company">
                <input
                  value={form.company}
                  onChange={(e) => set("company", e.target.value)}
                  className={input}
                  placeholder="Company"
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  className={input}
                  placeholder="email@co.com"
                />
              </Field>
              <Field label="Phone">
                <input
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  className={input}
                  placeholder="+1 555 000 0000"
                />
              </Field>
              <Field label="Status">
                <select
                  value={form.status}
                  onChange={(e) => set("status", e.target.value)}
                  className={input}
                >
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Value ($)">
                <input
                  type="number"
                  value={form.value}
                  onChange={(e) => set("value", +e.target.value)}
                  className={input}
                  placeholder="0"
                  min={0}
                />
              </Field>
              <Field label="Project">
                <input
                  value={form.project}
                  onChange={(e) => set("project", e.target.value)}
                  className={input}
                  placeholder="Project name"
                />
              </Field>
              <Field label="Deadline">
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => set("deadline", e.target.value)}
                  className={input}
                />
              </Field>
            </div>

            <div className="flex gap-2 pt-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-violet-600 rounded-lg hover:bg-violet-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}