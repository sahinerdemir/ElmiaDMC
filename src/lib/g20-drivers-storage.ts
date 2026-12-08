import { G20DriverApplication, G20DriverStatus } from "@/types/g20Driver";
import { supabase, isSupabaseConfigured } from "./supabase";

declare global {
  // eslint-disable-next-line no-var
  var __ELMIA_G20_DRIVERS_STORE: G20DriverApplication[] | undefined;
}

const STORAGE_BUCKET = "driver-documents";
const STORAGE_FILE_PATH = "data/g20-drivers.json";

function getStore(): G20DriverApplication[] {
  if (!global.__ELMIA_G20_DRIVERS_STORE) {
    global.__ELMIA_G20_DRIVERS_STORE = [];
  }
  return global.__ELMIA_G20_DRIVERS_STORE;
}

async function loadFromRemote(): Promise<G20DriverApplication[]> {
  if (isSupabaseConfigured() && supabase) {
    // 1. Try direct fetch from Storage bucket (bypasses CDN/Cloudflare cache)
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
      const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (supabaseUrl && supabaseKey) {
        const fileUrl = `${supabaseUrl}/storage/v1/object/authenticated/${STORAGE_BUCKET}/${STORAGE_FILE_PATH}?t=${Date.now()}`;
        const res = await fetch(fileUrl, {
          headers: {
            Authorization: `Bearer ${supabaseKey}`,
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache"
          },
          cache: "no-store"
        });

        if (res.ok) {
          const parsed = await res.json();
          if (Array.isArray(parsed)) {
            global.__ELMIA_G20_DRIVERS_STORE = parsed;
            return parsed;
          }
        }
      }

      // 2. Fallback to SDK download
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .download(STORAGE_FILE_PATH);

      if (!error && data) {
        const text = await data.text();
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          global.__ELMIA_G20_DRIVERS_STORE = parsed;
          return parsed;
        }
      }
    } catch (storageErr) {
      console.warn("[G20DriversStorage] Could not read from storage bucket:", storageErr);
    }
  }

  return getStore();
}

async function persistG20Drivers(drivers: G20DriverApplication[]): Promise<void> {
  global.__ELMIA_G20_DRIVERS_STORE = drivers;

  if (isSupabaseConfigured() && supabase) {
    try {
      const jsonContent = JSON.stringify(drivers, null, 2);
      await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(STORAGE_FILE_PATH, jsonContent, {
          contentType: "application/json",
          upsert: true,
          cacheControl: "0"
        });
    } catch (err) {
      console.error("[G20DriversStorage] Error persisting to storage bucket:", err);
    }
  }
}

export async function getAllG20Drivers(): Promise<G20DriverApplication[]> {
  return await loadFromRemote();
}

export async function getG20DriverById(id: string): Promise<G20DriverApplication | null> {
  const drivers = await getAllG20Drivers();
  return drivers.find((d) => d.id === id) || null;
}

export async function addG20DriverApplication(
  data: Omit<G20DriverApplication, "id" | "createdAt" | "status" | "driver">
): Promise<G20DriverApplication> {
  const newDriver: G20DriverApplication = {
    id: `g20-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    createdAt: new Date().toISOString(),
    driver: "Y",
    status: "pending",
    ...data
  };

  const existing = await loadFromRemote();
  const updated = [newDriver, ...existing];
  await persistG20Drivers(updated);

  return newDriver;
}

export async function updateG20Driver(
  id: string,
  updates: Partial<Pick<G20DriverApplication, "status" | "notes" | "phone">>
): Promise<G20DriverApplication | null> {
  const existing = await loadFromRemote();
  const idx = existing.findIndex((d) => d.id === id);
  if (idx === -1) return null;

  const updatedRecord: G20DriverApplication = {
    ...existing[idx],
    ...updates
  };

  existing[idx] = updatedRecord;
  await persistG20Drivers(existing);
  return updatedRecord;
}

export async function updateG20DriverStatus(
  id: string,
  status: G20DriverStatus
): Promise<G20DriverApplication | null> {
  return updateG20Driver(id, { status });
}

export async function deleteG20Driver(id: string): Promise<boolean> {
  const existing = await loadFromRemote();
  const filtered = existing.filter((d) => d.id !== id);
  if (filtered.length === existing.length) return false;

  await persistG20Drivers(filtered);
  return true;
}
