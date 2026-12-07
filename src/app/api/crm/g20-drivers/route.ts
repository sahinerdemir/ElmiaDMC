import { NextRequest, NextResponse } from "next/server";
import { getAllG20Drivers, deleteG20Driver } from "@/lib/g20-drivers-storage";

const VALID_TOKEN = "elmia_authenticated_session_token_2026";
const AUTH_COOKIE_NAME = "elmia_crm_session";

function isAuthorized(req: NextRequest): boolean {
  const cookieVal = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (cookieVal === VALID_TOKEN) return true;

  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.replace("Bearer ", "") === VALID_TOKEN) return true;

  return false;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized access." },
      { status: 401 }
    );
  }

  try {
    const drivers = await getAllG20Drivers();
    return NextResponse.json(
      {
        success: true,
        drivers,
        count: drivers.length
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0"
        }
      }
    );
  } catch (error) {
    console.error("[CrmG20DriversApi] Error fetching G20 drivers:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch G20 drivers." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized access." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json(
      { success: false, error: "G20 Driver ID is required." },
      { status: 400 }
    );
  }

  const success = await deleteG20Driver(id);
  if (!success) {
    return NextResponse.json(
      { success: false, error: "G20 driver not found or deletion failed." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "G20 driver record deleted successfully."
  });
}
