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
  "A#"
];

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
      escapeCSVField(d.alienNumber || "")
    ].join(",")
  );

  return "\uFEFF" + [USSS_HEADERS.join(","), ...rows].join("\r\n");
}

/**
 * Generates an Excel XML Spreadsheet (.xls) strictly matching the 15-column Secret Service template.
 * All cells are typed as String so leading zeros in SSN / License# / A# are never stripped by Excel.
 */
export function generateG20DriversExcelXML(drivers: G20DriverApplication[]): string {
  const sanitize = (val: unknown) => {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  };

  const rowsXml = drivers
    .map((d) => {
      const cells = [
        d.lastName,
        d.firstName,
        d.middleName || "",
        d.dob,
        cleanSSN(d.ssn),
        d.citizen,
        d.country,
        d.gender,
        d.city,
        d.state,
        d.driver || "Y",
        d.driverLicenseNumber,
        d.licenseState,
        d.passport || "",
        d.alienNumber || ""
      ];
      return `
      <Row>
        ${cells.map((c) => `<Cell><Data ss:Type="String">${sanitize(c)}</Data></Cell>`).join("\n        ")}
      </Row>`;
    })
    .join("");

  const headerCells = USSS_HEADERS.map(
    (h) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${sanitize(h)}</Data></Cell>`
  ).join("\n        ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:html="http://www.w3.org/TR/REC-html40">
  <Styles>
    <Style ss:ID="Header">
      <Font ss:Bold="1" ss:Color="#FFFFFF" ss:Size="11" ss:FontName="Segoe UI"/>
      <Interior ss:Color="#1a3822" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
      </Borders>
    </Style>
  </Styles>
  <Worksheet ss:Name="G20 Vetting Roster">
    <Table>
      <Column ss:Width="110"/>
      <Column ss:Width="110"/>
      <Column ss:Width="95"/>
      <Column ss:Width="95"/>
      <Column ss:Width="105"/>
      <Column ss:Width="65"/>
      <Column ss:Width="75"/>
      <Column ss:Width="65"/>
      <Column ss:Width="115"/>
      <Column ss:Width="60"/>
      <Column ss:Width="60"/>
      <Column ss:Width="125"/>
      <Column ss:Width="90"/>
      <Column ss:Width="110"/>
      <Column ss:Width="110"/>
      <Row ss:Height="24">
        ${headerCells}
      </Row>${rowsXml}
    </Table>
  </Worksheet>
</Workbook>`;
}
