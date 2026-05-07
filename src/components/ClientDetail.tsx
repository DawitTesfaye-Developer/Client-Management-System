import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { addNote, removeNote } from "../lib/noteService";
import { updateInvoiceStatus, deleteInvoice } from "../lib/invoiceService";
import { toggleFollowup, deleteFollowup } from "../lib/followupService";
import { ClientBadge, InvoiceBadge } from "./StatusBadge";
import type { Client, Invoice, Followup } from "../types";

interface Props {
  client: Client;
  invoices: Invoice[];
  followups: Followup[];
  onClose: () => void;
  onEdit: () => void;
}

const AVATAR_COLORS = [
  "bg-violet-100 text-violet-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-pink-100 text-pink-700",
  "bg-blue-100 text-blue-700",
];

function avatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

function fmtDate(d: string) {
  return d
    ? new Date(d).toLocaleDateString("en-US", {
        month: "short", day: "numeric", year: "numeric",
      })
    : "—";
}

const today = new Date().toISOString().split("T")[0];

export default function ClientDetail({
  client, invoices, followups, onClose, onEdit,
}: Props) {
  const { user } = useAuth();
  const [noteText, setNoteText] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [activeTab, setActiveTab] = useState<"notes" | "invoices" | "followups">("notes");

  const clientInvoices = invoices.filter((i) => i.clientId === client.id);
  const clientFollowups = followups.filter((f) => f.clientId === client.id && !f.done);
  const totalInvoiced = clientInvoices.reduce((s, i) => s + (i.amount || 0), 0);
  const totalPaid = clientInvoices
    .filter((i) => i.status === "Paid")
    .reduce((s, i) => s + (i.amount || 0), 0);

  const handleAddNote = async () => {
    if (!user || !noteText.trim()) return;
    setAddingNote(true);
    await addNote(user.uid, client.id, noteText.trim());
    setNoteText("");
    setAddingNote(false);
  };

  const handleRemoveNote = async (note: { text: string; date: string }) => {
    if (!user) return;
    await removeNote(user.uid, client.id, note, client.notes || []);
  };

  const handleMarkPaid = async (invoiceId: string) => {
    if (!user) return;
    await updateInvoiceStatus(user.uid, invoiceId, "Paid");
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    if (!user || !confirm("Delete this invoice?")) return;
    await deleteInvoice(user.uid, invoiceId);
  };

  const handleToggleFollowup = async (id: string, done: boolean) => {
    if (!user) return;
    await toggleFollowup(user.uid, id, done);
  };

  const handleDeleteFollowup = async (id: string) => {
    if (!user || !confirm("Delete this follow-up?")) return;
    await deleteFollowup(user.uid, id);
  };

  const tabs = [
    { key: "notes",     label: `Notes (${(client.notes || []).length})` },
    { key: "invoices",  label: `Invoices (${clientInvoices.length})` },
    { key: "followups", label: `Follow-ups (${clientFollowups.length})` },
  ] as const;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center sm:justify-end z-50">
      <div className="bg-white w-full sm:w-[480px] sm:h-screen overflow-y-auto shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${avatarColor(client.name)}`}>
              {initials(client.name)}
            </div>
            <div>
              <div className="font-medium text-gray-900 text-sm">{client.name}</div>
              <div className="text-xs text-gray-400">{client.company}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onEdit}
              className="text-xs border border-gray-200 rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-50">
              Edit
            </button>
            <button onClick={onClose}
              className="text-gray-400 hover:text-gray-700 ml-1 text-lg leading-none">
              ×
            </button>
          </div>
        </div>

        {/* Key info grid */}
        <div className="px-6 py-4 grid grid-cols-2 gap-3 border-b border-gray-100 flex-shrink-0">
          <Info label="Status"><ClientBadge status={client.status} /></Info>
          <Info label="Value">
            <span className="text-sm font-medium text-gray-900">
              {client.value ? `$${client.value.toLocaleString()}` : "—"}
            </span>
          </Info>
          <Info label="Email">
            <a href={`mailto:${client.email}`} className="text-sm text-violet-600 hover:underline truncate">
              {client.email || "—"}
            </a>
          </Info>
          <Info label="Phone">
            <span className="text-sm text-gray-700">{client.phone || "—"}</span>
          </Info>
          <Info label="Project">
            <span className="text-sm text-gray-700">{client.project || "—"}</span>
          </Info>
          <Info label="Deadline">
            <span className="text-sm text-gray-700">{fmtDate(client.deadline)}</span>
          </Info>
          {clientInvoices.length > 0 && (
            <>
              <Info label="Invoiced">
                <span className="text-sm font-medium text-gray-900">
                  ${totalInvoiced.toLocaleString()}
                </span>
              </Info>
              <Info label="Collected">
                <span className="text-sm font-medium text-emerald-700">
                  ${totalPaid.toLocaleString()}
                </span>
              </Info>
            </>
          )}
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 flex-shrink-0 px-6">
          {tabs.map((t) => (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className={`py-3 mr-4 text-sm border-b-2 transition-colors ${
                activeTab === t.key
                  ? "border-violet-600 text-violet-700 font-medium"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">

          {/* Notes */}
          {activeTab === "notes" && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
                  placeholder="Add a note..."
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-violet-400"
                />
                <button onClick={handleAddNote} disabled={addingNote || !noteText.trim()}
                  className="bg-violet-600 text-white rounded-lg px-3 py-2 text-sm font-medium hover:bg-violet-700 disabled:opacity-40">
                  Add
                </button>
              </div>
              {[...(client.notes || [])].reverse().map((note, i) => (
                <div key={i} className="bg-gray-50 rounded-xl p-3 group">
                  <p className="text-sm text-gray-800">{note.text}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-gray-400">{fmtDate(note.date)}</span>
                    <button
                      onClick={() => handleRemoveNote(note)}
                      className="text-xs text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-600">
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              {(client.notes || []).length === 0 && (
                <p className="text-sm text-gray-400 text-center py-6">No notes yet.</p>
              )}
            </div>
          )}

          {/* Invoices */}
          {activeTab === "invoices" && (
            <div className="space-y-2">
              {clientInvoices.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-6">No invoices for this client.</p>
              )}
              {clientInvoices.map((inv) => {
                const overdue = inv.status !== "Paid" && inv.dueDate < today;
                return (
                  <div key={inv.id} className="border border-gray-100 rounded-xl p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{inv.description}</div>
                        <div className={`text-xs mt-0.5 ${overdue ? "text-red-500" : "text-gray-400"}`}>
                          Due {fmtDate(inv.dueDate)}{overdue ? " · Overdue" : ""}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-sm font-medium text-gray-900">
                          ${inv.amount.toLocaleString()}
                        </div>
                        <InvoiceBadge status={inv.status} />
                      </div>
                    </div>
                    {inv.status !== "Paid" && (
                      <div className="flex gap-2 mt-2">
                        <button onClick={() => handleMarkPaid(inv.id)}
                          className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg px-3 py-1 hover:bg-emerald-100">
                          Mark paid
                        </button>
                        <button onClick={() => handleDeleteInvoice(inv.id)}
                          className="text-xs text-red-400 border border-red-100 rounded-lg px-3 py-1 hover:bg-red-50">
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Follow-ups */}
          {activeTab === "followups" && (
            <div className="space-y-2">
              {clientFollowups.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-6">No open follow-ups.</p>
              )}
              {clientFollowups.map((f) => {
                const overdue = !f.done && f.dueDate < today;
                return (
                  <div key={f.id} className="flex items-center gap-3 border border-gray-100 rounded-xl p-3">
                    <input type="checkbox" checked={f.done}
                      onChange={(e) => handleToggleFollowup(f.id, e.target.checked)}
                      className="accent-violet-600 w-4 h-4 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm ${f.done ? "line-through text-gray-400" : "text-gray-800"}`}>
                        {f.note}
                      </div>
                      <div className={`text-xs mt-0.5 ${overdue ? "text-red-500" : "text-gray-400"}`}>
                        Due {fmtDate(f.dueDate)}{overdue ? " · Overdue" : ""}
                      </div>
                    </div>
                    <button onClick={() => handleDeleteFollowup(f.id)}
                      className="text-xs text-red-400 hover:text-red-600 flex-shrink-0">
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-gray-400 mb-0.5">{label}</div>
      {children}
    </div>
  );
}