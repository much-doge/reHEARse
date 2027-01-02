import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AskMikoPanel } from "./ask-miko-panel";

describe("Ask Miko learner panel", () => {
  it("shares its accessible header and chat shell while keeping close optional", () => {
    const learningStation = renderToStaticMarkup(
      <AskMikoPanel ariaLabel="Ask Miko" busy description="Saved with this lesson stage.">
        <p>Conversation timeline</p>
      </AskMikoPanel>,
    );
    const testCenter = renderToStaticMarkup(
      <AskMikoPanel ariaLabel="Ask Miko question tutor" description="Visible to your assigned teacher." closeLabel="Close" onClose={() => undefined}>
        <p>Conversation timeline</p>
      </AskMikoPanel>,
    );

    expect(learningStation).toContain('class="ask-miko-panel"');
    expect(learningStation).toContain('aria-label="Ask Miko"');
    expect(learningStation).toContain('aria-busy="true"');
    expect(learningStation).toContain("Saved with this lesson stage.");
    expect(learningStation).not.toContain("Close");
    expect(testCenter).toContain('aria-label="Ask Miko question tutor"');
    expect(testCenter).toContain('class="ask-miko-panel-close"');
    expect(testCenter).toContain(">Close</button>");
  });
});
