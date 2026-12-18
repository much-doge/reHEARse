"use client";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { useState, useRef, useEffect, memo } from "react";

// Only propose a repair for plain boxes, not cylinders, subroutines or quoted text.
export function quoteFlowchartLabels(source: string) {
  if (!/^\s*(?:graph|flowchart)\s+(?:TD|TB|LR|RL|BT)\b/i.test(source)) return source;
  return source.replace(/(\w)\[([^\[\]]+)\]/g, (box, id, label: string) => {
    if (/^[(/\\]/.test(label.trimStart())) return box;
    const wrapped = label.startsWith('"') && label.endsWith('"');
    const text = wrapped ? label.slice(1, -1) : label;
    const repaired = text.replace(/"([^"\n]+)"/g, "“$1”");
    if (repaired.includes('"') || (repaired === text && (wrapped || !/[()]/.test(text)))) return box;
    return `${id}["${repaired}"]`;
  });
}

// Keep all parsing inside an opaque, network-restricted document. The parent
// only displays the result as a non-interactive image, never as DOM markup.
function Diagram({ source }: { source: string }) {
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [scale, zoom] = useState(1);
  const host = useRef<HTMLElement>(null);
  useEffect(() => {
    const frame = document.createElement("iframe");
    frame.sandbox.add("allow-scripts");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:absolute;left:-9999px;width:900px;visibility:hidden";
    const nonce = crypto.randomUUID().replaceAll("-", "");
    const cleanup = () => { clearTimeout(timer); window.removeEventListener("message", receive); frame.remove(); };
    const fail = () => { cleanup(); setFailed(true); };
    const timer = window.setTimeout(fail, 8000);
    function receive(event: MessageEvent) {
      if (event.source !== frame.contentWindow || event.origin !== "null") return;
      if (event.data === "ready") return frame.contentWindow?.postMessage({ source, repaired: quoteFlowchartLabels(source) }, "*");
      if (typeof event.data !== "string" || !event.data.startsWith("<svg") || event.data.length > 600000) return fail();
      setImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(event.data));
      cleanup();
    }
    if (source.length > 3500 || source.split(/\n|;/).length > 70 || /%%|---|[<>]|\b(?:click|href|linkStyle|classDef|style|callback|icon|image|url|javascript|data)\b|:\/\//i.test(source.replace(/->>|[-=.]>/g, ""))) {
      queueMicrotask(fail);
      return cleanup;
    }
    window.addEventListener("message", receive);
    frame.srcdoc = String.raw`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><body><script nonce="${nonce}" src="/miko-diagram.js"></script><script nonce="${nonce}">
      addEventListener('message', async e => {
        if(e.source !== parent) return;
        try {
          const flow=/^\s*(?:graph|flowchart)\s/i.test(e.data.source);
          const rose=flow ? {
            theme:'base',themeVariables:{fontFamily:'Arial, sans-serif',fontSize:'16px'},
            themeCSS:'text,tspan{font-weight:800!important}'
          } : {};
          mermaid.initialize({...rose,startOnLoad:false,securityLevel:'strict',htmlLabels:false,flowchart:{htmlLabels:false},maxEdges:80,maxTextSize:3500,suppressErrorRendering:true});
          const {source,repaired}=e.data;
          let input=source;
          if(repaired!==source && repaired.length<=3500 && !(await mermaid.parse(source,{suppressErrors:true}))) {
            input=repaired;
          }
          const {svg}=await mermaid.render('miko',input);
          const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
          if(root.localName!=='svg'||root.querySelector('foreignObject,script,image,a,animate,set')) throw Error();
          const box=root.getAttribute('viewBox').split(/\s+/).map(Number);
          if(box.length!==4||!box.every(Number.isFinite)||box[2]<=0||box[3]<=0) throw Error();
          if(flow){
            const nodes=root.querySelectorAll('g.node');
            let step=0;
            nodes.forEach((node,index)=>{
              const diamond=node.querySelector(':scope > polygon')?.points.length===4;
              const tone=diamond?'choice':index===0?'start':index===nodes.length-1?'end':step++%2?'berry':'iris';
              node.setAttribute('data-rose',tone);
            });
            const style=document.createElementNS(root.namespaceURI,'style');
            style.textContent="#miko{background:#fffaf9}#miko .node{--c:#48203e;--t:white}#miko [data-rose=choice]{--c:#ffab86;--t:#43152c}#miko [data-rose=iris]{--c:#6444aa}#miko [data-rose=berry]{--c:#b52159}#miko [data-rose=end]{--c:#007568}#miko .node :is(rect,path,polygon){fill:var(--c)!important;stroke:var(--c)!important;stroke-width:2px!important;filter:none!important}#miko .node rect{rx:15px}#miko .node :is(text,tspan){fill:var(--t)!important}#miko tspan{font:800 16px Arial!important}#miko .flowchart-link{stroke:#48203e!important;stroke-width:2.6px!important}#miko marker path{fill:#48203e!important;stroke:#48203e!important}#miko .edgeLabel rect{fill:white!important;opacity:1!important}#miko .edgeLabel :is(text,tspan){fill:#48203e!important}";
            root.append(style);
          }
          root.setAttribute('width',box[2]);root.setAttribute('height',box[3]);
          parent.postMessage(new XMLSerializer().serializeToString(root),'*');
        } catch {parent.postMessage('error','*')}
      },{once:true}); parent.postMessage('ready','*');</script>`;
    host.current?.append(frame);
    return cleanup;
  }, [source]);
  return <figure ref={host}>
    {!image || failed ? <pre><code>{source}</code></pre> : <>
      <button type="button" onClick={() => { zoom(1); dialog.current?.showModal(); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="Diagram" onError={() => setFailed(true)} /> ↗ Zoom
      </button>
      <dialog ref={dialog} aria-label="Diagram">
        <button type="button" onClick={() => zoom(Math.max(.5, scale-.5))}>−</button>
        <button type="button" onClick={() => zoom(1)}>Reset</button>
        <button type="button" onClick={() => zoom(Math.min(5, scale+.5))}>+</button>
        <button type="button" onClick={() => dialog.current?.close()}>Close</button>
        <div tabIndex={0} style={{overflow:"auto",maxHeight:"75dvh"}}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img style={{width:`${scale*100}%`,maxWidth:"none"}} src={image} alt={source} />
        </div>
      </dialog>
      <details><summary>Mermaid</summary><pre>{source}</pre></details>
    </>}
  </figure>;
}

export const MikoRich = memo(function MikoRich({ text }: { text: string }) {
  return <div className="miko-rich"><Markdown remarkPlugins={[gfm]} skipHtml components={{
    img: ({alt}) => <span>{alt}</span>, a: ({children}) => <span>{children}</span>,
    input: () => null, table: ({children}) => <div className="miko-table"><table>{children}</table></div>,
    pre: ({children}) => <div className="miko-code">{children}</div>,
    code: ({className,children}) => className === "language-mermaid" ? <Diagram key={String(children)} source={String(children)} /> : <code>{children}</code>,
  }}>{text}</Markdown></div>;
});
