import { SleepingCat } from "./cat";
import { GuidedDog } from "./guided-dog";
import type { SubjectPage } from "./subject-pages";

function StudioScene({ focus }: { focus?: string }) {
  return <svg viewBox="0 0 420 306" role="img" aria-label="Two artists in a studio. The artist in blue looks down at a wristwatch. The artist in amber holds a paintbrush." data-focus={focus}>
    <rect width="420" height="306" fill="#faebce"/>
    <path d="M22 209V92a72 72 0 0 1 144 0v117Z" fill="#a8d7d5" stroke="#fffaf1" strokeWidth="10"/>
    <circle cx="102" cy="76" r="31" fill="#fff4ba"/>
    <path d="M23 164q34-63 71-26t72-13v81H23" fill="#619989"/>
    <path d="M94 20v186M22 110h144" stroke="#fffaf1" strokeWidth="7"/>
    <g transform="rotate(6 325 61)"><path fill="#fffaf0" stroke="#af7344" strokeWidth="5" d="M279 19h104v115H279Z"/><circle cx="335" cy="63" r="26" fill="#ef8460"/><path d="M285 95l33-29 27 27 32-21v55h-92" fill="#416d62"/></g>
    <g className="other-artist">
      <path d="M243 278q-4-103 36-121l42-1q47 11 56 122" fill="#dc8c28"/>
      <path d="M276 159l24 25 26-25" fill="#fff3d3"/>
      <path d="M263 126q-20-59 38-60t40 83l-71 4" fill="#302e3c"/>
      <circle cx="334" cy="76" r="25" fill="#302e3c"/>
      <path d="M263 112q0-26 13-23 8 19 44 23v16q-6 32-33 26-27-4-24-42" fill="#975136"/>
      <path d="M274 118v3m22-3v3m-16 16q6 4 12 0" stroke="#30212c" strokeWidth="4" strokeLinecap="round" fill="none"/>
      <path d="M346 207l19-70" stroke="#592f25" strokeWidth="6" strokeLinecap="round"/>
      <path d="M360 145q-9-15 12-34 9 22-4 36" fill="#207c70"/>
      <path d="M356 239l-9-45" stroke="#975136" strokeWidth="24" strokeLinecap="round"/>
    </g>
    <g className="main-artist">
      <path className="blue-shirt" d="M46 290l10-76q4-48 61-54l55 2q41 9 56 53l-27 15 8 60" fill="#365ee4"/>
      <path d="M116 161l23 31 30-30-8-35-37 8" fill="#cb6a45"/>
      <path d="M112 163l-11 10 19 30 19-11 21 11 20-35-12-6-29 27" fill="#9bbefd"/>
      <g transform="rotate(14 145 113)">
        <path d="M99 113q-20-53 39-60 57-6 55 43l-13 24-66 17" fill="#4d2f31"/>
        <path d="M112 103q18 3 27-25 14 22 48 16l-2 33q-5 41-41 35-24-2-29-30-20 2-17-18 2-11 14-5" fill="#ee9865"/>
        <path d="M132 117q6 5 12 0m19-1q6 5 12-1m-28 27q8 4 15-1" fill="none" stroke="#47272c" strokeWidth="3.5" strokeLinecap="round"/>
        <path d="M90 77Q99 31 155 42q43 6 44 29L95 91Z" fill="#224e47"/>
        <path d="M139 42l4-11" stroke="#224e47" strokeWidth="7" strokeLinecap="round"/>
      </g>
      <path d="M83 231l13 28 112-34" fill="none" stroke="#ee9865" strokeWidth="29" strokeLinejoin="round" strokeLinecap="round"/>
      <g transform="rotate(-14 175 235)">
        <rect x="166" y="216" width="18" height="38" rx="5" fill="#312d3c"/>
        <circle cx="175" cy="235" r="14" fill="#fff9da" stroke="#34344d" strokeWidth="3"/>
        <path d="M175 225v10l7 4" fill="none" stroke="#34344d" strokeWidth="2.5"/>
      </g>
    </g>
    <path d="M0 276h420v30H0" fill="#ad704a"/>
    <ellipse cx="254" cy="280" rx="46" ry="10" fill="#fff4de"/>
    {[["#3561db",229],["#eb724e",250],["#167460",271]].map(([fill,cx])=><ellipse key={cx} cx={cx} cy="278" rx="8" ry="4" fill={String(fill)}/>)}
    {focus === "watch" && <circle className="scene-accent" cx="175" cy="235" r="26" stroke="#fff6ad" strokeWidth="4" fill="none"/>}
    {focus === "person" && <path className="scene-accent" d="M212 67l21-10m-17 26h26m-34-31 14-19" stroke="#2549af" strokeLinecap="round" strokeWidth="5"/>}
    {focus === "blue" && <path className="scene-accent" d="M55 204q6-30 46-38m74-2q33 3 49 43" stroke="#fff5ac" strokeWidth="5" strokeLinecap="round" fill="none"/>}
  </svg>;
}

