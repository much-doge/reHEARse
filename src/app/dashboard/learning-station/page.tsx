import { StationSound } from "@/components/learning-station/station-sound";
import { redirect } from "next/navigation";
import { hasStationAccess } from "@/adapters/learning-station/access";
import { requireUser } from "@/lib/session";
import { BrandMark } from "@/components/brand-mark";
import { SubjectStation } from "@/components/learning-station/subject-station";
import { TeacherProjection } from "@/components/learning-station/teacher-projection";
import Link from "next/link";
import "./station.css";

export default async function LearningStationPage() {
  const user = await requireUser("/dashboard/learning-station");
  if (user.role === "learner" && !(await hasStationAccess(user.id))) redirect("/dashboard");
  const { authoredQuestions } = await import("@/domain/learning-station/private-content");
  if (user.role === "learner") return <main className="app-shell station">
    <header className="app-header"><BrandMark /><StationSound /><Link href="/dashboard">← Dashboard</Link></header>
    <SubjectStation authoredCount={authoredQuestions.length} />
  </main>;
  const questions = authoredQuestions.map(({ questionId, prompt, sentence, answerText, answerBasis }) => ({ questionId, prompt, sentence, answerText, answerBasis }));
  return <main className="app-shell station">
    <header className="app-header"><BrandMark /><StationSound narrationOnly /><Link href="/dashboard">← Dashboard</Link></header>
    <TeacherProjection questions={questions} />
  </main>;
}
