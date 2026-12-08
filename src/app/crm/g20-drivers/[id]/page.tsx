"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeOff,
  Trash2,
  Save,
  ExternalLink,
  CreditCard,
  CheckCircle2
} from "lucide-react";
import { G20DriverApplication, G20DriverStatus } from "@/types/g20Driver";
import { maskSSN, formatSSNDisplay } from "@/data/g20Codes";

export default function CRMG20DriverDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params?.id || "");

  const [driver, setDriver] = useState<G20DriverApplication | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [revealPII, setRevealPII] = useState(false);
  const [status, setStatus] = useState<G20DriverStatus>("pending");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/crm/g20-drivers/${id}?t=${Date.now()}`, { cache: "no-store" });
        const data = await res.json();
        if (res.ok && data.success && data.driver) {
          setDriver(data.driver);
          setStatus(data.driver.status);
          setPhone(data.driver.phone || "");
          setNotes(data.driver.notes || "");
        }
      } catch (err) {
        console.error("Failed to load G20 driver:", err);
      } finally {
        setIsLoading(false);
      }
    }
    if (id) load();
  }, [id]);

  const handleSave = async () => {
    setIsSaving(true);
    setSavedNotice(false);
    try {
      const res = await fetch(`/api/crm/g20-drivers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, phone: phone.trim(), notes })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDriver(data.driver);
        setSavedNotice(true);
        window.dispatchEvent(new Event("crm_records_updated"));
        setTimeout(() => setSavedNotice(false), 2500);
      } else {
        alert(data.error || "Failed to save changes.");
      }
    } catch (err) {
      console.error("Save error:", err);
      alert("Network error.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!driver) return;
    if (!window.confirm(`Permanently delete G20 vetting record for ${driver.firstName} ${driver.lastName}?`)) {
      return;
    }
    const res = await fetch(`/api/crm/g20-drivers?id=${driver.id}`, { method: "DELETE" });
    if (res.ok) {
      window.dispatchEvent(new Event("crm_records_updated"));
      router.push("/crm/g20-drivers");
    } else {
      alert("Failed to delete record.");
    }
  };

  if (isLoading) {
    return <div className="p-8 text-sm text-gray-500">Loading G20 driver record...</div>;
  }

  if (!driver) {
    return (
      <div className="p-8 space-y-4">
        <p className="text-sm font-semibold text-red-600">G20 driver record not found.</p>
        <Link href="/crm/g20-drivers" className="text-xs font-bold text-[#285735] hover:underline">
          ← Back to G20 Drivers
        </Link>
      </div>
    );
  }

  const fullName = [driver.firstName, driver.middleName, driver.lastName].filter(Boolean).join(" ");

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/crm/g20-drivers"
            className="inline-flex items-center text-xs font-bold text-[#285735] hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            <span>Back to G20 Drivers</span>
          </Link>
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-[#285735]" />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1a3822]">{fullName}</h1>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 font-mono">
            ID: {driver.id} • Submitted {new Date(driver.createdAt).toLocaleString("en-US")}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setRevealPII((prev) => !prev)}
            className="inline-flex items-center px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-[#285735] text-xs font-bold text-gray-700 shadow-sm cursor-pointer"
          >
            {revealPII ? (
              <>
                <EyeOff className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                <span>Hide Sensitive PII</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 mr-1.5 text-[#285735]" />
                <span>Reveal SSN / IDs</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Exact 15 Secret Service Fields */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-[#e5ece5] p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#285735] pb-3 border-b border-gray-100 mb-4">
              Secret Service (USSS) Vetting Fields
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Last_Name</dt>
                <dd className="font-semibold text-gray-900 mt-0.5">{driver.lastName}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">First_Name</dt>
                <dd className="font-semibold text-gray-900 mt-0.5">{driver.firstName}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Middle_Name</dt>
                <dd className="font-semibold text-gray-900 mt-0.5">{driver.middleName || "—"}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">DOB</dt>
                <dd className="font-mono font-semibold text-gray-900 mt-0.5">{driver.dob}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">SSN</dt>
                <dd className="font-mono font-semibold text-gray-900 mt-0.5">
                  {revealPII ? formatSSNDisplay(driver.ssn) : maskSSN(driver.ssn)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Citizen</dt>
                <dd className="font-semibold text-gray-900 mt-0.5">
                  {driver.citizen === "Y" ? "Y (U.S. Citizen)" : "N (Non-U.S. Citizen)"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Country</dt>
                <dd className="font-mono font-semibold text-gray-900 mt-0.5">{driver.country}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Gender</dt>
                <dd className="font-semibold text-gray-900 mt-0.5">
                  {driver.gender === "M" ? "M (Male)" : "F (Female)"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">City</dt>
                <dd className="font-semibold text-gray-900 mt-0.5">{driver.city}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">State</dt>
                <dd className="font-mono font-semibold text-gray-900 mt-0.5">{driver.state}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Driver</dt>
                <dd className="font-mono font-semibold text-[#285735] mt-0.5">{driver.driver}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Driver_License#</dt>
                <dd className="font-mono font-semibold text-gray-900 mt-0.5">{driver.driverLicenseNumber}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">License_State</dt>
                <dd className="font-mono font-semibold text-gray-900 mt-0.5">{driver.licenseState}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Passport</dt>
                <dd className="font-mono font-semibold text-gray-900 mt-0.5">
                  {driver.passport ? (revealPII ? driver.passport : "••••••••") : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">A#</dt>
                <dd className="font-mono font-semibold text-gray-900 mt-0.5">
                  {driver.alienNumber ? (revealPII ? driver.alienNumber : "••••••••") : "—"}
                </dd>
              </div>
            </dl>
          </div>

          {/* Driver's License Photos */}
          <div className="bg-white rounded-2xl border border-[#e5ece5] p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#285735] pb-3 border-b border-gray-100 mb-4 flex items-center">
              <CreditCard className="w-4 h-4 mr-2" />
              <span>Driver&apos;s License Verification Photos</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: "License Front", url: driver.licenseFrontUrl },
                { label: "License Back", url: driver.licenseBackUrl }
              ].map((doc) => (
                <div key={doc.label} className="rounded-xl border border-gray-200 overflow-hidden bg-[#f8faf8]">
                  <div className="px-3.5 py-2 border-b border-gray-200 flex items-center justify-between bg-white">
                    <span className="text-xs font-bold text-[#1a3822]">{doc.label}</span>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-[11px] font-semibold text-[#285735] hover:underline"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3 ml-1" />
                    </a>
                  </div>
                  <div className="p-3 h-52 flex items-center justify-center">
                    {doc.url.startsWith("data:application/pdf") || doc.url.toLowerCase().endsWith(".pdf") ? (
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-lg bg-[#285735] text-white text-xs font-bold"
                      >
                        View PDF
                      </a>
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={doc.url}
                        alt={doc.label}
                        className="max-h-full max-w-full object-contain rounded"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Status & Internal Notes */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#e5ece5] p-6 shadow-sm space-y-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#285735] pb-3 border-b border-gray-100">
              Vetting Status &amp; Notes
            </h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 000-0000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8faf8] border border-gray-200 text-sm font-mono text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                Clearance Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as G20DriverStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8faf8] border border-gray-200 text-sm font-semibold text-gray-900 focus:outline-none focus:border-[#285735]"
              >
                <option value="pending">Pending Review</option>
                <option value="vetting">Submitted / In Vetting</option>
                <option value="cleared">Cleared by USSS</option>
                <option value="rejected">Rejected / Not Cleared</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                Internal Operations Notes
              </label>
              <textarea
                rows={5}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add USSS batch submission date, clearance confirmation notes, etc."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8faf8] border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#285735] resize-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="w-full py-3 px-4 rounded-xl bg-[#285735] hover:bg-[#1e4329] disabled:bg-gray-400 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? "Saving..." : "Save Changes"}</span>
            </button>

            {savedNotice && (
              <div className="flex items-center justify-center space-x-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg py-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Saved successfully</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
