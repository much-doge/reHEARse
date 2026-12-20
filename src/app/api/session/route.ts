import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
export async function GET() {
  const user = await currentUser();
  return NextResponse.json(
    {
      contractVersion: "auth-session.v1",
      authenticated: !!user,
      staff: user?.role === "teacher" || user?.role === "admin",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
