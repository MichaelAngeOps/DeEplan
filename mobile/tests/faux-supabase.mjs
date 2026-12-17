// Faux Supabase pour les essais des apps : un star, deux shifts, connexion Google simulée.
// Aucun accès à la vraie base. Le site doit être construit avec NEXT_PUBLIC_SUPABASE_URL=ADRESSE.
import { createHash, generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { createServer } from "node:http";

export const PORT_SUPABASE = 54399;
const ADRESSE = `http://localhost:${PORT_SUPABASE}`;
const ID = "11111111-1111-4111-8111-111111111111";
const UTILISATEUR = { id: ID, aud: "authenticated", role: "authenticated", email: "sam@test.deeplan", app_metadata: {}, user_metadata: {}, identities: [], created_at: "2026-01-01T00:00:00Z" };

export function demarrerFauxSupabase() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const jeton = () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const corps = `${b64({ alg: "ES256", typ: "JWT", kid: "k1" })}.${b64({ sub: ID, aud: "authenticated", role: "authenticated", email: UTILISATEUR.email, exp, iat: exp - 3600, iss: `${ADRESSE}/auth/v1` })}`;
    return { exp, jeton: `${corps}.${sign("sha256", Buffer.from(corps), { key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url")}` };
  };
  const [annee, mois] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date()).split("-");
  const shift = { id: "22222222-2222-4222-8222-222222222222", date: `${annee}-${mois}-20`, statut: "de_service", heure_debut: "09:00:00", heure_fin: "12:00:00", description: null, postes: { nom: "Porte", sections: { nom: "Accueil" } } };
  const tables = {
    utilisateurs: [{ id: ID, prenom: "Sam", nom: "Essai", email: UTILISATEUR.email }],
    roles_utilisateurs: [{ role: "star", statut: "valide" }],
    demandes_departement: [{ departement_id: "d1", statut: "valide" }],
    plannings: [shift],
  };
  /** Demandes de connexion reçues : adresse de retour et défi PKCE, par code émis. */
  const connexions = new Map();
  const etat = { connexions, dernierCode: null };

  const serveur = createServer(async (req, res) => {
    const url = new URL(req.url, ADRESSE);
    let recu = "";
    for await (const c of req) recu += c;
    const repondre = (code, corps) => {
      res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "content-range": "*/0" });
      res.end(corps === undefined || req.method === "HEAD" ? "" : JSON.stringify(corps));
    };
    if (req.method === "OPTIONS") return repondre(200);

    if (url.pathname === "/auth/v1/authorize") {
      etat.dernierCode = randomUUID();
      connexions.set(etat.dernierCode, { retour: url.searchParams.get("redirect_to"), defi: url.searchParams.get("code_challenge") });
      res.writeHead(200, { "content-type": "text/html" });
      return res.end(`<meta name="viewport" content="width=device-width"><h1>Connexion Google (essai)</h1>
<a style="font-size:24px;display:block;height:90vh" href="${url.searchParams.get("redirect_to")}?code=${etat.dernierCode}">Accepter</a>`);
    }
    if (url.pathname === "/auth/v1/token") {
      const { auth_code, code_verifier } = JSON.parse(recu);
      const attendu = connexions.get(auth_code)?.defi;
      if (!attendu || createHash("sha256").update(code_verifier).digest("base64url") !== attendu)
        return repondre(400, { code: "bad_code_verifier", message: "PKCE" });
      const j = jeton();
      return repondre(200, { access_token: j.jeton, refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: j.exp, user: UTILISATEUR });
    }
    if (url.pathname.endsWith("/jwks.json"))
      return repondre(200, { keys: [{ ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "ES256", use: "sig", key_ops: ["verify"] }] });
    if (url.pathname === "/auth/v1/user")
      return req.headers.authorization?.split(".").length === 3 ? repondre(200, UTILISATEUR) : repondre(401, { code: "no_authorization", message: "x" });
    if (url.pathname === "/auth/v1/logout") return repondre(204);

    const table = url.pathname.split("/").pop();
    if (req.method === "POST" && url.pathname.includes("/rpc/creer_echange_shift"))
      return repondre(200, "33333333-3333-4333-8333-333333333333");
    const lignes = (tables[table] ?? []).filter((l) =>
      !l.date || url.searchParams.getAll("date").every((f) => (f.startsWith("gte.") ? l.date >= f.slice(4) : f.startsWith("lt.") ? l.date < f.slice(3) : true)));
    const un = (req.headers.accept ?? "").includes("vnd.pgrst.object");
    return un ? (lignes[0] ? repondre(200, lignes[0]) : repondre(406, { code: "PGRST116", message: "0 rows" })) : repondre(200, lignes);
  }).listen(PORT_SUPABASE);
  return { ...etat, etat, arreter: () => serveur.close() };
}
