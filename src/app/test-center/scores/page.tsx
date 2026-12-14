import { buildAccountScoreHistory } from "@protefl/application/account-score-history";
import { listManagedScoreHistory } from "@protefl/adapters/postgres-resources";
import { redirect } from "next/navigation";

import { AccountScoreAdministration } from "@/components/test-center/account-score-administration";
import { requireUser } from "@/lib/session";
import "@/components/test-center/resources.css";
import "@/components/test-center/score-administration.css";

export const dynamic = "force-dynamic";

export default async function ScoreAdministrationPage() {
  const user = await requireUser("/test-center/scores");
  if (user.role !== "teacher" && user.role !== "admin") redirect("/test-center");
  return <AccountScoreAdministration initial={buildAccountScoreHistory(await listManagedScoreHistory(user.id, user.role))} />;
}
