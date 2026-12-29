import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { AttemptHistory } from "@/components/test-center/attempt-history";
import "@/components/test-center/resources.css";

export const dynamic = "force-dynamic";

export default async function AttemptHistoryPage() {
  const user = await requireUser("/test-center/attempts");
  if (user.role !== "teacher" && user.role !== "admin") redirect("/test-center");
  return <AttemptHistory />;
}
