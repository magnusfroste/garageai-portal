import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// Execute the actual migration's portable UPDATE statements on disposable data;
// Cloud verifies/applies the complete PostgreSQL function and permissions separately.
const migration = readFileSync("drizzle/migrations/0110_simplify_model_and_garage_controls.sql", "utf8");
function database() {
  const db = new Database(":memory:");
  db.function("now", () => "2026-12-06T00:00:00Z");
  db.exec(`CREATE TABLE garage_models (offered boolean, paused_at text, updated_at text);
    CREATE TABLE garages (name text, disabled boolean, paused_by_admin boolean, paused_at text, paused_reason text, status text, updated_at text);
    CREATE TABLE curated_models (id text, garage text, garage_tier text, enabled boolean, disabled_reason text, updated_at text);`);
  return db;
}
test("migration turns only paused models into not-for-sale and clears their legacy pause", () => {
  const db = database();
  try {
    db.exec("INSERT INTO garage_models VALUES (true,'2026-12-01',NULL),(true,NULL,NULL),(false,NULL,NULL)");
    db.exec(migration.split(";")[0].replaceAll("public.", ""));
    expect(db.query("SELECT offered,paused_at FROM garage_models").all()).toEqual([{offered:0,paused_at:null},{offered:1,paused_at:null},{offered:0,paused_at:null}]);
  } finally { db.close(); }
});
test("legacy disabled garages migrate to private-safe admin pause, preserving existing reasons", () => {
  const db = database();
  try {
    db.exec("INSERT INTO garages VALUES ('blocked',true,false,NULL,'terms violation','disabled',NULL),('normal',false,false,NULL,NULL,'online',NULL)");
    db.exec(migration.split(";")[1].replaceAll("public.", ""));
    expect(db.query("SELECT disabled,paused_by_admin,paused_at,paused_reason,status FROM garages WHERE name='blocked'").get()).toEqual({disabled:0,paused_by_admin:1,paused_at:"2026-12-06T00:00:00Z",paused_reason:"terms violation",status:"pending"});
    expect(db.query("SELECT disabled,paused_by_admin,paused_at FROM garages WHERE name='normal'").get()).toEqual({disabled:0,paused_by_admin:0,paused_at:null});
  } finally { db.close(); }
});
test("admin Block and Unblock update both tiers together, never other models or Auto", () => {
  const db = database();
  try {
    db.exec("INSERT INTO curated_models VALUES ('city__kimi__pool','city','pool',true,NULL,NULL),('city__kimi__dedicated','city','dedicated',false,'failed_test',NULL),('city__qwen__pool','city','pool',true,NULL,NULL),('garageai-auto',NULL,'auto',true,NULL,NULL)");
    const statement = migration.match(/UPDATE public\.curated_models SET[\s\S]*?;/)?.[0];
    if (!statement) throw new Error("Missing atomic block update");
    const query = db.query(statement.replaceAll("public.", "").replaceAll("_blocked", ":blocked").replaceAll("target.garage", ":garage").replaceAll("base_id", ":base"));
    query.run({ blocked: 1, garage: "city", base: "city__kimi" });
    expect(db.query("SELECT enabled,disabled_reason FROM curated_models WHERE id LIKE 'city__kimi__%' ORDER BY id").all()).toEqual([{enabled:0,disabled_reason:"admin"},{enabled:0,disabled_reason:"admin"}]);
    query.run({ blocked: 0, garage: "city", base: "city__kimi" });
    expect(db.query("SELECT enabled,disabled_reason FROM curated_models WHERE id LIKE 'city__kimi__%' ORDER BY id").all()).toEqual([{enabled:0,disabled_reason:"paused"},{enabled:0,disabled_reason:"paused"}]);
    expect(db.query("SELECT enabled,disabled_reason FROM curated_models WHERE id IN ('garageai-auto','city__qwen__pool')").all()).toEqual([{enabled:1,disabled_reason:null},{enabled:1,disabled_reason:null}]);
  } finally { db.close(); }
});