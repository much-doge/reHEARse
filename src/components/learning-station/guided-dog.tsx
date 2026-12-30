function Pup({ friend = false }: { friend?: boolean }) {
  const fur = friend ? "#b08058" : "#ec9845";
  const ear = friend ? "#754534" : "#ad502c";
  return <g>
    <ellipse cx="97" cy="166" rx="84" ry="8" fill="#395d53" opacity=".17" />
    <path d="M54 139Q7 133 12 91q18 24 48 18" fill={fur} />
    <path d="M24 124Q9 108 12 91l24 16Z" fill="#fff2d3" />
    <path d="M40 153q-8-44 38-57l26-27 37 13-12 62H70Z" fill={fur} />
    <path d="M90 105q12 12 13 44l-3 12h25l8-56Z" fill="#fff1cf" />
    <path d="M46 120q35-3 26 34h9q10 0 10 12H45q-17-20 1-46" fill={fur} />
    <path fill="#fff2d3" d="M68 154q23-4 23 12H61zm29-29h18l-1 28q15 0 15 13H97zm31 27q17-2 17 14h-13Z" />
    <path d="M89 92q17 18 45 12" fill="none" stroke={friend ? "#227362" : "#355fe4"} strokeWidth="10" />
    <circle cx="123" cy="114" r="7" fill="#ffcd4d" stroke="#a16528" strokeWidth="2" />
    <g className={friend ? undefined : "studio-bark"}>
      <path d="M85 73Q67 24 98 20 154 7 158 61l15 6q11 36-45 32-35 0-43-26" fill={fur}/>
      <path d="M101 26Q74 15 57 51t24 36q30-5 20-61" fill={ear}/>
      <path d="M70 70q18 16 25-15" fill="none" stroke="#5d3425" opacity=".35" strokeWidth="3" strokeLinecap="round"/>
      <path d="M110 80q20-34 44-20l20 7q6 33-42 32Z" fill="#fff2d3"/>
      <path d="M131 74q17 10 32-1-9 26-26 15Z" fill="#512f25"/>
      <path d="M140 84q10-6 15 0-4 16-15 7Z" fill="#ee8270"/>
      <path d="M156 60q8-7 22-1 1 10-10 14-10-3-12-13" fill="#312c32"/>
      <ellipse cx="133" cy="49" rx="5" ry="7" fill="#29262d"/>
      <circle cx="135" cy="46" r="1.7" fill="white"/>
      <path d="M122 36q4-5 11-4" fill="none" stroke={ear} strokeWidth="4" strokeLinecap="round"/>
      <ellipse cx="118" cy="66" rx="9" ry="5" fill="#e97752"/>
      <g fill="#a86b45"><circle cx="148" cy="69" r="1.5"/><circle cx="142" cy="67" r="1.5"/></g>
    </g>
  </g>;
}

export function GuidedDog({ compare, complete }: { compare: boolean; complete: boolean }) {
  return <svg className="studio-dog" viewBox="0 0 360 256" role="img"
    aria-label={compare ? "Two dogs of different sizes. The smaller one is barking." : "A puppy barking in a sunny garden."}>
    <rect x="38" y="8" width="284" height="227" rx="112" fill="#c5dffd"/>
    <circle cx="240" cy="57" r="30" fill="#ffd36c"/>
    <path d="M52 84q4-22 28-16 13-44 54-10 25-5 30 26Z" fill="#fffdf6"/>
    <path d="M38 132q56-56 140-15t144-2v49H38Z" fill="#8fb7cc"/>
    <path d="M14 221q7-85 108-73 104 12 159-14 63-9 65 87Z" fill="#a9c8a0"/>
    <ellipse cx="180" cy="219" rx="168" ry="24" fill="#88af84"/>
    <path fill="#39775d" d="M36 193q-25-24-22-58 21 5 25 35 1-35 26-48 4 33-15 55l28-11-22 27Zm279 10q-36-41-21-51l18 19q-1-35 23-48 6 28-9 53l26-18-17 45Z"/>
    {compare && <g transform="translate(193 46) scale(-1 1)"><Pup friend /></g>}
    <g transform={compare ? "translate(182 95) scale(.76)" : "translate(61 24) scale(1.16)"}>
      <Pup />
      <path className="studio-sound" d="m184 47 12-11m-7 22 16-2m-19 13 13 8" fill="none" stroke="#754021" strokeWidth="5" strokeLinecap="round"/>
    </g>
    {complete && <path d="M205 228h99m-49 0v-7" stroke="#095b45" strokeWidth="4" strokeLinecap="round"/>}
  </svg>;
}
