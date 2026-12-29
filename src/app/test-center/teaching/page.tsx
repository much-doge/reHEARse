import { PlaybackPolicy } from "@/components/test-center/playback-policy";
import { diagnosticPauseSetting } from "@protefl/adapters/postgres-diagnostic";
import { redirect } from "next/navigation";

import { listManagedResources } from "@protefl/adapters/postgres-resources";
import { ResourceManager } from "@/components/test-center/resources";
import { requireUser } from "@/lib/session";
import "@/components/test-center/resources.css";

export const dynamic = "force-dynamic";

export default async function TeachingWorkspacePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = Object.fromEntries(Object.entries(await searchParams).filter((entry): entry is [string, string] =>
    typeof entry[1] === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(entry[1])));
  const user = await requireUser("/test-center/teaching");
  if (user.role !== "teacher" && user.role !== "admin") redirect("/test-center");
  return <>{user.role === "admin" && <PlaybackPolicy initialEnabled={await diagnosticPauseSetting()} />}<ResourceManager focusResource={query.resourceId} conversationAttempt={query.conversationAttempt} resources={await listManagedResources(user.id, user.role, "catalog")} /></>;
}
