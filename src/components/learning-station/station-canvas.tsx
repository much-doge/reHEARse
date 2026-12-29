"use client";

import { useState, type ReactNode } from "react";
import { blocks, compositions, type LessonBlock } from "@/domain/learning-station/subjects";

export function StationCanvas({ renderBlock }: { renderBlock: (block: LessonBlock) => ReactNode }) {
  const [order, setOrder] = useState<string[]>([...compositions.open]);
  const [arranging, setArranging] = useState(false);
  const visible = new Set(order);

  function move(id: string, offset: -1 | 1) {
    const index = order.indexOf(id);
    const target = index + offset;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
  }

  function visit(id: string) {
    if (!visible.has(id)) setOrder((current) => [...current, id]);
    window.requestAnimationFrame(() => document.getElementById(`station-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function compose(next: readonly string[]) {
    setOrder([...next]);
    setArranging(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return <div className="ls-composition">
    <div className="ls-composition-head">
      <div>
        <p className="eyebrow">Your composition</p>
        <p className="ls-composition-note">Begin anywhere. Move, hide or bring back any block.</p>
      </div>
      <div className="ls-composition-actions">
        <button type="button" className="button button-quiet" onClick={() => compose(compositions.open)} aria-label="Use the open arrangement">Open arrangement</button>
        <button type="button" className="button button-quiet" onClick={() => compose(compositions.questionFirst)} aria-label="Begin with a question">Question first</button>
        <button type="button" className="button button-primary" aria-expanded={arranging} onClick={() => setArranging(!arranging)}>{arranging ? "Done arranging" : "Arrange blocks"}</button>
      </div>
    </div>

    {arranging && <section className="ls-arranger" aria-label="Arrange lesson blocks">
      <p className="ls-arranger-intro">Choose what is present and where it sits. The blocks keep their meaning when you move them.</p>
      <ol className="ls-arranger-list">
        {order.map((id, index) => {
          const block = blocks.find((item) => item.id === id)!;
          return <li key={id}>
            <span><strong>{block.title}</strong><small>{block.kind}</small></span>
            <div>
              <button type="button" className="button button-quiet" disabled={index === 0} onClick={() => move(id, -1)} aria-label={`Move ${block.title} earlier`}>↑</button>
              <button type="button" className="button button-quiet" disabled={index === order.length - 1} onClick={() => move(id, 1)} aria-label={`Move ${block.title} later`}>↓</button>
              <button type="button" className="button button-quiet" onClick={() => setOrder((current) => current.filter((item) => item !== id))}>Remove</button>
            </div>
          </li>;
        })}
      </ol>
      {blocks.filter((block) => !visible.has(block.id)).length > 0 && <div className="ls-add-blocks">
        <span>Bring a block back</span>
        {blocks.filter((block) => !visible.has(block.id)).map((block) => <button key={block.id} type="button" className="button button-quiet" onClick={() => setOrder((current) => [...current, block.id])}>Add {block.title}</button>)}
      </div>}
    </section>}

    <div className="ls-block-stack">
      {order.map((id, index) => {
        const block = blocks.find((item) => item.id === id)!;
        return <section className="ls-block" id={`station-${id}`} key={id} aria-labelledby={`station-title-${id}`}>
          <header className="ls-block-head">
            <div><p className="eyebrow">{block.kind}</p><h2 id={`station-title-${id}`}>{block.title}</h2></div>
            <nav aria-label={`Relations from ${block.title}`} className="ls-relations">
              {block.relationIds.filter((related) => related !== id).map((related) => {
                const target = blocks.find((item) => item.id === related)!;
                return <button key={related} type="button" className="ls-relation" onClick={() => visit(related)} aria-label={`Go to ${target.title}`}>↗ {target.title}</button>;
              })}
            </nav>
          </header>
          <div className="ls-block-body">{renderBlock(block)}</div>
          <div className="ls-block-controls">
            <button type="button" className="button button-quiet" onClick={() => move(id, -1)} disabled={index === 0}>Move earlier</button>
            <button type="button" className="button button-quiet" onClick={() => move(id, 1)} disabled={index === order.length - 1}>Move later</button>
            <button type="button" className="button button-quiet" onClick={() => setOrder((current) => current.filter((item) => item !== id))}>Remove block</button>
          </div>
        </section>;
      })}
    </div>
  </div>;
}
