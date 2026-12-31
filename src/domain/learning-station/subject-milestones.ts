export type CheckEvidence = {run:string; firstTry:boolean; completed:string};
// Only completed checks of the pinned version reach this function.
// Returning on another day is an observation, not a proficiency judgment.
export function subjectMilestone(checks:CheckEvidence[]) {
  if (!checks.length) return null;
  const successes = checks.filter(check=>check.firstTry).map(check=>Date.parse(check.completed));
  if (!successes.length) return "revisit" as const;
  return Math.max(...successes)-Math.min(...successes)>=86400000 ? "return" as const : "independent" as const;
}
