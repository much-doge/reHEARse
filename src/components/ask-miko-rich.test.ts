import { createElement } from "react";
import { quoteFlowchartLabels } from "./ask-miko-rich";

it("repairs embedded quotes alongside parentheses without rewriting valid boxes", () => {
  const source = 'flowchart TD\n A[Baca (dulu)] --> G[Cocokkan opsi dengan "bukti" di teks] --> H["Valid"]';
  expect(quoteFlowchartLabels(source)).toBe('flowchart TD\n A["Baca (dulu)"] --> G["Cocokkan opsi dengan “bukti” di teks"] --> H["Valid"]');
  expect(quoteFlowchartLabels('graph LR\n A["Sudah ada "bukti" di teks"]')).toBe('graph LR\n A["Sudah ada “bukti” di teks"]');
});

it("quotes punctuation in plain flowchart boxes without changing other shapes or diagrams", () => {
  const graph = 'flowchart TD\n A[Baca (opsi)] --> B[Catat:\n1) siapa\n2) topik] --> C["Sudah (aman)"]';
  expect(quoteFlowchartLabels(graph)).toBe('flowchart TD\n A["Baca (opsi)"] --> B["Catat:\n1) siapa\n2) topik"] --> C["Sudah (aman)"]');
  for (const text of ['sequenceDiagram\n A->>B: C[hello (test)]', 'graph LR\n A[(Database)] --> B[[Call (x)]]']) {
    expect(quoteFlowchartLabels(text)).toBe(text);
  }
});
import { renderToStaticMarkup } from "react-dom/server";
import { it, expect } from "vitest";
import { AskMikoChatTimeline } from "./ask-miko-chat-timeline";

it("formats teacher and Miko only and blocks remote images and HTML", () => {
  const roles = ["teacher", "ask_miko", "visitor", "learner"] as const;
  const html = renderToStaticMarkup(createElement(AskMikoChatTimeline, {
    labels: {teacher:"Teacher", ask_miko:"Miko", visitor:"Guest", learner:"You"}, locale:"id", ariaLabel:"Chat",
    messages: roles.map(messageRole => ({messageRole, messageId: messageRole, messageText:"**long** ~~length~~ ____ ![x](https://example.org/x) <script>alert(1)</script>"}))
  }));
  expect(html.match(/<strong>long<\/strong>/g)).toHaveLength(2);
  expect(html.match(/\*\*long\*\*/g)).toHaveLength(2);
  expect(html).not.toMatch(/<img|<script/);
});

it("offers only contextual next steps and protects drafts", async () => {
  const { nextSteps } = await import("./ask-miko-chat-timeline");
  expect(nextSteps("Mau coba soal serupa?", "")).toContain("Kasih soal serupa");
  expect(nextSteps("Mau coba soal serupa?", " ")).toEqual([]);
  expect(nextSteps("Itu saja.", "")).toEqual([]);
});

it("keeps each forum opener tied to the corresponding inline region", async () => {
  const { ForumCard } = await import("./test-center/teacher-ask-miko-forum");
  const html = renderToStaticMarkup(createElement(ForumCard, { topic: { conversationId:"second", section:"reading" } as never }));
  expect(html).toContain('aria-controls="thread-second"');
  expect(html).toContain('id="thread-second"');
});
