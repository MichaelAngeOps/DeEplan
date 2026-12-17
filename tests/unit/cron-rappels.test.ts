import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pousser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/notify", () => ({ pousserRappelsDispos: pousser }));
const { GET } = await import("@/app/api/cron/rappels-dispos/route");

const appel = (autorisation?: string) =>
  GET(
    new Request("https://deeplan.test/api/cron/rappels-dispos", {
      headers: autorisation ? { authorization: autorisation } : {},
    }),
  );

describe("tâche quotidienne des push de rappel", () => {
  beforeEach(() => {
    pousser.mockReset().mockResolvedValue({ actif: true, rappels: 0, appareils: 0 });
    vi.stubEnv("CRON_SECRET", "secret-essai");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("refuse un appel sans le bon secret", async () => {
    for (const a of [undefined, "Bearer autre", "secret-essai"])
      expect((await appel(a)).status).toBe(401);
    expect(pousser).not.toHaveBeenCalled();
  });

  it("reste fermée si le secret n'est pas configuré", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await appel("Bearer ")).status).toBe(401);
    expect(pousser).not.toHaveBeenCalled();
  });

  it("envoie avec le bon secret", async () => {
    const res = await appel("Bearer secret-essai");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ actif: true, rappels: 0, appareils: 0 });
  });

  it("Vercel appelle cette route, hors du contrôle de session", () => {
    const { crons } = JSON.parse(readFileSync("vercel.json", "utf8"));
    expect(crons).toEqual([{ path: "/api/cron/rappels-dispos", schedule: "0 15 * * *" }]);
    expect(readFileSync("src/proxy.ts", "utf8")).toContain("|api/cron/|");
  });
});
