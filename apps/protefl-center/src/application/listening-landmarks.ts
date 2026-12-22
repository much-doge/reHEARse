import type { ListeningCue } from "./listening-timeline";

/**
 * LFL-199 candidate playback policy v1. Source maps and answer windows stay
 * immutable. Each entry is bound to the exact source map digest. These are
 * local STT/acoustic candidates, pending the D074 human listening gate.
 * Never edit a published policy in place.
 */
type Landmarks = {
  // [first question, first instant outside shared speech, optional spoken cue]
  groups: [number, number, number?][];
  // [first question, directions, context, optional example start/end]
  parts: [number, number, number, number?, number?][];
};

const landmarks: Record<string, Landmarks> = {
  // May 2005
  e2f1f29b7af5959b02d043be2b926fd6b46fa9c12aa26ad382db0f90ecd5c032: {
    groups: [[31,1025414,1025414],[34,1174356,1174356],[39,1578795,1578795],[42,1702137,1702137],[47,1891026,1891026]],
    parts: [[1,0,17150],[31,858500,934300],[39,1284080,1475650,1324940,1474930]],
  },
  // Volume 1 A
  f9f39388f1e189387412c4b9f2d01cc4e62a79849baca51b71ab64f7ad658a1a: {
    groups: [[31,1064650,1066564],[35,1246314,1248305],[39,1626881,1628912],[43,1807208,1809591],[47,1984694,1986259]],
    parts: [[1,0,142000,86640],[31,904883,973323],[39,1328080,1539480,1375640,1534880]],
  },
  // Volume 3 A
  "407a3332b347c4873122e49f898f8c4cf577162e46c6b7ec2dd9eb75101049ae": {
    groups: [[31,1121534,1123487],[35,1294542,1296696],[38,1635359,1637132],[42,1808305,1809859],[47,2014304,2016372]],
    parts: [[1,0,137000,90340],[31,995750,1043030],[38,1352724,1530784,1391464,1525824]],
  },
  // Volume 3 B
  fd2b49837bab67048d3b761d2f55e9831cd082b8d0852a8b47203b109e0f518a: {
    groups: [[31,1117263],[35,1289991],[38,1631737],[42,1820602],[47,2011806]],
    parts: [[1,0,142670,90260,137600],[31,986084,1033124],[38,1349040,1527360,1387780,1523060]],
  },
  // Exercise 1 and 2 use the exact shared-passage sample boundaries.
  "14f1a3232d1ba82c71da2dbcfb0b2e1271aa52ed3a02560a8b9b2f4138db4f97": {
    groups: [[31,1005865],[35,1140869],[38,1513016],[42,1686956],[46,1830950]],
    parts: [[1,0,120420,61760,116820],[31,861723,918851],[38,1208212,1413515,1249264,1409384]],
  },
  f377ce1fa40ebc4cac8c06287ced4c9102dd206cd1df18575f5328e847c8f1d2: {
    groups: [[31,1117186],[34,1243515],[38,1588416],[42,1727538],[47,1915837]],
    parts: [[1,0,120420,61760,116820],[31,991720,1048848],[38,1329824,1535127,1370916,1531036]],
  },
};

export function listeningTimelineV1<T extends ListeningCue>(source: readonly T[], digest: string): T[] {
  const profile = landmarks[digest];
  if (!profile) throw new Error("listening_timeline_unregistered");
  const items = source.map(item => ({ ...item }));
  for (const [number, startMs, contextStartMs, exampleStartMs, exampleEndMs] of profile.parts) {
    const lead = items.find(item => item.question === number);
    if (!lead) throw new Error("listening_timeline_invalid");
    lead.instructions = { startMs, exampleStartMs, exampleEndMs };
    for (const item of items) if (item.groupId === lead.groupId) item.contextStartMs = contextStartMs;
  }
  for (const [number, sharedEndMs, spoken] of profile.groups) {
    const lead = items.find(item => item.question === number);
    if (!lead) throw new Error("listening_timeline_invalid");
    lead.sharedEndMs = sharedEndMs;
    if (spoken !== undefined) lead.spokenQuestionClipStartMs = spoken;
  }
  return items;
}
