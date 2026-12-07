import { NextRequest, NextResponse } from "next/server";
import { getAllG20Drivers } from "@/lib/g20-drivers-storage";
import { generateG20DriversXLSX, generateG20DriversCSV } from "@/lib/g20-drivers-export";

const VALID_TOKEN = "elmia_authenticated_session_token_2026";
const AUTH_COOKIE_NAME = "elmia_crm_session";

function isAuthorized(req: NextRequest): boolean {
  const cookieVal = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (cookieVal === VALID_TOKEN) return true;

  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.replace("Bearer ", "") === VALID_TOKEN) return true;

  return false;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized access." },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format") || "xlsx"; // "xlsx" or "csv"
    const filterStatus = searchParams.get("status");

    let drivers = await getAllG20Drivers();
    if (filterStatus && filterStatus !== "all") {
      if (filterStatus === "active") {
        drivers = drivers.filter((d) => d.status !== "rejected");
      } else {
        drivers = drivers.filter((d) => d.status === filterStatus);
      }
    }

    const dateStr = new Date().toISOString().split("T")[0];

    if (format === "csv") {
      const csvData = generateG20DriversCSV(drivers);
      return new NextResponse(csvData, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="g20-drivers-roster-${dateStr}.csv"`
        }
      });
    }

    const xlsxBuffer = await generateG20DriversXLSX(drivers);
    return new NextResponse(new Uint8Array(xlsxBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="g20-drivers-roster-${dateStr}.xlsx"`
      }
    });
  } catch (error) {
    console.error("[CrmG20DriversExport] Error generating G20 export:", error);
    return NextResponse.json(
      { success: false, error: "Failed to export G20 drivers data." },
      { status: 500 }
    );
  }
}
