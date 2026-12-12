-- V5 : le responsable ouvre ou ferme le tableau des disponibilités de son département.
--
-- Un seul interrupteur par département, valable pour tous les mois (ouvert par défaut : rien ne change
-- pour les départements existants). Fermé : les stars du département ne peuvent plus ajouter, modifier
-- ni effacer leurs disponibilités, sans message particulier ; pour un changement, ils s'adressent au
-- responsable.
--
-- Les disponibilités appartiennent au star, pas au département : un star présent dans plusieurs
-- départements est bloqué dès que l'un d'eux est fermé (sinon il pourrait contourner la fermeture).
--
-- Le blocage est fait par un déclencheur, et pas seulement par l'interface, pour qu'un appel direct à
-- l'API ne le contourne pas. Il ne vise que les écritures du star lui-même : les suppressions en
-- cascade (suppression de compte) passent toujours.

alter table public.departements
  add column dispos_ouvertes boolean not null default true;

-- Vrai si l'un des départements du star a fermé son tableau des disponibilités.
create function public.dispos_fermees_pour(p_star uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select exists (
    select 1
    from public.star_sections ss
    join public.sections s on s.id = ss.section_id
    join public.departements d on d.id = s.departement_id
    where ss.star_id = p_star and not d.dispos_ouvertes
  );
$function$;

revoke all on function public.dispos_fermees_pour(uuid) from public, anon, authenticated;
grant execute on function public.dispos_fermees_pour(uuid) to service_role;

-- Pour l'écran « Mes disponibilités » : le star connecté peut-il modifier ses disponibilités ?
create function public.mes_dispos_fermees()
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select public.dispos_fermees_pour(auth.uid());
$function$;

revoke all on function public.mes_dispos_fermees() from public, anon;
grant execute on function public.mes_dispos_fermees() to authenticated, service_role;

create function public.disponibilites_verifier_ouvertes()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_star uuid := coalesce(new.star_id, old.star_id);
begin
  -- Suppression en cascade (compte supprimé) : jamais bloquée.
  if pg_trigger_depth() > 1 then
    return coalesce(new, old);
  end if;
  -- Seul le star lui-même est concerné.
  if auth.uid() is null or auth.uid() <> v_star then
    return coalesce(new, old);
  end if;
  if public.dispos_fermees_pour(v_star) then
    raise exception 'Les disponibilites sont fermees par le responsable.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $function$;

revoke all on function public.disponibilites_verifier_ouvertes() from public, anon, authenticated;
grant execute on function public.disponibilites_verifier_ouvertes() to service_role;

create trigger trg_disponibilites_verifier_ouvertes
before insert or update or delete on public.disponibilites
for each row execute function public.disponibilites_verifier_ouvertes();
