import { requireUser } from "@/lib/session";
import { BrandMark } from "@/components/brand-mark";
import { SubjectStation } from "@/components/learning-station/subject-station";
import Link from "next/link";
import "./station.css";

export default async function LearningStationPage() {
  const user = await requireUser("/dashboard/learning-station");
  return <main className="app-shell station">
    <header className="app-header"><BrandMark /><Link href="/dashboard">← Dashboard</Link></header>
    <SubjectStation staff={user.role !== "learner"} />
  </main>;
}
