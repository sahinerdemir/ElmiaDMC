import { Resend } from "resend";
import { Lead } from "@/types/crm";
import { DriverApplication } from "@/types/driver";
import { G20DriverApplication } from "@/types/g20Driver";
import { maskSSN } from "@/data/g20Codes";

const apiKey = process.env.RESEND_API_KEY;
const resend = apiKey ? new Resend(apiKey) : null;

// Target recipient address (info@elmiadmc.com)
const PRIMARY_RECIPIENT = process.env.NOTIFICATION_EMAIL || "info@elmiadmc.com";
// Fallback recipient when Resend domain is in sandbox test mode
const FALLBACK_TEST_RECIPIENT = "erdemirs@gmail.com";

// Sender address: verified domain on Resend
const DEFAULT_SENDER =
  process.env.NOTIFICATION_FROM || "ELMIA DMC Inbound <notifications@elmiadmc.com>";

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  deliveredTo?: string;
  warning?: string;
  error?: string;
}

/**
 * Sends a luxury HTML notification email to info@elmiadmc.com whenever a new lead is submitted.
 * Designed with reply-to pointing directly to the client's email.
 */
export async function sendLeadNotificationEmail(
  lead: Lead
): Promise<SendEmailResult> {
  if (!resend) {
    console.warn("[EmailService] Resend API key is missing. Skipping email notification.");
    return { success: false, error: "Resend API key not configured" };
  }

  const isProposal = lead.category === "proposal";
  const priorityBadge =
    lead.priority === "vip"
      ? "★ VIP PRIORITY"
      : lead.priority === "high"
      ? "HIGH PRIORITY"
      : "NORMAL";

  const priorityColor =
    lead.priority === "vip"
      ? "#eab308" // Gold/Yellow
      : lead.priority === "high"
      ? "#f97316" // Orange
      : "#94a3b8"; // Slate

  const subject = isProposal
    ? `[ELMIA DMC] ${lead.priority === "vip" ? "⭐ " : ""}New Proposal Request: ${lead.name}${
        lead.company ? ` (${lead.company})` : ""
      }`
    : `[ELMIA DMC] New Contact Message: ${lead.name}${
        lead.topic ? ` — ${lead.topic}` : ""
      }`;

  const crmUrl = `https://www.elmiadmc.com/crm/${
    isProposal ? "proposals" : "contacts"
  }`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b0f17; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e2e8f0;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0b0f17; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 620px; background-color: #111827; border: 1px solid #1f2937; border-radius: 12px; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);">
          
          <!-- Header -->
          <tr>
            <td style="padding: 28px 32px; background: linear-gradient(135deg, #182234 0%, #0b0f17 100%); border-bottom: 2px solid #c5a880;">
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="font-size: 11px; letter-spacing: 0.25em; text-transform: uppercase; color: #c5a880; font-weight: 700; display: block; margin-bottom: 6px;">
                      ELMIA DMC • DISPATCH INGESTION
                    </span>
                    <h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #ffffff; letter-spacing: -0.02em;">
                      ${isProposal ? "New Luxury Proposal Request" : "New Client Inquiry"}
                    </h1>
                  </td>
                  <td align="right" valign="top">
                    <span style="display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; background-color: ${priorityColor}22; color: ${priorityColor}; border: 1px solid ${priorityColor}66;">
                      ${priorityBadge}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Lead Overview -->
          <tr>
            <td style="padding: 28px 32px;">
              <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; width: 35%; color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;">Client Name</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; font-weight: 600; color: #ffffff; font-size: 15px;">${lead.name}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;">Email Address</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #c5a880; font-size: 14px;">
                    <a href="mailto:${lead.email}" style="color: #c5a880; text-decoration: none; font-weight: 500;">${lead.email}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;">Phone / WhatsApp</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">
                    ${lead.phone ? `<a href="tel:${lead.phone}" style="color: #e2e8f0; text-decoration: none;">${lead.phone}</a>` : `<span style="color: #64748b;">Not provided</span>`}
                  </td>
                </tr>
                ${lead.company ? `
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;">Company / Organization</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px; font-weight: 500;">${lead.company}</td>
                </tr>` : ""}
                ${lead.service ? `
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;">Requested Service</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #38bdf8; font-size: 14px; font-weight: 600;">${lead.service}</td>
                </tr>` : ""}
                ${lead.dates ? `
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;">Travel / Event Dates</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">${lead.dates}</td>
                </tr>` : ""}
                ${lead.groupSize ? `
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;">Group Size</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">${lead.groupSize}</td>
                </tr>` : ""}
                ${lead.topic ? `
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;">Inquiry Topic</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">${lead.topic}</td>
                </tr>` : ""}
              </table>

              <!-- Message / Scope -->
              <div style="background-color: #0d121c; border: 1px solid #1e293b; border-left: 3px solid #c5a880; border-radius: 6px; padding: 18px 20px; margin-bottom: 28px;">
                <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #c5a880; font-weight: 700; margin-bottom: 8px;">
                  Message & Scope of Requirement
                </div>
                <div style="font-size: 14px; line-height: 1.6; color: #f1f5f9; white-space: pre-wrap;">
                  ${lead.message || "No additional notes provided by client."}
                </div>
              </div>

              <!-- Quick Action Button -->
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <a href="${crmUrl}" style="display: inline-block; background: linear-gradient(135deg, #c5a880 0%, #a48458 100%); color: #0a0d12; font-weight: 700; font-size: 14px; letter-spacing: 0.05em; text-transform: uppercase; text-decoration: none; padding: 14px 32px; border-radius: 8px; box-shadow: 0 4px 14px rgba(197, 168, 128, 0.35);">
                      Open Lead in CRM Platform →
                    </a>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer with Direct Reply Tip -->
          <tr>
            <td style="padding: 20px 32px; background-color: #0b0f17; border-top: 1px solid #1f2937; text-align: center;">
              <p style="margin: 0 0 6px 0; font-size: 12px; color: #94a3b8;">
                💡 <strong>Direct Reply Enabled:</strong> Simply hit <em style="color: #ffffff;">Reply</em> in your email client to respond directly to <strong>${lead.name}</strong> (${lead.email}).
              </p>
              <p style="margin: 0; font-size: 11px; color: #475569;">
                ELMIA DMC 2026 • Destination Management & VIP Protocol • Miami, FL
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  // Try sending to the primary recipient (info@elmiadmc.com)
  try {
    const { data, error } = await resend.emails.send({
      from: DEFAULT_SENDER,
      to: [PRIMARY_RECIPIENT],
      replyTo: lead.email,
      subject,
      html: htmlContent
    });

    if (!error && data?.id) {
      console.log(`[EmailService] Notification successfully delivered to ${PRIMARY_RECIPIENT} (ID: ${data.id})`);
      return { success: true, messageId: data.id, deliveredTo: PRIMARY_RECIPIENT };
    }

    // Check if error is due to unverified domain sandbox mode in Resend
    const errorMessage = error?.message || "Unknown error";
    console.warn(`[EmailService] Primary delivery to ${PRIMARY_RECIPIENT} failed: ${errorMessage}`);

    if (
      errorMessage.includes("testing emails to your own email address") ||
      errorMessage.includes("resend.com/domains")
    ) {
      console.log(`[EmailService] Resend sandbox mode detected. Falling back to account email (${FALLBACK_TEST_RECIPIENT})...`);
      
      const fallbackResult = await resend.emails.send({
        from: DEFAULT_SENDER,
        to: [FALLBACK_TEST_RECIPIENT],
        replyTo: lead.email,
        subject: `[Sandbox Notice] ${subject}`,
        html: `
          <div style="background: #eab308; color: #000; padding: 12px 16px; font-weight: bold; border-radius: 6px; margin-bottom: 20px; font-family: sans-serif;">
            ⚠️ Resend Test Mode: Domain <u>elmiadmc.com</u> is not yet verified in Resend. To receive alerts directly at <strong>info@elmiadmc.com</strong>, verify the domain at <a href="https://resend.com/domains" style="color: #000; text-decoration: underline;">resend.com/domains</a>.
          </div>
          ${htmlContent}
        `
      });

      if (!fallbackResult.error && fallbackResult.data?.id) {
        console.log(`[EmailService] Fallback alert delivered to ${FALLBACK_TEST_RECIPIENT} (ID: ${fallbackResult.data.id})`);
        return {
          success: true,
          messageId: fallbackResult.data.id,
          deliveredTo: FALLBACK_TEST_RECIPIENT,
          warning: "Delivered to account email because domain elmiadmc.com is pending verification in Resend."
        };
      }
    }

    return { success: false, error: errorMessage };
  } catch (err: unknown) {
    const errorStr = err instanceof Error ? err.message : String(err);
    console.error("[EmailService] Unexpected error sending email notification:", errorStr);
    return { success: false, error: errorStr };
  }
}

