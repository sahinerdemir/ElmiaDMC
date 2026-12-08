"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Search,
  Download,
  FileSpreadsheet,
  Eye,
  Trash2,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  X,
  CreditCard,
  Save,
  Pencil
} from "lucide-react";
import { G20DriverApplication, G20DriverStatus } from "@/types/g20Driver";

const STATUS_LABELS: Record<G20DriverStatus, string> = {
  pending: "Pending",
  vetting: "In Vetting",
  cleared: "Cleared",
  rejected: "Rejected"
};

const STATUS_STYLES: Record<G20DriverStatus, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  vetting: "bg-blue-50 text-blue-800 border-blue-200",
  cleared: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200"
};

export default function CRMG20DriversPage() {
  const [drivers, setDrivers] = useState<G20DriverApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<G20DriverStatus | "all">("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [editingPhoneValue, setEditingPhoneValue] = useState<string>("");
  const [savingPhoneId, setSavingPhoneId] = useState<string | null>(null);
  const [savedPhoneId, setSavedPhoneId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  const fetchDrivers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/crm/g20-drivers?t=${Date.now()}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.drivers)) {
        setDrivers(data.drivers);
      }
    } catch (err) {
      console.error("Error fetching G20 drivers:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartEditPhone = (driver: G20DriverApplication) => {
    setEditingPhoneId(driver.id);
    setEditingPhoneValue(driver.phone || "");
  };

  const handleSavePhone = async (id: string, currentSavedPhone?: string) => {
    const draft = editingPhoneValue.trim();
    if (draft === (currentSavedPhone || "").trim()) {
      setEditingPhoneId(null);
      return;
    }

    setSavingPhoneId(id);
    try {
      const res = await fetch(`/api/crm/g20-drivers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: draft })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDrivers((prev) => prev.map((d) => (d.id === id ? { ...d, phone: draft } : d)));
        setEditingPhoneId(null);
        setSavedPhoneId(id);
        setTimeout(() => {
          setSavedPhoneId((curr) => (curr === id ? null : curr));
        }, 2000);
      } else {
        alert(data.error || "Failed to save phone number.");
      }
    } catch (err) {
      console.error("Phone save error:", err);
      alert("Network error.");
    } finally {
      setSavingPhoneId(null);
    }
  };

  useEffect(() => {
    fetchDrivers();
    const handleFocus = () => fetchDrivers();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, []);

  const handleStatusChange = async (id: string, newStatus: G20DriverStatus) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/crm/g20-drivers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDrivers((prev) => prev.map((d) => (d.id === id ? { ...d, status: newStatus } : d)));
        window.dispatchEvent(new Event("crm_records_updated"));
      } else {
        alert(data.error || "Status update failed.");
      }
    } catch (err) {
      console.error("Status update error:", err);
      alert("Network error.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Permanently delete G20 vetting record for "${name}"?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/crm/g20-drivers?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setDrivers((prev) => prev.filter((d) => d.id !== id));
        window.dispatchEvent(new Event("crm_records_updated"));
      } else {
        alert("Failed to delete record.");
      }
    } catch (err) {
      console.error("Delete error:", err);
      alert("Network error.");
    }
  };

  const handleCopyFormLink = () => {
    const url = `${window.location.origin}/g20-drivers`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleExport = (format: "xlsx" | "csv") => {
    const statusParam = statusFilter !== "all" ? `&status=${statusFilter}` : "&status=active";
    window.location.href = `/api/crm/g20-drivers/export?format=${format}${statusParam}`;
  };

  const filteredDrivers = useMemo(() => {
    return drivers.filter((d) => {
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const fullName = `${d.firstName} ${d.middleName || ""} ${d.lastName}`.toLowerCase();
        return (
          fullName.includes(q) ||
          (d.phone || "").toLowerCase().includes(q) ||
          (d.driverLicenseNumber || "").toLowerCase().includes(q) ||
          (d.city || "").toLowerCase().includes(q) ||
          (d.state || "").toLowerCase().includes(q) ||
          (d.country || "").toLowerCase().includes(q) ||
          (d.passport || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [drivers, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    return {
      total: drivers.length,
      pending: drivers.filter((d) => d.status === "pending").length,
      vetting: drivers.filter((d) => d.status === "vetting").length,
      cleared: drivers.filter((d) => d.status === "cleared").length
    };
  }, [drivers]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-[#285735] mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>U.S. Secret Service Vetting Roster</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1a3822] tracking-tight">
            G20 Drivers
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Manage G20 Summit driver vetting records and export in the exact 15-column Secret Service format.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyFormLink}
            className="inline-flex items-center px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-[#285735] text-xs font-semibold text-gray-700 transition-all shadow-sm cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                <span className="text-emerald-700">Form Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 mr-1.5 text-gray-500" />
                <span>Copy /g20-drivers Link</span>
              </>
            )}
          </button>

          <Link
            href="/g20-drivers"
            target="_blank"
            className="inline-flex items-center px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-[#285735] text-xs font-semibold text-[#285735] transition-all shadow-sm"
          >
            <span>Open Form</span>
            <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
          </Link>

          <button
            type="button"
            onClick={() => handleExport("csv")}
            className="inline-flex items-center px-3.5 py-2 rounded-xl bg-white border border-[#b8dfbf] hover:bg-[#f2f8f3] text-xs font-bold text-[#1a3822] transition-all shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-[#285735]" />
            <span>USSS CSV</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport("xlsx")}
            className="inline-flex items-center px-4 py-2 rounded-xl bg-[#285735] hover:bg-[#1e4329] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#e5ece5] p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Records</span>
          <div className="text-2xl font-extrabold text-[#1a3822] mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-[#e5ece5] p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Pending</span>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">{stats.pending}</div>
        </div>
        <div className="bg-white rounded-2xl border border-[#e5ece5] p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">In Vetting</span>
          <div className="text-2xl font-extrabold text-blue-700 mt-1">{stats.vetting}</div>
        </div>
        <div className="bg-white rounded-2xl border border-[#e5ece5] p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Cleared</span>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.cleared}</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-[#e5ece5] p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, phone, license #, city, state, country..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f8faf8] border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#285735] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "pending", "vetting", "cleared", "rejected"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === st
                  ? "bg-[#1a3822] text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {st === "all" ? "All" : STATUS_LABELS[st]}
            </button>
          ))}

          <button
            type="button"
            onClick={fetchDrivers}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#e5ece5] shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-gray-500">Loading G20 driver records...</div>
        ) : filteredDrivers.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShieldCheck className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="text-sm font-semibold text-gray-700">No G20 driver records found</p>
            <p className="text-xs text-gray-500">
              Share <code className="bg-gray-100 px-1.5 py-0.5 rounded">/g20-drivers</code> with G20 fleet drivers to start collecting Secret Service vetting records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8faf8] border-b border-gray-200 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-4">Driver Name</th>
                  <th className="py-3.5 px-4">Phone</th>
                  <th className="py-3.5 px-4">City / State</th>
                  <th className="py-3.5 px-4">Citizen / Country</th>
                  <th className="py-3.5 px-4">DL Photos</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs sm:text-sm">
                {filteredDrivers.map((d) => {
                  const fullName = [d.firstName, d.middleName, d.lastName].filter(Boolean).join(" ");
                  return (
                    <tr key={d.id} className="hover:bg-[#fafcfa] transition-colors">
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/crm/g20-drivers/${d.id}`}
                          className="font-bold text-[#1a3822] hover:text-[#285735] hover:underline block"
                        >
                          {d.lastName}, {d.firstName} {d.middleName || ""}
                        </Link>
                        <span className="text-[11px] text-gray-400">
                          {new Date(d.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric"
                          })}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {editingPhoneId === d.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="tel"
                              autoFocus
                              value={editingPhoneValue}
                              onChange={(e) => setEditingPhoneValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  handleSavePhone(d.id, d.phone);
                                } else if (e.key === "Escape") {
                                  setEditingPhoneId(null);
                                }
                              }}
                              placeholder="(555) 000-0000"
                              disabled={savingPhoneId === d.id}
                              className="w-36 px-2.5 py-1.5 rounded-lg bg-white border border-[#285735] text-xs font-mono text-gray-900 placeholder-gray-400 focus:outline-none ring-2 ring-[#285735]/15"
                            />
                            <button
                              type="button"
                              onClick={() => handleSavePhone(d.id, d.phone)}
                              disabled={savingPhoneId === d.id}
                              className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-[#285735] hover:bg-[#1e4329] disabled:bg-gray-400 text-white text-[11px] font-bold transition-colors cursor-pointer"
                              title="Kaydet"
                            >
                              <Save className="w-3 h-3 mr-1" />
                              <span>{savingPhoneId === d.id ? "..." : "Save"}</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {d.phone ? (
                              <a
                                href={`tel:${d.phone}`}
                                className="font-mono text-xs font-medium text-gray-800 hover:text-[#285735] hover:underline"
                              >
                                {d.phone}
                              </a>
                            ) : (
                              <span className="text-xs text-gray-400 italic">—</span>
                            )}
                            {savedPhoneId === d.id ? (
                              <span
                                className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold"
                                title="Saved"
                              >
                                <Check className="w-3 h-3" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleStartEditPhone(d)}
                                className="inline-flex items-center px-2 py-1 rounded-lg bg-gray-100 hover:bg-[#eaf4ec] hover:text-[#285735] text-gray-600 text-[11px] font-semibold transition-colors cursor-pointer"
                                title="Edit Phone"
                              >
                                <Pencil className="w-3 h-3 mr-1" />
                                <span>Edit</span>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-gray-700">
                        {d.city}, <strong className="font-mono">{d.state}</strong>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            d.citizen === "Y"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}
                        >
                          {d.citizen} • {d.country}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                url: d.licenseFrontUrl,
                                title: `${fullName} — License Front`
                              })
                            }
                            className="inline-flex items-center px-2 py-1 rounded bg-[#f2f7f3] hover:bg-[#e1efe4] text-[#285735] text-[11px] font-semibold cursor-pointer"
                          >
                            <CreditCard className="w-3 h-3 mr-1" />
                            Front
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                url: d.licenseBackUrl,
                                title: `${fullName} — License Back`
                              })
                            }
                            className="inline-flex items-center px-2 py-1 rounded bg-[#f2f7f3] hover:bg-[#e1efe4] text-[#285735] text-[11px] font-semibold cursor-pointer"
                          >
                            Back
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={d.status}
                          disabled={updatingId === d.id}
                          onChange={(e) => handleStatusChange(d.id, e.target.value as G20DriverStatus)}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer focus:outline-none ${STATUS_STYLES[d.status]}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="vetting">In Vetting</option>
                          <option value="cleared">Cleared</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/crm/g20-drivers/${d.id}`}
                            className="p-2 rounded-lg bg-gray-100 hover:bg-[#285735] hover:text-white text-gray-600 transition-colors"
                            title="View Full Record"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(d.id, fullName)}
                            className="p-2 rounded-lg bg-red-50 hover:bg-red-600 hover:text-white text-red-600 transition-colors cursor-pointer"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Document Image Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200">
              <h3 className="text-sm font-bold text-[#1a3822]">{previewImage.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-gray-50 flex items-center justify-center min-h-[300px] max-h-[75vh] overflow-auto">
              {previewImage.url.startsWith("data:application/pdf") ||
              previewImage.url.toLowerCase().endsWith(".pdf") ? (
                <a
                  href={previewImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-[#285735] text-white text-xs font-bold"
                >
                  Open PDF Document
                </a>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewImage.url}
                  alt={previewImage.title}
                  className="max-w-full max-h-[68vh] object-contain rounded-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