function Plant({ leaves }: { leaves: boolean }) {
  return <svg viewBox="0 0 420 306" role="img" aria-label={leaves ? "Sunlight falls on new green leaves." : "Rain soaks into soil around the branching roots of a young plant."}>
    <rect width="420" height="306" fill="#d6ebe6"/>
    <circle cx="321" cy="64" r="37" fill="#ffd573"/>
    <path d="M0 160Q93 122 230 155T420 139V306H0" fill="#b77550"/>
    <path d="M0 204q114-49 246-9t174-16v127H0" fill="#854e3c"/>
    <g fill="none" strokeLinecap="round">
      <path d="M208 158Q198 97 241 35" stroke="#295a3d" strokeWidth="9"/>
      <path d="M208 158q13 67-25 126m27-96q37 3 69 51m-73-31q-53-26-79 29m73 14-36-23m85-18 43-6m-86 34 27 26" stroke="#ffdfa6" strokeWidth="6"/>
      {leaves ? <path d="M287 84l-34 25m52-5-22 30m-6-83-22 6" stroke="#e19622" strokeWidth="5"/> :
        [68,115,318,355].map(x=><path key={x} d={`M${x} 97l-8 19m0 58-8 19m0 43-8 19`} stroke="#57bce2" strokeWidth="6"/>)}
    </g>
    <path d="M211 136Q125 141 118 58q84 4 93 78m4-32q7-60 81-50-11 56-81 50" fill="#287454"/>
    <path d="M216 84Q161 60 183 14q49 12 33 70m-4 60q44-52 94-10-43 41-94 10" fill="#72a74c"/>
    {!leaves && <path d="M39 63q-13-29 19-32 25-41 53-4 36-8 39 36Z" fill="#fffaf0"/>}
  </svg>;
}

export function LessonScene({ page }: { page: SubjectPage }) {
  return <div className="lesson-scene" data-scene={page.scene}>
    {page.scene === "comic" ? <svg viewBox="0 0 390 260" role="img"
      aria-label={page.predict ? "An open map with a pencil" : "An open comic with illustrated panels"}>
      <ellipse cx="196" cy="218" rx="166" ry="19" fill="#e6cda4"/>
      <path d="M32 47h325v169H32Z" fill="#164e48"/>
      <path d="M40 35q80-20 155 12 75-32 154-12v170q-80-20-154 4-75-24-155-4Z" fill="#fffdf2"/>
      <path d="M195 47v162" stroke="#e7dabc" strokeWidth="4"/>
      {page.predict ? <>
        <path d="M60 78l60 85 86-90 48 98 69-70" stroke="#73b4bf" strokeWidth="22" fill="none"/>
        <path d="M69 168L99 82l112 75 78-97" stroke="#bc4831" strokeWidth="5" fill="none" strokeDasharray="8 6"/>
        <path d="M272 200l82-104" stroke="#f0a521" strokeWidth="14"/>
        <path d="M267 195l10 9-18 9Z" fill="#203f41"/>
      </> : <>
        <path fill="#7ec3c5" d="M53 47h124v77H53zM212 60h123v122H212z"/>
        <path fill="#f2a53b" d="M53 132h124v49H53zM271 69l10 36 39-9-25 27 23 33-39-14-13 32-5-32-39 6 26-29-23-34 34 17Z"/>
        <ellipse cx="115" cy="82" rx="43" ry="23" fill="white"/>
        <path d="M108 100l-12 15 25-13" fill="white"/>
        {[99,115,131].map(x=><circle key={x} cx={x} cy="82" r="4" fill="#26504c"/>)}
      </>}
    </svg> : page.scene === "cat" ? <SleepingCat /> : page.scene === "dog" ? <GuidedDog compare={false} complete={false}/> :
      page.scene === "studio" ? <StudioScene focus={page.focus}/> : <Plant leaves={!!page.check}/>}
  </div>;
}
