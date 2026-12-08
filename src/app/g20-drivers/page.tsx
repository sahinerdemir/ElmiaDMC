"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  Upload,
  CheckCircle2,
  AlertCircle,
  X,
  Send,
  Camera,
  ShieldCheck,
  Eye,
  EyeOff,
  Lock
} from "lucide-react";
import { G20_US_STATES, G20_COUNTRIES } from "@/data/g20Codes";

const INITIAL_FORM_STATE = {
  // 1. Personal Information
  firstName: "",
  middleName: "",
  lastName: "",
  dob: "",
  gender: "" as "" | "M" | "F",
  phone: "",
  city: "",
  state: "FL",

  // 2. Citizenship & Security Vetting
  citizen: "Y" as "Y" | "N",
  country: "US",
  ssn: "",
  passport: "",
  alienNumber: "",

  // 3. Driver's License
  driverLicenseNumber: "",
  licenseState: "FL",

  // 4. Certification
  certified: false,

  // Anti-spam honeypot
  hp_fax_number: ""
};

export default function G20DriverApplicationPage() {
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [showSSN, setShowSSN] = useState(false);
  const [loadedAt] = useState<number>(() => Date.now());

  // Driver's License photos (Required: Front & Back)
  const [licenseFrontFile, setLicenseFrontFile] = useState<File | null>(null);
  const [licenseFrontPreview, setLicenseFrontPreview] = useState<string | null>(null);
  const [licenseBackFile, setLicenseBackFile] = useState<File | null>(null);
  const [licenseBackPreview, setLicenseBackPreview] = useState<string | null>(null);

  const licenseFrontInputRef = useRef<HTMLInputElement>(null);
  const licenseBackInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdDriverId, setCreatedDriverId] = useState<string>("");

  const ALLOWED_EXTS = ["jpg", "jpeg", "png", "pdf"];
  const ALLOWED_MIMES = ["image/jpeg", "image/png", "application/pdf"];

  const validateFile = (file: File): boolean => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_EXTS.includes(ext) && !ALLOWED_MIMES.includes(file.type)) {
      setErrorMsg("Invalid file format. Only JPG, PNG, and PDF files are accepted.");
      return false;
    }
    const MAX_SIZE = 12 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setErrorMsg("File exceeds the 12MB size limit.");
      return false;
    }
    return true;
  };

  // Format US Phone Number as (305) 555-0199
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
    let formatted = "";
    if (digits.length === 0) {
      formatted = "";
    } else if (digits.length <= 3) {
      formatted = `(${digits}`;
    } else if (digits.length <= 6) {
      formatted = `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    } else {
      formatted = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    }
    setFormData((prev) => ({ ...prev, phone: formatted }));
    if (errorMsg && digits.length === 10) {
      setErrorMsg(null);
    }
  };

  // Format SSN as XXX-XX-XXXX
  const handleSSNChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
    let formatted = digits;
    if (digits.length > 5) {
      formatted = `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
    } else if (digits.length > 3) {
      formatted = `${digits.slice(0, 3)}-${digits.slice(3)}`;
    }
    setFormData((prev) => ({ ...prev, ssn: formatted }));
    if (errorMsg && digits.length === 9) {
      setErrorMsg(null);
    }
  };

  const handleCitizenChange = (value: "Y" | "N") => {
    setFormData((prev) => ({
      ...prev,
      citizen: value,
      country: value === "Y" ? "US" : prev.country === "US" ? "" : prev.country
    }));
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    side: "front" | "back"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    if (!validateFile(file)) {
      e.target.value = "";
      return;
    }

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const previewUrl = isPdf ? "pdf" : URL.createObjectURL(file);

    if (side === "front") {
      setLicenseFrontFile(file);
      setLicenseFrontPreview(previewUrl);
    } else {
      setLicenseBackFile(file);
      setLicenseBackPreview(previewUrl);
    }
  };

  const handleFileUpload = async (file: File, side: string): Promise<string> => {
    const data = new FormData();
    data.append("file", file);
    data.append("side", side);

    const res = await fetch("/api/drivers/upload", {
      method: "POST",
      body: data
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.error || `Failed to upload ${file.name}.`);
    }

    const json = await res.json();
    if (!json.success || !json.url) {
      throw new Error(json.error || `Failed to upload ${file.name}.`);
    }

    return json.url;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // 1. Personal Information
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setErrorMsg("Please enter your legal First Name and Last Name.");
      return;
    }

    if (!formData.dob.trim()) {
      setErrorMsg("Please enter your Date of Birth.");
      return;
    }

    const dobDate = new Date(formData.dob);
    const today = new Date();
    let age = today.getFullYear() - dobDate.getFullYear();
    const m = today.getMonth() - dobDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) {
      age--;
    }
    if (isNaN(dobDate.getTime()) || age < 21 || age > 95) {
      setErrorMsg("Driver must be at least 21 years of age for G20 fleet operations.");
      return;
    }

    if (formData.gender !== "M" && formData.gender !== "F") {
      setErrorMsg("Please select your Gender.");
      return;
    }

    const cleanPhone = formData.phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setErrorMsg("Please enter a complete 10-digit phone number (e.g. (555) 000-0000).");
      return;
    }

    if (!formData.city.trim()) {
      setErrorMsg("Please enter your City.");
      return;
    }

    if (!formData.state.trim()) {
      setErrorMsg("Please select your State.");
      return;
    }

    // 2. Citizenship & Security Clearance
    if (!formData.country.trim()) {
      setErrorMsg("Please select your Country of Citizenship.");
      return;
    }

    const ssnDigits = formData.ssn.replace(/\D/g, "");
    if (formData.citizen === "Y") {
      if (ssnDigits.length !== 9) {
        setErrorMsg("Please enter a valid 9-digit Social Security Number (SSN).");
        return;
      }
    } else {
      if (ssnDigits.length > 0 && ssnDigits.length !== 9) {
        setErrorMsg("If providing an SSN, please enter all 9 digits.");
        return;
      }
      if (!formData.passport.trim() && !formData.alienNumber.trim() && ssnDigits.length !== 9) {
        setErrorMsg(
          "Non-U.S. Citizens must provide at least a Passport Number, Alien Registration Number (A#), or SSN."
        );
        return;
      }
    }

    // 3. Driver's License
    if (!formData.driverLicenseNumber.trim()) {
      setErrorMsg("Please enter your Driver's License Number.");
      return;
    }

    if (!formData.licenseState.trim()) {
      setErrorMsg("Please select the issuing state of your Driver's License.");
      return;
    }

    if (!licenseFrontFile) {
      setErrorMsg("Please upload a clear photo of the FRONT of your Driver's License.");
      return;
    }

    if (!licenseBackFile) {
      setErrorMsg("Please upload a clear photo of the BACK of your Driver's License.");
      return;
    }

    // 4. Certification
    if (!formData.certified) {
      setErrorMsg("Please confirm the accuracy and security vetting consent checkbox before submitting.");
      return;
    }

    setIsSubmitting(true);

    try {
      setUploadProgress("Uploading Driver's License (Front)...");
      const licenseFrontUrl = await handleFileUpload(licenseFrontFile, "g20-license-front");

      setUploadProgress("Uploading Driver's License (Back)...");
      const licenseBackUrl = await handleFileUpload(licenseBackFile, "g20-license-back");

      setUploadProgress("Submitting G20 vetting record securely...");
      const res = await fetch("/api/g20-drivers/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          middleName: formData.middleName.trim(),
          lastName: formData.lastName.trim(),
          dob: formData.dob.trim(),
          gender: formData.gender,
          phone: formData.phone.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          citizen: formData.citizen,
          country: formData.country.trim(),
          ssn: ssnDigits,
          passport: formData.passport.trim(),
          alienNumber: formData.alienNumber.trim(),
          driverLicenseNumber: formData.driverLicenseNumber.trim().toUpperCase(),
          licenseState: formData.licenseState.trim(),
          licenseFrontUrl,
          licenseBackUrl,
          certified: formData.certified,
          hp_fax_number: formData.hp_fax_number,
          _ts: loadedAt
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit registration. Please try again.");
      }

      setCreatedDriverId(data.driverId || "");
      setIsSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
      setUploadProgress("");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Subpage Header Banner */}
      <section className="relative pt-14 pb-10 sm:pt-16 sm:pb-12 flex flex-col justify-center bg-[#0e1710] border-b border-[#1a3320] overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/car-hero-img.jpg"
            alt="ELMIA DMC G20 Executive Fleet"
            fill
            priority
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0e1710] via-[#0e1710]/80 to-black/80" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <nav className="flex items-center space-x-2 text-xs text-white/70 mb-4">
            <Link href="/" className="hover:text-[#61CE70] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3 h-3 text-white/40" />
            <span className="text-[#61CE70] font-semibold">G20 Driver Vetting Form</span>
          </nav>

          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#1b3d24]/90 border border-[#2e623b] text-[11px] font-bold uppercase tracking-wider text-[#61CE70] mb-4">
            <ShieldCheck className="w-3.5 h-3.5 text-[#61CE70]" />
            <span>G20 Summit Accreditation &amp; Security Clearance</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-normal text-white tracking-tight leading-tight mb-3 font-heading">
            G20 Driver Vetting Form
          </h1>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed font-normal max-w-2xl">
            Official security vetting intake form for ELMIA DMC G20 Summit fleet drivers. All details must match your government-issued identification exactly for U.S. Secret Service clearance.
          </p>
        </div>
      </section>

      {/* Main Light Form Section */}
      <section className="py-12 sm:py-16 bg-[#fcfdfc] border-t border-[#e7ede7]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          {isSuccess ? (
            /* Success State */
            <div className="bg-white border border-[#e5ece5] rounded-2xl p-8 sm:p-12 text-center shadow-sm">
              <div className="w-16 h-16 rounded-full bg-[#eaf4ec] border border-[#285735] flex items-center justify-center mx-auto mb-5 text-[#285735]">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1a3822] mb-3">
                G20 Vetting Form Submitted
              </h2>
              <p className="text-sm sm:text-base text-[#555555] max-w-md mx-auto leading-relaxed mb-6">
                Thank you, <strong className="text-[#1a3822]">{formData.firstName} {formData.lastName}</strong>. Your G20 security vetting information and driver&apos;s license documents have been securely recorded.
              </p>

              {createdDriverId && (
                <div className="bg-[#f8faf8] border border-gray-200 rounded-xl p-3.5 max-w-sm mx-auto mb-6 text-xs text-[#555555]">
                  Vetting Reference ID: <strong className="text-[#1a3822] font-mono">{createdDriverId}</strong>
                </div>
              )}

              <p className="text-xs text-[#666666] mb-8 max-w-md mx-auto">
                Our G20 operations coordinator will process your information for security clearance submission.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/"
                  className="w-full sm:w-auto px-6 py-3 bg-[#285735] hover:bg-[#1f4429] text-white font-semibold text-xs rounded-xl transition-all shadow-sm"
                >
                  Return to Home
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setIsSuccess(false);
                    setFormData(INITIAL_FORM_STATE);
                    setLicenseFrontFile(null);
                    setLicenseFrontPreview(null);
                    setLicenseBackFile(null);
                    setLicenseBackPreview(null);
                    setShowSSN(false);
                  }}
                  className="w-full sm:w-auto px-6 py-3 bg-[#f8faf8] hover:bg-gray-100 text-[#444444] border border-gray-200 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Submit Another Driver
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#e5ece5] rounded-2xl p-6 sm:p-10 shadow-sm">
              {/* Security Notice Banner */}
              <div className="mb-8 p-4 rounded-xl bg-[#f4f8f4] border border-[#d6e6d8] flex items-start space-x-3">
                <Lock className="w-5 h-5 text-[#285735] shrink-0 mt-0.5" />
                <div className="text-xs text-[#3a4f3f] leading-relaxed">
                  <strong className="text-[#1a3822] block mb-0.5">Confidential Vetting Submission</strong>
                  Information collected on this form is used strictly for G20 Summit security clearance and U.S. Secret Service background vetting. Enter all names and ID numbers exactly as printed on your official documents.
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Honeypot */}
                <div className="hidden" aria-hidden="true">
                  <input
                    type="text"
                    name="hp_fax_number"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formData.hp_fax_number}
                    onChange={(e) => setFormData({ ...formData, hp_fax_number: e.target.value })}
                  />
                </div>

                {/* Error Banner */}
                {errorMsg && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* 1. PERSONAL INFORMATION */}
                <div>
                  <h2 className="text-base font-bold text-[#1a3822] pb-3 border-b border-[#e7ede7] mb-5">
                    1. Personal Information
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        First Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        placeholder="John"
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white text-sm transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Middle Name <span className="text-gray-400 font-normal normal-case">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={formData.middleName}
                        onChange={(e) => setFormData({ ...formData, middleName: e.target.value })}
                        placeholder="Middle Name or Initial"
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white text-sm transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        placeholder="Doe"
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white text-sm transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Date of Birth (DOB) *
                      </label>
                      <input
                        type="date"
                        required
                        value={formData.dob}
                        onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] focus:outline-none focus:border-[#285735] focus:bg-white text-sm transition-all cursor-pointer"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Gender *
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, gender: "M" })}
                          className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                            formData.gender === "M"
                              ? "bg-[#285735] text-white border-[#285735] shadow-sm"
                              : "bg-[#f8faf8] text-[#444444] border-gray-200 hover:border-[#285735]"
                          }`}
                        >
                          Male (M)
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, gender: "F" })}
                          className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                            formData.gender === "F"
                              ? "bg-[#285735] text-white border-[#285735] shadow-sm"
                              : "bg-[#f8faf8] text-[#444444] border-gray-200 hover:border-[#285735]"
                          }`}
                        >
                          Female (F)
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        placeholder="e.g. Miami, Springfield"
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white text-sm transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        State *
                      </label>
                      <select
                        required
                        value={formData.state}
                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] focus:outline-none focus:border-[#285735] focus:bg-white text-sm transition-all cursor-pointer"
                      >
                        <option value="">Select State</option>
                        {G20_US_STATES.map((st) => (
                          <option key={st.code} value={st.code}>
                            {st.code} — {st.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={handlePhoneChange}
                        placeholder="(555) 000-0000"
                        maxLength={14}
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white text-sm font-mono transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. CITIZENSHIP & SECURITY CLEARANCE */}
                <div>
                  <h2 className="text-base font-bold text-[#1a3822] pb-3 border-b border-[#e7ede7] mb-5">
                    2. Citizenship &amp; Identification Numbers
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        U.S. Citizen? *
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => handleCitizenChange("Y")}
                          className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                            formData.citizen === "Y"
                              ? "bg-[#285735] text-white border-[#285735] shadow-sm"
                              : "bg-[#f8faf8] text-[#444444] border-gray-200 hover:border-[#285735]"
                          }`}
                        >
                          Yes (Y)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCitizenChange("N")}
                          className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                            formData.citizen === "N"
                              ? "bg-[#285735] text-white border-[#285735] shadow-sm"
                              : "bg-[#f8faf8] text-[#444444] border-gray-200 hover:border-[#285735]"
                          }`}
                        >
                          No (N)
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Country of Citizenship *
                      </label>
                      <select
                        required
                        value={formData.country}
                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] focus:outline-none focus:border-[#285735] focus:bg-white text-sm transition-all cursor-pointer"
                      >
                        <option value="">Select Country</option>
                        {G20_COUNTRIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name} ({c.code})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Social Security Number (SSN){" "}
                        {formData.citizen === "Y" ? (
                          "*"
                        ) : (
                          <span className="text-gray-400 font-normal normal-case">(If applicable)</span>
                        )}
                      </label>
                      <div className="relative">
                        <input
                          type={showSSN ? "text" : "password"}
                          inputMode="numeric"
                          required={formData.citizen === "Y"}
                          value={formData.ssn}
                          onChange={handleSSNChange}
                          placeholder="XXX-XX-XXXX"
                          maxLength={11}
                          autoComplete="off"
                          className="w-full px-4 py-3 pr-12 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white text-sm font-mono transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSSN((prev) => !prev)}
                          aria-label={showSSN ? "Hide SSN" : "Show SSN"}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 hover:text-[#285735] transition-colors cursor-pointer"
                        >
                          {showSSN ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Passport Number{" "}
                        <span className="text-gray-400 font-normal normal-case">
                          {formData.citizen === "N" ? "(Recommended for Non-U.S. Citizens)" : "(Optional)"}
                        </span>
                      </label>
                      <input
                        type="text"
                        value={formData.passport}
                        onChange={(e) => setFormData({ ...formData, passport: e.target.value.toUpperCase() })}
                        placeholder="Passport #"
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white text-sm font-mono uppercase transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Alien Registration Number (A#){" "}
                        <span className="text-gray-400 font-normal normal-case">
                          {formData.citizen === "N" ? "(If applicable)" : "(Optional)"}
                        </span>
                      </label>
                      <input
                        type="text"
                        value={formData.alienNumber}
                        onChange={(e) => setFormData({ ...formData, alienNumber: e.target.value.toUpperCase() })}
                        placeholder="e.g. A123456789"
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white text-sm font-mono uppercase transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. DRIVER'S LICENSE INFORMATION & PHOTOS */}
                <div>
                  <h2 className="text-base font-bold text-[#1a3822] pb-3 border-b border-[#e7ede7] mb-5">
                    3. Driver&apos;s License Information
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Driver&apos;s License Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.driverLicenseNumber}
                        onChange={(e) =>
                          setFormData({ ...formData, driverLicenseNumber: e.target.value.toUpperCase() })
                        }
                        placeholder="e.g. A66162780"
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] placeholder-gray-400 focus:outline-none focus:border-[#285735] focus:bg-white text-sm font-mono uppercase transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        License Issuing State *
                      </label>
                      <select
                        required
                        value={formData.licenseState}
                        onChange={(e) => setFormData({ ...formData, licenseState: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#f8faf8] border border-gray-200 text-[#222222] focus:outline-none focus:border-[#285735] focus:bg-white text-sm transition-all cursor-pointer"
                      >
                        <option value="">Select Issuing State</option>
                        {G20_US_STATES.map((st) => (
                          <option key={st.code} value={st.code}>
                            {st.code} — {st.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Driver's License Photos (Front & Back Required) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {/* Front Photo */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Driver&apos;s License — FRONT *
                      </label>
                      <input
                        ref={licenseFrontInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                        onChange={(e) => handleFileChange(e, "front")}
                        className="hidden"
                      />

                      {licenseFrontFile ? (
                        <div className="relative rounded-xl border border-[#b8dfbf] bg-[#f4f8f4] p-3">
                          <button
                            type="button"
                            onClick={() => {
                              setLicenseFrontFile(null);
                              setLicenseFrontPreview(null);
                              if (licenseFrontInputRef.current) licenseFrontInputRef.current.value = "";
                            }}
                            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:text-red-600 shadow-sm cursor-pointer z-10"
                          >
                            <X className="w-4 h-4" />
                          </button>

                          {licenseFrontPreview === "pdf" ? (
                            <div className="h-36 flex flex-col items-center justify-center text-[#285735]">
                              <Upload className="w-8 h-8 mb-2" />
                              <span className="text-xs font-semibold text-center px-2 truncate max-w-full">
                                {licenseFrontFile.name}
                              </span>
                            </div>
                          ) : (
                            <div className="relative h-36 w-full rounded-lg overflow-hidden bg-white">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={licenseFrontPreview || ""}
                                alt="Driver License Front Preview"
                                className="w-full h-full object-contain"
                              />
                            </div>
                          )}
                          <p className="text-[11px] text-[#285735] font-medium mt-2 truncate">
                            ✓ {licenseFrontFile.name}
                          </p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => licenseFrontInputRef.current?.click()}
                          className="w-full h-40 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#285735] bg-[#f8faf8] hover:bg-[#f2f7f3] flex flex-col items-center justify-center p-4 transition-all cursor-pointer"
                        >
                          <Camera className="w-7 h-7 text-[#285735] mb-2" />
                          <span className="text-xs font-bold text-[#1a3822]">Upload Front Photo</span>
                          <span className="text-[11px] text-gray-500 mt-1">JPG, PNG, or PDF (max 12MB)</span>
                        </button>
                      )}
                    </div>

                    {/* Back Photo */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#444444] mb-2">
                        Driver&apos;s License — BACK *
                      </label>
                      <input
                        ref={licenseBackInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                        onChange={(e) => handleFileChange(e, "back")}
                        className="hidden"
                      />

                      {licenseBackFile ? (
                        <div className="relative rounded-xl border border-[#b8dfbf] bg-[#f4f8f4] p-3">
                          <button
                            type="button"
                            onClick={() => {
                              setLicenseBackFile(null);
                              setLicenseBackPreview(null);
                              if (licenseBackInputRef.current) licenseBackInputRef.current.value = "";
                            }}
                            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:text-red-600 shadow-sm cursor-pointer z-10"
                          >
                            <X className="w-4 h-4" />
                          </button>

                          {licenseBackPreview === "pdf" ? (
                            <div className="h-36 flex flex-col items-center justify-center text-[#285735]">
                              <Upload className="w-8 h-8 mb-2" />
                              <span className="text-xs font-semibold text-center px-2 truncate max-w-full">
                                {licenseBackFile.name}
                              </span>
                            </div>
                          ) : (
                            <div className="relative h-36 w-full rounded-lg overflow-hidden bg-white">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={licenseBackPreview || ""}
                                alt="Driver License Back Preview"
                                className="w-full h-full object-contain"
                              />
                            </div>
                          )}
                          <p className="text-[11px] text-[#285735] font-medium mt-2 truncate">
                            ✓ {licenseBackFile.name}
                          </p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => licenseBackInputRef.current?.click()}
                          className="w-full h-40 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#285735] bg-[#f8faf8] hover:bg-[#f2f7f3] flex flex-col items-center justify-center p-4 transition-all cursor-pointer"
                        >
                          <Camera className="w-7 h-7 text-[#285735] mb-2" />
                          <span className="text-xs font-bold text-[#1a3822]">Upload Back Photo</span>
                          <span className="text-[11px] text-gray-500 mt-1">JPG, PNG, or PDF (max 12MB)</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 4. CERTIFICATION & CONSENT */}
                <div className="pt-2 border-t border-[#e7ede7]">
                  <label className="flex items-start space-x-3 cursor-pointer p-4 rounded-xl bg-[#f8faf8] border border-gray-200 hover:border-[#285735] transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.certified}
                      onChange={(e) => setFormData({ ...formData, certified: e.target.checked })}
                      className="mt-1 h-4 w-4 rounded border-gray-300 text-[#285735] focus:ring-[#285735] cursor-pointer"
                    />
                    <span className="text-xs text-[#444444] leading-relaxed">
                      I certify that all information provided above is true, complete, and matches my official government-issued identification. I authorize ELMIA DMC to submit this information to the U.S. Secret Service and authorized G20 Summit security agencies for background vetting and event clearance. *
                    </span>
                  </label>
                </div>

                {/* SUBMIT BUTTON */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 px-6 rounded-xl bg-[#285735] hover:bg-[#1e4329] disabled:bg-gray-400 text-white font-bold text-sm uppercase tracking-wider flex items-center justify-center space-x-2 transition-all shadow-md cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        <span>{uploadProgress || "Submitting..."}</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Submit G20 Driver Vetting Form</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
