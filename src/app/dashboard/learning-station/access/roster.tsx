"use client";
import { useActionState } from "react";
import type { StationMember } from "@/adapters/learning-station/access";

export type RosterState = { members: StationMember[]; q: string; offset: number; more: boolean; notice: string };

export function Roster({ initial, update }: {
  initial: RosterState;
  update: (state: RosterState, form: FormData) => Promise<RosterState>;
}) {
  const [state, submit, pending] = useActionState(update, initial);
  const { members, q, offset, more } = state;
  return <>
    <form action={submit} key={q} role="search">
      <input name="q" type="search" aria-label="Learner name or email" placeholder="Name or email" maxLength={254} defaultValue={q} />
      <button className="button button-primary" disabled={pending}>Search</button>
      {q && <button name="action" value="clear" className="button button-quiet" disabled={pending}>View assigned</button>}
    </form>
    <p role="status">{pending ? "Updating…" : state.notice}</p>
    <h2>{q ? "Search results" : "Assigned learners"}</h2>
    <form action={submit} aria-busy={pending}>
      <input type="hidden" name="q" value={q} />
      <input type="hidden" name="offset" value={offset} />
      {!members.length && !state.notice && <p>{q ? "No learners found. Try another name or email." : "No learners assigned yet."}</p>}
      {members.map(member => <div className="station-member" key={member.id}>
        <div><strong>{member.name}</strong><small>{member.email}</small></div>
        <button className={member.grant ? "button button-quiet" : "button button-primary"} disabled={pending}
          name="action" value={member.grant ? "revoke:" + member.grant : "assign:" + member.id}>
          {member.grant ? "Revoke" : "Assign"}
        </button>
      </div>)}
      {!!offset && <button className="button button-quiet" disabled={pending} name="action" value="previous">Previous</button>}
      {more && <button className="button button-quiet" disabled={pending} name="action" value="next">Next</button>}
    </form>
  </>;
}
