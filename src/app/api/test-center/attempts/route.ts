import { z } from "zod";
import { listAttemptHistory } from "@protefl/adapters/postgres-attempt-history";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const id = z.union([z.uuid(),z.literal("")]).optional();
const date = z.union([z.iso.date().refine(s => !s.startsWith("0000")),z.literal("")]).optional();
const schema = z.strictObject({
  view: z.enum(["attempt","participant","package"]), page: z.number().int().min(1).max(100000),
  status: z.enum(["","completed","in_progress","archived"]).optional(),
  attention: z.enum(["","any","pending","missing","multiple","unfinished","recent"]).optional(),
  scope: z.enum(["","full","listening","structure","reading"]).optional(),
  actorId: id, resourceId: id, q: z.string().max(120).refine(s => !s.includes("\0")).optional(),
  from: date, to: date, csv: z.boolean().optional(),
}).refine(data => !data.from || !data.to || data.from<=data.to);

function csvCell(value: string | number) {
  const text = String(value);
  return '"' + (/^\s*[=+@-]|^[\t\r\n]/.test(text) ? "'" : "") + text.replaceAll('"','""') + '"';
}

export async function POST(request: Request) {
  const error = (status:number, code:string) => Response.json({error:code},{status,headers});
  if (!isSameOriginRequest(request)) return error(403,"origin_rejected");
  const user = await currentUser();
  if (!user) return error(401,"authentication_required");
  if (user.role !== "teacher" && user.role !== "admin") return error(404,"not_found");
  if (!request.headers.get("content-type")?.startsWith("application/json")) return error(415,"content_type_required");
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length>4096) return error(400,"invalid_request");
    body = JSON.parse(raw);
  } catch {
    return error(400,"invalid_request");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return error(400,"invalid_request");
  try {
    const page = await listAttemptHistory(user.id,user.role,parsed.data);
    if (!parsed.data.csv) return Response.json(page,{headers});
    const records = [
      ["Participant","Package","Revision","Assignment","Attempt","Scope","Status","Section","Last activity (UTC)","Source","Original result","Attention","Retakes","Attempt ID"],
      ...page.rows.map(r => [r.name,r.resourceTitle,r.packageVersion,r.assignmentTitle,r.number,r.scope,r.status,
        r.currentSection,new Date(r.activityAt).toISOString(),r.activitySource,r.scoreLabel ? "Original " + r.scoreLabel : "",r.flags.join(" | "),r.retakeCount,r.id]),
    ];
    return new Response(records.map(row=>row.map(csvCell).join(",")).join("\r\n"),{headers:{
      ...headers,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="attempt-history.csv"',
    }});
  } catch {
    return error(503,"attempt_history_unavailable");
  }
}
