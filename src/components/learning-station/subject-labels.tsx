import type { SubjectLabelMap } from "@/domain/learning-station/subject-labels";
import "./subject-labels.css";

export function SubjectLabels({ labels: l }: { labels: SubjectLabelMap }) {
  return <section className="subject-map" aria-label="The sentence explained">
    <div className="subject-map-line">
      <div className="subject-map-group" role="group" aria-label="Complete subject">
        <strong>Complete subject</strong>
        <div className="subject-map-line">
          <span>{l.determiner}<small>Determiner</small></span>
          {l.adjectives && <span>{l.adjectives}<small>{l.adjectives.includes(" ") ? "Adjectives" : "Adjective"}</small></span>}
          <span><b>{l.head}</b><small>Head noun</small></span>
          {l.modifier && <span><u>{l.preposition}</u>{l.modifier.slice(l.preposition.length)}<small>Modifier</small></span>}
        </div>
      </div>
      <span>{l.verb}<small>{l.verb.includes(" ") ? "Verb group" : "Verb"}</small></span>
    </div>
    <p>Our main noun is <b>{l.head}</b>. {l.modifier
      ? <>Which {l.head}? The words <b>{l.modifier}</b> help us tell, so we keep them with <b>{l.head}</b>.</>
      : <>We keep <b>{[l.determiner, l.adjectives].filter(Boolean).join(" ")}</b> with it to name the whole group.</>}</p>
    <details>
      <summary>Explore this sentence</summary>
      <dl>
        {l.opening && <><dt>{l.opening} · Time</dt><dd>When does it happen? We leave this time expression outside the subject.</dd></>}
        <dt>{l.determiner} · Determiner</dt><dd>{l.determiner === "My" ? "Whose? This word connects the noun to the speaker." : "We mean a particular person, animal or thing."}</dd>
        {l.adjectives && <><dt>{l.adjectives} · Description</dt><dd>We learn more about {l.head} from {l.adjectives.includes(" ") ? "these adjectives" : "this adjective"}.</dd></>}
        {l.modifier && <><dt>{l.preposition} · Preposition</dt><dd>It begins the prepositional phrase <b>{l.modifier}</b>. This phrase modifies <b>{l.head}</b>. The noun <b>{l.inside}</b> sits inside that phrase.</dd></>}
        <dt>{l.verb} · Action</dt><dd>{l.verb.startsWith("is ") ? "We keep both words of the verb group together." : "This verb tells us what happens."} Here the subject ends before <b>{l.verb.split(" ")[0]}</b>.</dd>
        <dt>{l.rest} · {l.role}</dt><dd>{l.role === "Destination" ? "Where does the movement lead?" : l.role === "How" ? "This adverb tells us how they read." : "This names what or whom the action affects."}</dd>
      </dl>
    </details>
  </section>;
}
