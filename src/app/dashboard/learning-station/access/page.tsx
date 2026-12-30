import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/session";
import { BrandMark } from "@/components/brand-mark";
import { assignStation, revokeStation, stationMembers } from "@/adapters/learning-station/access";
import { Roster, type RosterState } from "./roster";
import "./access.css";

async function staffUser() {
  const user = await requireUser("/dashboard/learning-station/access");
  if (user.role !== "teacher" && user.role !== "admin") redirect("/dashboard");
  return user;
}

async function roster(q: string, offset: number, notice = ""): Promise<RosterState> {
  const rows = await stationMembers(q, offset);
  if (!rows.length && offset) return roster(q, 0, notice);
  return { members: rows.slice(0, 20), more: rows.length > 20, q, offset, notice };
}

async function updateRoster(_: RosterState, form: FormData): Promise<RosterState> {
  "use server";
  const user = await staffUser();
  const q = String(form.get("q") ?? "").trim().slice(0, 254);
  const [action, id] = String(form.get("action") ?? "search").split(":");
  const offset = z.coerce.number().int().min(0).max(10000000).catch(0).parse(form.get("offset"));
  try {
    if (action === "assign" || action === "revoke") {
      const changed = z.uuid().safeParse(id).success && (action === "assign"
        ? await assignStation(user.id, id) : await revokeStation(user.id, id));
      return await roster(q, offset, !changed ? "Access has changed. Check the updated list."
        : action === "assign" ? "Learning Station assigned." : "Access revoked. Saved practice is preserved.");
    }
    return await roster(action === "clear" ? "" : q,
      action === "next" ? offset + 20 : action === "previous" ? Math.max(0, offset - 20) : 0);
  } catch {
    return { members: [], q, more: false, offset: 0, notice: "We couldn’t confirm access. Search again to check." };
  }
}

export default async function AccessPage() {
  await staffUser();
  return <main className="app-shell station-access">
    <header className="app-header"><BrandMark /><Link href="/dashboard">← Dashboard</Link></header>
    <p className="eyebrow">Learning Station</p>
    <h1>Manage access</h1>
    <p>Find a learner by name or email and assign Learning Station. Revoking access keeps their saved practice.</p>
    <Roster initial={await roster("", 0)} update={updateRoster} />
  </main>;
}
