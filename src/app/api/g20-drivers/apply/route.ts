import { NextRequest, NextResponse } from "next/server";
import { addG20DriverApplication } from "@/lib/g20-drivers-storage";
import { sendG20DriverNotificationEmail } from "@/lib/email-service";
import { checkSpam } from "@/lib/anti-spam";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      firstName,
      middleName = "",
      lastName,
      dob,
      gender,
      phone,
      city,
      state,
      citizen,
      country,
      ssn = "",
      passport = "",
      alienNumber = "",
      driverLicenseNumber,
      licenseState,
      licenseFrontUrl,
      licenseBackUrl,
      certified = false,
      hp_fax_number = "",
      _ts
    } = body;

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    // Anti-Spam protection
    const spamCheck = checkSpam({
      honeypot: hp_fax_number,
      loadedAt: typeof _ts === "number" ? _ts : Number(_ts) || undefined,
      ip,
      name: `${firstName || ""} ${lastName || ""}`.trim(),
      email: "g20-driver@elmiadmc.com",
      message: `${city || ""} ${state || ""}`.trim()
    });

    if (spamCheck.isSpam) {
      if (spamCheck.isRateLimited) {
        return NextResponse.json(
          {
            success: false,
            error: "Too many submissions. Please wait a moment before trying again."
          },
          { status: 429 }
        );
      }
      return NextResponse.json({
        success: true,
        message: "G20 vetting record submitted successfully.",
        driverId: "filtered"
      });
    }

    // Validations
    if (!firstName || !String(firstName).trim()) {
      return NextResponse.json({ success: false, error: "First Name is required." }, { status: 400 });
    }
    if (!lastName || !String(lastName).trim()) {
      return NextResponse.json({ success: false, error: "Last Name is required." }, { status: 400 });
    }
    if (!dob || !String(dob).trim()) {
      return NextResponse.json({ success: false, error: "Date of Birth is required." }, { status: 400 });
    }
    if (gender !== "M" && gender !== "F") {
      return NextResponse.json({ success: false, error: "Gender (M/F) is required." }, { status: 400 });
    }
    const cleanPhoneDigits = String(phone || "").replace(/\D/g, "");
    if (cleanPhoneDigits.length < 10) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 10-digit phone number (e.g. (555) 000-0000)." },
        { status: 400 }
      );
    }
    if (!city || !String(city).trim()) {
      return NextResponse.json({ success: false, error: "City is required." }, { status: 400 });
    }
    if (!state || !String(state).trim()) {
      return NextResponse.json({ success: false, error: "State is required." }, { status: 400 });
    }
    if (citizen !== "Y" && citizen !== "N") {
      return NextResponse.json({ success: false, error: "U.S. Citizenship status (Y/N) is required." }, { status: 400 });
    }
    if (!country || !String(country).trim()) {
      return NextResponse.json({ success: false, error: "Country of Citizenship is required." }, { status: 400 });
    }

    const cleanSsn = String(ssn || "").replace(/\D/g, "");
    if (citizen === "Y" && cleanSsn.length !== 9) {
      return NextResponse.json(
        { success: false, error: "A valid 9-digit SSN is required for U.S. Citizens." },
        { status: 400 }
      );
    }
    if (citizen === "N") {
      if (cleanSsn.length > 0 && cleanSsn.length !== 9) {
        return NextResponse.json(
          { success: false, error: "If provided, SSN must be 9 digits." },
          { status: 400 }
        );
      }
      if (!String(passport || "").trim() && !String(alienNumber || "").trim() && cleanSsn.length !== 9) {
        return NextResponse.json(
          { success: false, error: "Non-U.S. Citizens must provide a Passport Number, A#, or SSN." },
          { status: 400 }
        );
      }
    }

    if (!driverLicenseNumber || !String(driverLicenseNumber).trim()) {
      return NextResponse.json({ success: false, error: "Driver's License Number is required." }, { status: 400 });
    }
    if (!licenseState || !String(licenseState).trim()) {
      return NextResponse.json({ success: false, error: "License Issuing State is required." }, { status: 400 });
    }
    if (!licenseFrontUrl || !String(licenseFrontUrl).trim()) {
      return NextResponse.json({ success: false, error: "Driver's License Front photo is required." }, { status: 400 });
    }
    if (!licenseBackUrl || !String(licenseBackUrl).trim()) {
      return NextResponse.json({ success: false, error: "Driver's License Back photo is required." }, { status: 400 });
    }
    if (!certified) {
      return NextResponse.json(
        { success: false, error: "Certification and vetting consent is required." },
        { status: 400 }
      );
    }

    const newDriver = await addG20DriverApplication({
      firstName: String(firstName).trim(),
      middleName: String(middleName || "").trim() || undefined,
      lastName: String(lastName).trim(),
      dob: String(dob).trim(),
      gender,
      phone: String(phone).trim(),
      city: String(city).trim(),
      state: String(state).trim().toUpperCase(),
      citizen,
      country: String(country).trim().toUpperCase(),
      ssn: cleanSsn || undefined,
      passport: String(passport || "").trim().toUpperCase() || undefined,
      alienNumber: String(alienNumber || "").trim().toUpperCase() || undefined,
      driverLicenseNumber: String(driverLicenseNumber).trim().toUpperCase(),
      licenseState: String(licenseState).trim().toUpperCase(),
      licenseFrontUrl: String(licenseFrontUrl).trim(),
      licenseBackUrl: String(licenseBackUrl).trim(),
      certified: Boolean(certified)
    });

    try {
      await sendG20DriverNotificationEmail(newDriver);
    } catch (emailErr) {
      console.error("[G20DriverApplyRoute] Email notification error:", emailErr);
    }

    return NextResponse.json({
      success: true,
      message: "G20 vetting record submitted successfully.",
      driverId: newDriver.id
    });
  } catch (error) {
    console.error("[G20DriverApplyRoute] Error processing G20 driver application:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process G20 driver vetting submission." },
      { status: 500 }
    );
  }
}
