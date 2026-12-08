export type G20DriverStatus = "pending" | "vetting" | "cleared" | "rejected";

export interface G20DriverApplication {
  id: string;
  createdAt: string; // ISO date string

  // Exact 15 Secret Service (USSS) Excel columns
  lastName: string; // Last_Name
  firstName: string; // First_Name
  middleName?: string; // Middle_Name
  dob: string; // DOB (YYYY-MM-DD)
  ssn?: string; // SSN (9 digits, unformatted for USSS export, masked in UI/email)
  citizen: "Y" | "N"; // Citizen
  country: string; // Country (2-letter ISO code, e.g. US, TR, AZ)
  gender: "M" | "F"; // Gender
  city: string; // City
  state: string; // State (2-letter US state/territory code)
  driver: "Y"; // Driver (always Y)
  driverLicenseNumber: string; // Driver_License#
  licenseState: string; // License_State (2-letter US state/territory code)
  passport?: string; // Passport
  alienNumber?: string; // A#

  // Driver's License verification photos
  licenseFrontUrl: string;
  licenseBackUrl: string;

  // Operational contact (optional for backwards compatibility with earlier records)
  phone?: string;

  // Consent & internal CRM workflow
  certified: boolean;
  status: G20DriverStatus;
  notes?: string;
}
