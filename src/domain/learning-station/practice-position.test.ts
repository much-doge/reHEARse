import { expect, it } from "vitest";
import { practicePosition } from "./practice-position";
import type { LearningQuestionView } from "./contracts";

it("keeps the current set and exact return position throughout review", () => {
  const items = [6,10,10].flatMap((size,batch)=>Array.from({length:size},(_,i)=>({
    id: batch+"-"+i, batch, closed: batch<2 || i<4,
  } as LearningQuestionView)));
  for (const item of items) {
    const p = practicePosition(items,item.id);
    expect([...p.sets.keys()]).toEqual([0,1,2]);
    expect(p.current.id).toBe("2-4");
    expect(p.livePosition).toBe(5);
    expect(p.saved).toBe(4);
    expect(p.viewed.id).toBe(item.closed ? item.id : "2-4");
  }
  const finished = practicePosition(items.map(i=>({...i, closed:true})),items[0].id);
  expect(finished.current.id).toBe("2-9");
  expect(finished.saved).toBe(10);
});
