import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { hasPrivateMachine } from "../../supabase/functions/_shared/privateMachines";
import { isGatewayTarget } from "../../supabase/functions/_shared/gatewayTargetFilter";

const source = readFileSync("supabase/functions/set-garage-paused/index.ts", "utf8");
function fixture(isAdmin: boolean, blocked = false) {
  let handler: (req: Request) => Promise<Response> = async () => new Response();
  const writes: Array<Record<string, unknown>> = [];
  const garage = { id: "g", operator_id: "owner", paused_by_admin: blocked };
  const q = { select() { return q; }, eq() { return q; }, maybeSingle: async () => ({ data: garage }), update(value: Record<string, unknown>) { writes.push(value); return q; }, then(resolve: (v: unknown) => unknown) { return Promise.resolve({ error: null }).then(resolve); } };
  const handlerSource = new Bun.Transpiler({ loader: "ts" }).transformSync(source.slice(source.indexOf("Deno.serve")));
  new Function("Deno", "corsHeaders", "json", "NAME_RE", "getCaller", "syncModels", handlerSource)(
    { serve: (fn: typeof handler) => { handler = fn; } }, {}, (data: unknown, status = 200) => Response.json(data, {status}), /^[a-z0-9-]+$/,
    async () => ({ admin: { from: () => q }, userId: "owner", isAdmin }), async () => {},
  );
  return { writes, run: (body: object) => handler(new Request("https://fixture.test", { method: "POST", body: JSON.stringify(body) })) };
}
test("admin can block their own garage and unblock through the same control", async () => {
  const f = fixture(true);
  expect((await f.run({ name:"city", paused:true, admin_block:true, reason:"terms violation" })).status).toBe(200);
  expect(f.writes[0].paused_by_admin).toBe(true);
  expect(f.writes[0].paused_reason).toBe("terms violation");
  expect((await f.run({ name:"city", paused:false, admin_block:true })).status).toBe(200);
  expect(f.writes[1]).toMatchObject({paused_at:null,paused_by_admin:false,paused_reason:null});
});
test("owner cannot lift an admin block or claim the admin control", async () => {
  const f = fixture(false, true);
  expect((await f.run({name:"city",paused:false})).status).toBe(403);
  expect((await f.run({name:"city",paused:true,admin_block:true})).status).toBe(403);
  expect(f.writes).toEqual([]);
});
test("kept block excludes the market, preserves private ownership and returns after unblock", () => {
  const g = {operator_id:"owner",connection_type:"mesh",disabled:false,paused_by_admin:true,paused_at:"2026-12-06T00:00:00Z"};
  expect(isGatewayTarget(g)).toBe(false);
  expect(hasPrivateMachine(g)).toBe(true);
  expect(isGatewayTarget({...g,paused_at:null,paused_by_admin:false})).toBe(true);
});