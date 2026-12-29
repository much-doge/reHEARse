import { buildAccountScoreHistory } from "@protefl/application/account-score-history";
import { listManagedScoreHistory } from "@protefl/adapters/postgres-resources";
import { redirect } from "next/navigation";

import { AccountScoreAdministration } from "@/components/test-center/account-score-administration";
import { requireUser } from "@/lib/session";
import "@/components/test-center/resources.css";
import "@/components/test-center/score-administration.css";

export const dynamic = "force-dynamic";

export default async function ScoreAdministrationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = Object.fromEntries(Object.entries(await searchParams).filter((entry): entry is [string, string] =>
    typeof entry[1] === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(entry[1])));
  const user = await requireUser("/test-center/scores");
  if (user.role !== "teacher" && user.role !== "admin") redirect("/test-center");
  return <AccountScoreAdministration actorId={query.actorId} attemptId={query.attemptId} initial={buildAccountScoreHistory(await listManagedScoreHistory(user.id, user.role))} />;
}
