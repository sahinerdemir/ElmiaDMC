import { NextRequest, NextResponse } from "next/server";
import { getG20DriverById, updateG20Driver } from "@/lib/g20-drivers-storage";
import { G20DriverStatus } from "@/types/g20Driver";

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

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
  }

  const { id } = await context.params;
  const driver = await getG20DriverById(id);
  if (!driver) {
    return NextResponse.json({ success: false, error: "G20 driver record not found." }, { status: 404 });
  }

  return NextResponse.json(
    { success: true, driver },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
      }
    }
  );
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const updates: Partial<{ status: G20DriverStatus; notes: string; phone: string }> = {};

    const validStatuses: G20DriverStatus[] = ["pending", "vetting", "cleared", "rejected"];
    if (body.status !== undefined) {
      if (!validStatuses.includes(body.status)) {
        return NextResponse.json({ success: false, error: "Invalid status value." }, { status: 400 });
      }
      updates.status = body.status;
    }

    if (body.notes !== undefined) {
      updates.notes = String(body.notes);
    }

    if (body.phone !== undefined) {
      updates.phone = String(body.phone).trim();
    }

    const updated = await updateG20Driver(id, updates);
    if (!updated) {
      return NextResponse.json({ success: false, error: "G20 driver record not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, driver: updated });
  } catch (error) {
    console.error("[CrmG20DriverIdApi] Error updating G20 driver:", error);
    return NextResponse.json({ success: false, error: "Failed to update G20 driver." }, { status: 500 });
  }
}
