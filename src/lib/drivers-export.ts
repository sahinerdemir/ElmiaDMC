import ExcelJS from "exceljs";
import { DriverApplication } from "@/types/driver";

const DRIVER_HEADERS = [
  "ID",
  "Application Date",
  "First Name",
  "Last Name",
  "Date of Birth",
  "Phone",
  "Email",
  "Address",
  "Professional Driving (Years)",
  "Chauffeur Driving (Years)",
  "Worked for Limo Co",
  "Previous Company",
  "License Number",
  "License State",
  "License Expiration",
  "License Front URL",
  "License Back URL",
  "Has Limo Certified SUV",
  "SUV Make",
  "SUV Model",
  "SUV Year",
  "SUV Colour",
  "Has For-Hire License (Hack)",
  "For-Hire License Number",
  "For-Hire License Expiration",
  "For-Hire License Front URL",
  "For-Hire License Back URL",
  "Availability",
  "Preferred Hours",
  "Languages",
  "Status",
  "Notes"
];

function mapDriverToRow(d: DriverApplication): string[] {
  const formattedDate = new Date(d.createdAt).toLocaleString("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });

  const statusMap = {
    pending: "Pending",
    reviewed: "Reviewed",
    approved: "Approved",
    rejected: "Rejected"
  };

  const langs = Array.isArray(d.languages) ? d.languages.join(", ") : d.languages || "";
  const avail = Array.isArray(d.availability) ? d.availability.join(", ") : d.availability || "";

  return [
    d.id,
    formattedDate,
    d.firstName,
    d.lastName,
    d.dateOfBirth || "-",
    d.phone,
    d.email,
    d.address || "-",
    String(d.professionalDrivingYears || d.drivingExperienceYears || "-"),
    String(d.chauffeurExperienceYears || "-"),
    d.workedForLimoCompany ? "Yes" : "No",
    d.previousCompanyName || "-",
    d.licenseNumber,
    d.licenseState || "FL",
    d.licenseExpirationDate || "-",
    d.licenseFrontUrl,
    d.licenseBackUrl,
    d.hasLimoCertifiedSUV ? "Yes" : "No",
    d.suvMake || "-",
    d.suvModel || "-",
    d.suvYear || "-",
    d.suvColor || "-",
    d.hasChauffeurRegistration ? "Yes" : "No",
    d.chauffeurRegistrationNumber || "-",
    d.chauffeurRegistrationExpirationDate || "-",
    d.chauffeurRegistrationFrontUrl || "-",
    d.chauffeurRegistrationBackUrl || "-",
    avail || "-",
    d.preferredHours || "-",
    langs,
    statusMap[d.status] || d.status,
    d.notes || ""
  ];
}

/**
 * Generates an Excel-compatible CSV string with UTF-8 BOM for perfect character rendering in Microsoft Excel.
 */
export function generateDriversCSV(drivers: DriverApplication[]): string {
  const escapeCSV = (value: unknown): string => {
    if (value === null || value === undefined) return '""';
    const str = String(value).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = drivers.map((d) => mapDriverToRow(d).map(escapeCSV).join(";"));

  return "\uFEFF" + [DRIVER_HEADERS.join(";"), ...rows].join("\r\n");
}

/**
 * Generates a genuine OOXML Excel workbook (.xlsx) that opens in Microsoft Excel with zero format warnings.
 */
export async function generateDriversXLSX(drivers: DriverApplication[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ELMIA DMC";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Driver Applications");

  sheet.columns = DRIVER_HEADERS.map((header, idx) => ({
    header,
    key: `col_${idx}`,
    width: header.includes("URL") || header === "Address" || header === "Notes" ? 28 : 18
  }));

  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11, name: "Calibri" };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1A3822" }
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FF000000" } }
    };
  });

  for (const d of drivers) {
    const row = sheet.addRow(mapDriverToRow(d));
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.numFmt = "@";
      cell.font = { size: 11, name: "Calibri" };
      cell.alignment = { vertical: "middle", horizontal: "left" };
    });
  }

  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