/**
 * Sends a direct executive reply from info@elmiadmc.com to the client.
 */
export async function sendClientReplyEmail({
  lead,
  subject,
  messageContent
}: {
  lead: Lead;
  subject: string;
  messageContent: string;
}): Promise<SendEmailResult> {
  if (!resend) {
    console.warn("[EmailService] Resend API key is missing. Skipping client reply dispatch.");
    return { success: false, error: "Resend API key not configured" };
  }

  const sender = "ELMIA DMC <info@elmiadmc.com>";
  const recipient = lead.email;

  // Convert newlines to HTML line breaks cleanly
  const formattedBody = messageContent
    .split("\n\n")
    .map(
      (paragraph) =>
        `<p style="margin: 0 0 16px 0; line-height: 1.7; color: #1e293b;">${paragraph
          .replace(/\n/g, "<br/>")
          .trim()}</p>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b0f17; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0b0f17; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.45);">
          
          <!-- Luxury Brand Header -->
          <tr>
            <td style="padding: 36px 40px 30px; background: linear-gradient(135deg, #182234 0%, #0a0d14 100%); border-bottom: 3px solid #c5a880; text-align: center;">
              <span style="display: block; font-size: 11px; letter-spacing: 0.3em; text-transform: uppercase; color: #c5a880; font-weight: 700; margin-bottom: 8px;">
                DESTINATION MANAGEMENT & VIP CONCIERGE
              </span>
              <h1 style="margin: 0; font-size: 26px; font-weight: 700; color: #ffffff; letter-spacing: 0.08em; text-transform: uppercase;">
                ELMIA DMC
              </h1>
              <span style="display: block; font-size: 11px; letter-spacing: 0.15em; color: #94a3b8; margin-top: 6px;">
                MIAMI • FLORIDA
              </span>
            </td>
          </tr>

          <!-- Message Body -->
          <tr>
            <td style="padding: 36px 40px; color: #334155; font-size: 15px; line-height: 1.7;">
              <p style="margin: 0 0 20px 0; font-size: 16px; font-weight: 600; color: #0f172a;">
                Dear ${lead.name},
              </p>
              
              <div style="margin-bottom: 28px;">
                ${formattedBody}
              </div>

              <!-- Divider -->
              <div style="height: 1px; background-color: #e2e8f0; margin: 32px 0 24px;"></div>

              <!-- Executive Signature Block -->
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align: top;">
                    <div style="font-weight: 700; color: #0f172a; font-size: 15px; margin-bottom: 3px;">
                      ELMIA DMC Executive Desk
                    </div>
                    <div style="font-size: 13px; color: #64748b; margin-bottom: 10px;">
                      Bespoke VIP Travel & Destination Management
                    </div>
                    <div style="font-size: 12px; color: #0f172a; line-height: 1.6;">
                      ✉️ <a href="mailto:info@elmiadmc.com" style="color: #a48458; text-decoration: none; font-weight: 600;">info@elmiadmc.com</a>
                      &nbsp;|&nbsp; 🌐 <a href="https://www.elmiadmc.com" style="color: #a48458; text-decoration: none; font-weight: 600;">elmiadmc.com</a>
                    </div>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 40px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #94a3b8; line-height: 1.5;">
                This communication is confidential and intended solely for the addressee. ELMIA DMC Miami, Florida.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  try {
    const { data, error } = await resend.emails.send({
      from: sender,
      to: [recipient],
      replyTo: "info@elmiadmc.com",
      subject: subject,
      html: html
    });

    if (error) {
      console.error("[sendClientReplyEmail] Resend error:", error);
      return { success: false, error: error.message };
    }

    console.log(`[sendClientReplyEmail] Reply successfully sent to ${recipient} (ID: ${data?.id})`);
    return {
      success: true,
      messageId: data?.id,
      deliveredTo: recipient
    };
  } catch (err: unknown) {
    const errStr = err instanceof Error ? err.message : String(err);
    console.error("[sendClientReplyEmail] Unexpected error:", errStr);
    return { success: false, error: errStr };
  }
}

/**
 * Sends an email notification to info@elmiadmc.com when a new chauffeur applies.
 */
export async function sendDriverNotificationEmail(
  driver: DriverApplication
): Promise<SendEmailResult> {
  if (!resend) {
    console.warn("[EmailService] Resend API key missing. Skipping driver email notification.");
    return { success: false, error: "Resend API key not configured" };
  }

  const subject = `[ELMIA DMC] Yeni Şoför Başvurusu: ${driver.firstName} ${driver.lastName} (${driver.origin})`;
  const crmUrl = `https://www.elmiadmc.com/crm/drivers/${driver.id}`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b0f17; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e2e8f0;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0b0f17; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 620px; background-color: #111827; border: 1px solid #1f2937; border-radius: 12px; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);">
          
          <!-- Header -->
          <tr>
            <td style="padding: 28px 32px; background: linear-gradient(135deg, #182234 0%, #0b0f17 100%); border-bottom: 2px solid #c5a880;">
              <span style="font-size: 11px; letter-spacing: 0.25em; text-transform: uppercase; color: #c5a880; font-weight: 700; display: block; margin-bottom: 6px;">
                ELMIA DMC • CHAUFFEUR RECRUITMENT
              </span>
              <h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #ffffff;">
                New Chauffeur Application
              </h1>
            </td>
          </tr>

          <!-- Driver Details Table -->
          <tr>
            <td style="padding: 28px 32px;">
              <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; width: 38%; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Adı Soyadı</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; font-weight: 700; color: #ffffff; font-size: 15px;">${driver.firstName} ${driver.lastName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Telefon / WhatsApp</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #38bdf8; font-size: 14px; font-weight: 600;">
                    <a href="tel:${driver.phone}" style="color: #38bdf8; text-decoration: none;">${driver.phone}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">E-posta</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #c5a880; font-size: 14px;">
                    <a href="mailto:${driver.email}" style="color: #c5a880; text-decoration: none;">${driver.email}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Date of Birth</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">${driver.dateOfBirth || "-"}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Address</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">${driver.address || "-"}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Professional Exp</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px; font-weight: 600;">${driver.professionalDrivingYears || driver.drivingExperienceYears || "-"} years</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Chauffeur Exp</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px; font-weight: 600;">${driver.chauffeurExperienceYears || "-"} years</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Limo Co Exp</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">
                    ${driver.workedForLimoCompany ? `Yes (${driver.previousCompanyName || "Company not specified"})` : "No"}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">License No & State</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px; font-family: monospace;">${driver.licenseNumber} (${driver.licenseState || "FL"}) - Exp: ${driver.licenseExpirationDate || "-"}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Limo Certified SUV</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">
                    ${driver.hasLimoCertifiedSUV ? `Yes (${driver.suvYear || ""} ${driver.suvMake || ""} ${driver.suvModel || ""} - ${driver.suvColor || ""})` : "No"}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">For-Hire License (Hack)</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">
                    ${driver.hasChauffeurRegistration ? `Yes (No: ${driver.chauffeurRegistrationNumber || "-"}, Exp: ${driver.chauffeurRegistrationExpirationDate || "-"})` : "No"}
                  </td>
                </tr>
                ${driver.availability && (Array.isArray(driver.availability) ? driver.availability.length > 0 : true) ? `
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Availability</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">${Array.isArray(driver.availability) ? driver.availability.join(", ") : driver.availability} (${driver.preferredHours || "Flexible"})</td>
                </tr>` : ""}
                ${driver.languages ? `
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Languages</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #ffffff; font-size: 14px;">${Array.isArray(driver.languages) ? driver.languages.join(", ") : driver.languages}</td>
                </tr>` : ""}
              </table>

              <!-- License Photos Links -->
              <div style="background-color: #0d121c; border: 1px solid #1e293b; border-left: 3px solid #c5a880; border-radius: 6px; padding: 16px 20px; margin-bottom: 24px;">
                <div style="font-size: 12px; font-weight: 700; color: #c5a880; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.05em;">
                  Submitted Documents
                </div>
                <div style="font-size: 13px; color: #e2e8f0; line-height: 1.8;">
                  <p style="margin: 0;">🪪 <strong>Driver's License (Front):</strong> <a href="${driver.licenseFrontUrl}" target="_blank" style="color: #38bdf8; text-decoration: underline;">View Front Photo →</a></p>
                  <p style="margin: 0;">🪪 <strong>Driver's License (Back):</strong> <a href="${driver.licenseBackUrl}" target="_blank" style="color: #38bdf8; text-decoration: underline;">View Back Photo →</a></p>
                  ${driver.chauffeurRegistrationFrontUrl ? `<p style="margin: 0;">📄 <strong>For-Hire License (Front):</strong> <a href="${driver.chauffeurRegistrationFrontUrl}" target="_blank" style="color: #38bdf8; text-decoration: underline;">View Front Photo →</a></p>` : ""}
                  ${driver.chauffeurRegistrationBackUrl ? `<p style="margin: 0;">📄 <strong>For-Hire License (Back):</strong> <a href="${driver.chauffeurRegistrationBackUrl}" target="_blank" style="color: #38bdf8; text-decoration: underline;">View Back Photo →</a></p>` : ""}
                </div>
              </div>

              <!-- Button -->
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <a href="${crmUrl}" style="display: inline-block; background: linear-gradient(135deg, #c5a880 0%, #a48458 100%); color: #0a0d12; font-weight: 700; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; text-decoration: none; padding: 14px 32px; border-radius: 8px;">
                      Open Driver in CRM Panel →
                    </a>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  try {
    const { data, error } = await resend.emails.send({
      from: DEFAULT_SENDER,
      to: [PRIMARY_RECIPIENT],
      replyTo: driver.email,
      subject,
      html
    });

    if (error) {
      console.error("[sendDriverNotificationEmail] Resend error:", error);
      return { success: false, error: error.message };
    }

    return { success: true, messageId: data?.id, deliveredTo: PRIMARY_RECIPIENT };
  } catch (err: unknown) {
    const errStr = err instanceof Error ? err.message : String(err);
    console.error("[sendDriverNotificationEmail] Error:", errStr);
    return { success: false, error: errStr };
  }
}

/**
 * Sends a secure email notification to info@elmiadmc.com when a new G20 driver vetting form is submitted.
 * Sensitive PII (SSN, Passport, A#) is intentionally masked in email and accessible only inside the CRM.
 */
export async function sendG20DriverNotificationEmail(
  driver: G20DriverApplication
): Promise<SendEmailResult> {
  if (!resend) {
    console.warn("[EmailService] Resend API key missing. Skipping G20 driver email notification.");
    return { success: false, error: "Resend API key not configured" };
  }

  const fullName = [driver.firstName, driver.middleName, driver.lastName].filter(Boolean).join(" ");
  const subject = `[ELMIA DMC • G20] New G20 Driver Vetting: ${fullName} (${driver.licenseState})`;
  const crmUrl = `https://www.elmiadmc.com/crm/g20-drivers/${driver.id}`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b0f17; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e2e8f0;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0b0f17; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 620px; background-color: #111827; border: 1px solid #1f2937; border-radius: 12px; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);">
          <tr>
            <td style="padding: 28px 32px; background: linear-gradient(135deg, #102a18 0%, #0b0f17 100%); border-bottom: 2px solid #61CE70;">
              <span style="font-size: 11px; letter-spacing: 0.25em; text-transform: uppercase; color: #61CE70; font-weight: 700; display: block; margin-bottom: 6px;">
                ELMIA DMC • G20 SECURITY VETTING
              </span>
              <h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #ffffff;">
                New G20 Driver Vetting Record
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 32px;">
              <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; width: 42%; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Full Name</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; font-weight: 700; color: #ffffff; font-size: 15px;">${fullName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Phone Number</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #38bdf8; font-size: 14px; font-weight: 600;">${driver.phone ? `<a href="tel:${driver.phone}" style="color: #38bdf8; text-decoration: none;">${driver.phone}</a>` : "Not provided"}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Location</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #e2e8f0; font-size: 14px;">${driver.city}, ${driver.state}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Citizenship</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #e2e8f0; font-size: 14px;">${driver.citizen === "Y" ? "U.S. Citizen (Y)" : "Non-U.S. Citizen (N)"} — ${driver.country}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Driver&apos;s License</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #e2e8f0; font-size: 14px; font-family: monospace;">${driver.driverLicenseNumber} (${driver.licenseState})</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">SSN (Masked)</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #cbd5e1; font-size: 14px; font-family: monospace;">${driver.ssn ? maskSSN(driver.ssn) : "Not provided"}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #94a3b8; font-size: 13px; text-transform: uppercase;">Passport / A#</td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #1f2937; color: #cbd5e1; font-size: 14px;">${driver.passport ? "Passport Provided" : "—"} / ${driver.alienNumber ? "A# Provided" : "—"}</td>
                </tr>
              </table>

              <p style="font-size: 12px; color: #94a3b8; margin: 0 0 24px 0; line-height: 1.5;">
                For security compliance, full SSN, Passport, and A# values are withheld from email notifications. Open the secure CRM portal below to review documents and export the Secret Service vetting sheet.
              </p>

              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <a href="${crmUrl}" style="display: inline-block; background: #285735; color: #ffffff; font-weight: 700; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; text-decoration: none; padding: 14px 32px; border-radius: 8px;">
                      Open G20 Record in CRM →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  try {
    const { data, error } = await resend.emails.send({
      from: DEFAULT_SENDER,
      to: [PRIMARY_RECIPIENT],
      subject,
      html
    });

    if (error) {
      console.error("[sendG20DriverNotificationEmail] Resend error:", error);
      return { success: false, error: error.message };
    }

    return { success: true, messageId: data?.id, deliveredTo: PRIMARY_RECIPIENT };
  } catch (err: unknown) {
    const errStr = err instanceof Error ? err.message : String(err);
    console.error("[sendG20DriverNotificationEmail] Error:", errStr);
    return { success: false, error: errStr };
  }
}
