import { useId } from "react";

export function SleepingCat() {
  const prefix = useId();
  return <svg viewBox="0 0 440 355" role="img" aria-label="A little orange cat sleeping on two books beside a sunny window.">
    <defs>
      <clipPath id={prefix + "-window"}><path d="M97 260V151a123 123 0 0 1 246 0v109Z"/></clipPath>
      <pattern id={prefix + "-dots"} width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill="#764a38" opacity=".3"/></pattern>
    </defs>
    <g clipPath={`url(#${prefix}-window)`}>
      <path fill="#bfd9fa" d="M90 20h260v250H90z"/>
      <circle cx="274" cy="102" r="42" fill="#ffda81"/>
      <path fill="#fffdf7" d="M65 130q10-25 38-18c5-32 49-34 58-4q30-5 39 22zm180 29q6-17 25-15c9-30 52-25 54-3q27-5 40 18z"/>
      <path fill="#87abc9" d="M60 200q60-58 163 2t150-17v90H70z"/>
      <path stroke="#fffbeb" strokeWidth="9" d="M220 20v240M90 169h260"/>
    </g>
    <ellipse cx="225" cy="312" rx="190" ry="13" fill="#e3daca"/>
    <g fill="#427c62"><path d="M92 249Q34 227 26 173q52 8 66 76"/><path d="M88 226Q57 151 87 126q27 35 1 100"/><path d="M88 250q-3-65 43-74-1 52-43 74"/></g>
    <path d="M87 263v-84m0 65-40-46m40 51 31-51" fill="none" stroke="#174f48" strokeWidth="3"/>
    <path d="M46 242h82l-12 65H59z" fill="#c37755"/><rect x="40" y="235" width="93" height="15" rx="5" fill="#e49a74"/>
    <path d="M355 279H113q-21 17 0 34h242" strokeWidth="7" strokeLinejoin="round" stroke="#194d51" fill="#fff3cf"/>
    <path d="M128 246h244q21 17 0 34H128" strokeWidth="7" strokeLinejoin="round" stroke="#325de3" fill="#fff9e8"/>
    <path d="M129 263h225m-218 34h199" stroke="#d4c5a3" strokeWidth="2"/>
    <path d="M301 282v27l-9-8-9 8v-27" fill="#e77e48"/>
    <path fill="#ee8f42" d="M175 237c0-120 168-128 182-33q6 39-40 41H195z"/>
    <path fill={`url(#${prefix}-dots)`} d="M195 237q74-42 154-54 25 58-34 61z"/>
    <path fill="#bd562b" d="M245 154q18 40 20-4l15-1q4 46 19 4l13 6q-10 43 13 8-33-29-80-13"/>
    <path fill="#f5a253" d="M128 196l-3-55 42 28q16-3 29 0l39-31-3 59c22 60-117 73-104-1"/>
    <path fill="#be5e40" d="M134 158l4 25 16-9zm92-1-2 24-15-9z"/>
    <path fill="#fff1cf" d="M140 230q23-31 40-15 22-14 42 16-40 34-82-1"/>
    <g stroke="#442f29" strokeWidth="3.5" fill="none" strokeLinecap="round">
      <path d="M147 205q8 11 18 0m30 0q8 11 18 0m-42 19q5 5 9-2 5 7 10 2M180 222v-4m-36-1-29-5m30 13-29 5m101-13 26-6m-26 14 26 4"/>
    </g>
    <path fill="#633c2c" d="M174 215h12l-6 6z"/>
    <path stroke="#db712d" strokeWidth="26" strokeLinecap="round" fill="none" d="M344 211q18 42-90 25"/>
    <path stroke="#ffdfaa" strokeWidth="26" strokeLinecap="round" d="M259 237l-11-2"/>
    <g fill="#234780" fontFamily="Georgia,serif" fontWeight="bold"><text x="158" y="149" fontSize="21">z</text><text x="174" y="131" fontSize="29">z</text><text x="190" y="105" fontSize="36">Z</text></g>
    <path fill="#e2a03f" d="m371 116 4 14 12 4-12 4-4 14-4-14-12-4 12-4zM64 73l3 10 10 3-10 3-3 10-3-10-10-3 10-3z"/>
  </svg>;
}
