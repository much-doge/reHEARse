import { PlaybackPolicy } from "@/components/test-center/playback-policy";
import { diagnosticPauseSetting } from "@protefl/adapters/postgres-diagnostic";
import { redirect } from "next/navigation";

import { listManagedResources } from "@protefl/adapters/postgres-resources";
import { ResourceManager } from "@/components/test-center/resources";
import { requireUser } from "@/lib/session";
import "@/components/test-center/resources.css";

export const dynamic = "force-dynamic";

export default async function TeachingWorkspacePage() {
  const user = await requireUser("/test-center/teaching");
  if (user.role !== "teacher" && user.role !== "admin") redirect("/test-center");
  return <>{user.role === "admin" && <PlaybackPolicy initialEnabled={await diagnosticPauseSetting()} />}<ResourceManager resources={await listManagedResources(user.id, user.role, "catalog")} /></>;
}
