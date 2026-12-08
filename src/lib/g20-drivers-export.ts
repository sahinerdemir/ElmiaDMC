import ExcelJS from "exceljs";
import { G20DriverApplication } from "@/types/g20Driver";

/**
 * Exact 15-column Secret Service (USSS) Vetting Roster headers.
 */
const USSS_HEADERS = [
  "Last_Name",
  "First_Name",
  "Middle_Name",
  "DOB",
  "SSN",
  "Citizen",
  "Country",
  "Gender",
  "City",
  "State",
  "Driver",
  "Driver_License#",
  "License_State",
  "Passport",
  "A#",
  "Phone"
];

const USSS_COLUMN_WIDTHS = [16, 16, 14, 14, 14, 10, 11, 10, 18, 9, 9, 18, 14, 16, 16, 17];

function cleanSSN(ssn?: string): string {
  if (!ssn) return "";
  return ssn.replace(/\D/g, "");
}

function escapeCSVField(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates a standard comma-separated CSV strictly matching the 15-column Secret Service Excel template.
 */
export function generateG20DriversCSV(drivers: G20DriverApplication[]): string {
  const rows = drivers.map((d) =>
    [
      escapeCSVField(d.lastName),
      escapeCSVField(d.firstName),
      escapeCSVField(d.middleName || ""),
      escapeCSVField(d.dob),
      escapeCSVField(cleanSSN(d.ssn)),
      escapeCSVField(d.citizen),
      escapeCSVField(d.country),
      escapeCSVField(d.gender),
      escapeCSVField(d.city),
      escapeCSVField(d.state),
      escapeCSVField(d.driver || "Y"),
      escapeCSVField(d.driverLicenseNumber),
      escapeCSVField(d.licenseState),
      escapeCSVField(d.passport || ""),
      escapeCSVField(d.alienNumber || ""),
      escapeCSVField(d.phone || "")
    ].join(",")
  );

  return "\uFEFF" + [USSS_HEADERS.join(","), ...rows].join("\r\n");
}

/**
 * Generates a genuine OOXML Excel workbook (.xlsx) strictly matching the 15-column Secret Service template.
 * All cells are explicitly formatted as Text ('@') so leading zeros in SSN / License# / A# are preserved.
 */
export async function generateG20DriversXLSX(
  drivers: G20DriverApplication[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ELMIA DMC";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("G20 Vetting Roster");

  sheet.columns = USSS_HEADERS.map((header, idx) => ({
    header,
    key: `col_${idx}`,
    width: USSS_COLUMN_WIDTHS[idx] || 15
  }));

  // Style header row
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

  // Add data rows as explicit text strings
  for (const d of drivers) {
    const rowValues = [
      d.lastName || "",
      d.firstName || "",
      d.middleName || "",
      d.dob || "",
      cleanSSN(d.ssn),
      d.citizen || "",
      d.country || "",
      d.gender || "",
      d.city || "",
      d.state || "",
      d.driver || "Y",
      d.driverLicenseNumber || "",
      d.licenseState || "",
      d.passport || "",
      d.alienNumber || "",
      d.phone || ""
    ];

    const row = sheet.addRow(rowValues);
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.numFmt = "@";
      cell.font = { size: 11, name: "Calibri" };
      cell.alignment = { vertical: "middle", horizontal: "left" };
    });
  }

  // Freeze header row
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
