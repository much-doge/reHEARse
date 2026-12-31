import { hasStationAccess } from "@/adapters/learning-station/access";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";
import { getPool } from "@/adapters/db/client";
import { getLearningRun, LearningStationError, reflection } from "@/adapters/learning-station/postgres-learning-station";
import { subjectTutor } from "@/adapters/learning-station/subject-tutor";

const schema = z.discriminatedUnion("kind", [
  z.object({kind:z.literal("report"),runId:z.uuid()}).strict(),
  z.object({kind:z.literal("ask"),message:z.string().trim().min(1).max(500),
    previousQuestion:z.string().trim().min(1).max(500).optional(),stage:z.enum(["explore","guided","practice"]),context:z.object({runId:z.uuid(),instanceId:z.uuid()}).strict().optional()}).strict(),
]);
const reply = (body: unknown,status=200) => Response.json(body,{status,headers:{"Cache-Control":"private, no-store",Vary:"Cookie"}});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return reply({error:"origin_rejected"},403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({error:"invalid_content"},415);
  try {
    const user = await currentUser();
    if (!user) return reply({error:"authentication_required"},401);
    if (user.role !== "learner") return reply({error:"learner_role_required"},403);
    if (!(await hasStationAccess(user.id))) return reply({error:"station_assignment_required"},403);
    const raw=await request.text();
    if (raw.length>4096) return reply({error:"request_too_large"},413);
    const parsed=schema.safeParse(await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null));
    if (!parsed.success) return reply({error:"invalid_request"},400);
    const data=parsed.data;
    const admitted=await getPool().query(`INSERT INTO learning_station_help_window AS w(learner_id,requests)
      VALUES($1,1) ON CONFLICT(learner_id) DO UPDATE SET
        requests=CASE WHEN w.opened_at<=now()-interval '1 minute' THEN 1 ELSE w.requests+1 END,
        opened_at=CASE WHEN w.opened_at<=now()-interval '1 minute' THEN now() ELSE w.opened_at END
      WHERE w.requests<12 OR w.opened_at<=now()-interval '1 minute' RETURNING requests`,[user.id]);
    if (!admitted.rowCount) return reply({error:"try_later"},429);
    if (data.kind==="report") return reply(await reflection(user.id,data.runId));
    const context=data.context;
    const item=context ? (await getLearningRun(user.id,context.runId)).instances.find(i=>i.id===context.instanceId) : null;
    if (context && !item) return reply({error:"not_available"},404);
    return reply(await subjectTutor(data,item));
  } catch(error) {
    return error instanceof LearningStationError ? reply({error:error.code},error.status) : reply({error:"temporarily_unavailable"},503);
  }
}
