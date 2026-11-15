import { NextRequest, NextResponse } from "next/server";
import { getCloudSettings, saveCloudSettings } from "@/lib/cloud-settings";

export const runtime = "edge";

export async function GET() {
  const settings = await getCloudSettings();
  return NextResponse.json(settings, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const current = await getCloudSettings();
    const updated = {
      ...current,
      ...body,
      updatedAt: new Date().toISOString(),
    };
    const success = await saveCloudSettings(updated);
    if (!success) {
      return NextResponse.json({ error: "Failed to save to cloud" }, { status: 500 });
    }
    return NextResponse.json({ success: true, settings: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Invalid request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
