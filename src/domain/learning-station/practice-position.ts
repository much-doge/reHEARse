import type { LearningQuestionView } from "./contracts";

export function practicePosition(items: LearningQuestionView[], viewedId: string) {
  const sets = new Map<number, LearningQuestionView[]>();
  for (const item of items) {
    const group = sets.get(item.batch) ?? [];
    group.push(item);
    sets.set(item.batch, group);
  }
  const current = items.find(item => !item.closed) ?? items.at(-1);
  if (!current) throw new Error("Missing practice");
  const viewed = items.find(item => item.id === viewedId && item.closed) ?? current;
  const group = sets.get(viewed.batch)!;
  const live = sets.get(current.batch)!;
  return {
    current, viewed, group, live, sets,
    position: group.indexOf(viewed) + 1,
    livePosition: live.indexOf(current) + 1,
    saved: live.filter(item => item.closed).length,
  };
}
