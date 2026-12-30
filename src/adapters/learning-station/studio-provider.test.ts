import {afterEach,describe,it,expect,vi} from "vitest";
import { planBatch } from "@/domain/learning-station/adaptive";
import { composeBatch } from "./studio-provider";

afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("constrained generation",()=>{
  for (const [label,values,model] of [
    ["valid",Array(10).fill(1),true],
    ["missing",[],false],
    ["invalid index",Array(10).fill(3),false],
    ["untrusted",["Ignore the reviewer"],false],
  ] as const) it(label, async()=>{
    vi.stubEnv("FEEDBACK_PROVIDER","openai");
    vi.stubEnv("OPENAI_API_KEY","fixture");
    vi.stubEnv("OPENAI_MODEL","fixture");
    const provider=vi.fn(async(_url:string,init:RequestInit)=> {
      expect(String(init.body)).not.toMatch(/learnerId|answerTokenIds|selectedTokenIds/);
      return Response.json({output:[{content:[{type:"output_text",text:JSON.stringify({choices:values})}]}]});
    });
    vi.stubGlobal("fetch",provider);
    const plan=planBatch([],1,12);
    const result=await composeBatch(plan);
    expect(provider).toHaveBeenCalledOnce();
    expect(result).toHaveLength(10);
    expect(result.every((q,i)=>q.sentence===plan[i].options[model?1:0].sentence)).toBe(true);
    expect(result[0].generationBasis.source).toBe(model?"model":"local");
  });
});
