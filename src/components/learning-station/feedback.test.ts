import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Feedback, Mark } from "./feedback";
import { GuidedDog } from "./guided-dog";

for (const kind of ["correct","incorrect","partial","clue","revealed","complete"] as const) {
  it(`renders a persistent ${kind} status with a scene`, () => {
    const html = renderToStaticMarkup(createElement(Feedback, { kind, detail: "Look again." },
      createElement(GuidedDog, {compare: true, complete: false})));
    expect(html).toContain('role="status"');
    expect(html).toContain(`data-feedback="${kind}"`);
    expect(html).toContain("Look again.");
    expect(html).toContain('role="img"');
  });
}
it("keeps token marks out of accessible names", () => {
  for (const kind of ["selected","correct","incorrect","revealed"] as const) {
    const html = renderToStaticMarkup(createElement(Mark, {kind}));
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("<title>");
  }
});
