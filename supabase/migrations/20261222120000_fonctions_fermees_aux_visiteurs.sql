-- Lot sécurité (2026-12-22) : fonctions SECURITY DEFINER fermées aux visiteurs non connectés.
--
-- Par défaut, Postgres donne le droit EXECUTE à PUBLIC, donc aussi au rôle `anon`.
-- - Fonctions de déclencheur : aucun appel direct nécessaire. Un déclencheur s'exécute sans
--   vérifier EXECUTE (les autres fonctions de déclencheur du schéma n'ont déjà aucun droit).
-- - Fonctions appelées par l'application : réservées aux utilisateurs connectés, et deux d'entre
--   elles reçoivent le contrôle qui leur manquait.
-- is_responsable_of, is_star_in_departement et is_any_responsable restent ouvertes : les règles
-- d'accès des tables (écrites « to public ») les appellent aussi pour un visiteur, et elles ne
-- renvoient que « faux » sans connexion.

revoke execute on function public.notifier_stars_sans_departement() from public, anon, authenticated;
revoke execute on function public.sync_statut_role_star() from public, anon, authenticated;

revoke execute on function public.push_subscriptions_pour(uuid) from public, anon;
grant execute on function public.push_subscriptions_pour(uuid) to authenticated;

-- Déjà planifié ce jour-là, tous départements confondus, pour les seuls stars validés d'un
-- département dont l'appelant est responsable (avant : n'importe quel star).
create or replace function public.stars_planifies_le(
  p_stars uuid[], p_date date, p_exclure_poste uuid
) returns setof uuid
  language sql stable security definer
  set search_path to ''
as $$
  select distinct p.star_id
  from public.plannings p
  where p.date = p_date
    and p.star_id = any(p_stars)
    and (p_exclure_poste is null or p.poste_id <> p_exclure_poste)
    and exists (
      select 1 from public.demandes_departement dd
      where dd.star_id = p.star_id and dd.statut = 'valide'
        and public.is_responsable_of(dd.departement_id)
    );
$$;
revoke execute on function public.stars_planifies_le(uuid[], date, uuid) from public, anon;
grant execute on function public.stars_planifies_le(uuid[], date, uuid) to authenticated;

-- Supprime un abonnement expiré, seulement s'il est lisible par l'appelant (le sien, ou celui
-- d'un star validé de son département), comme push_subscriptions_pour (avant : n'importe lequel).
create or replace function public.supprimer_abonnement_push(p_endpoint text)
  returns void
  language sql security definer
  set search_path to ''
as $$
  delete from public.push_subscriptions ps
  where ps.endpoint = p_endpoint
    and (
      ps.user_id = auth.uid()
      or exists (
        select 1 from public.demandes_departement dd
        where dd.star_id = ps.user_id and dd.statut = 'valide'
          and public.is_responsable_of(dd.departement_id)
      )
    );
$$;
revoke execute on function public.supprimer_abonnement_push(text) from public, anon;
grant execute on function public.supprimer_abonnement_push(text) to authenticated;
