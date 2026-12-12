-- V5 (révisée le 2026-12-11) : période de saisie automatique des disponibilités, la même pour tous.
--
-- Remplace l'interrupteur par département (20261211150000) : les disponibilités d'un star sont
-- communes à tous ses départements, un responsable qui fermait bloquait donc aussi les autres.
--
-- Décisions de l'ingénieur principal :
-- - les disponibilités du mois M se saisissent du 24 du mois précédent au 5 du mois M inclus
--   (ex. février : du 24 janvier au 5 février), mêmes dates pour tous les départements ;
-- - hors de cette période, le star ne peut plus ajouter, modifier ni effacer ses disponibilités de ce
--   mois ; pour un changement, il s'adresse à son responsable ;
-- - rappels dans l'app : à l'ouverture (tous les stars validés), puis tous les 5 jours et la veille de
--   la fermeture (seulement ceux qui n'ont rien rempli pour ce mois) ;
-- - un star sans disponibilités n'a pas de shift (filtrage strict R2, inchangé).

-- 1. Retrait de l'interrupteur par département.
drop trigger trg_disponibilites_verifier_ouvertes on public.disponibilites;
drop function public.disponibilites_verifier_ouvertes();
drop function public.mes_dispos_fermees();
drop function public.dispos_fermees_pour(uuid);
alter table public.departements drop column dispos_ouvertes;

-- 2. Période de saisie.
-- Vrai si les disponibilités du mois de `p_date` sont ouvertes le jour `p_aujourdhui`.
create function public.dispos_periode_ouverte(
  p_date date,
  p_aujourdhui date default (now() at time zone 'America/Toronto')::date
)
returns boolean
language sql
immutable
set search_path to ''
as $function$
  select p_aujourdhui between
    (date_trunc('month', p_date) - interval '1 month')::date + 23  -- le 24 du mois précédent
    and date_trunc('month', p_date)::date + 4;                      -- le 5 du mois
$function$;

grant execute on function public.dispos_periode_ouverte(date, date) to authenticated, service_role;

create function public.disponibilites_verifier_periode()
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
  -- Seules les écritures du star lui-même sont concernées.
  if auth.uid() is null or auth.uid() <> v_star then
    return coalesce(new, old);
  end if;
  if (tg_op <> 'INSERT' and not public.dispos_periode_ouverte(old.date))
     or (tg_op <> 'DELETE' and not public.dispos_periode_ouverte(new.date)) then
    raise exception 'La periode de saisie de ce mois est fermee.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $function$;

revoke all on function public.disponibilites_verifier_periode() from public, anon, authenticated;
grant execute on function public.disponibilites_verifier_periode() to service_role;

create trigger trg_disponibilites_verifier_periode
before insert or update or delete on public.disponibilites
for each row execute function public.disponibilites_verifier_periode();

-- 3. Rappels quotidiens (notifications dans l'app ; les push viendront avec la clé service_role).
-- Renvoie le nombre de notifications créées. Relancée dans les 20 heures, elle n'envoie rien de plus.
create function public.rappels_disponibilites(
  p_aujourdhui date default (now() at time zone 'America/Toronto')::date
)
returns integer
language plpgsql
set search_path to ''
as $function$
declare
  v_mois date;
  v_ouverture date;
  v_fermeture date;
  v_nom text;
  v_texte text;
  v_tous boolean := false;
  nb integer;
begin
  if extract(day from p_aujourdhui) >= 24 then
    v_mois := (date_trunc('month', p_aujourdhui) + interval '1 month')::date;
  elsif extract(day from p_aujourdhui) <= 5 then
    v_mois := date_trunc('month', p_aujourdhui)::date;
  else
    return 0;
  end if;
  v_ouverture := (v_mois - interval '1 month')::date + 23;
  v_fermeture := v_mois + 4;
  v_nom := (array['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
                  'septembre', 'octobre', 'novembre', 'décembre'])[extract(month from v_mois)::int];

  if p_aujourdhui = v_ouverture then
    v_tous := true;
    v_texte := format(
      'Les disponibilités de %s sont ouvertes jusqu''au 5 %s. Remplissez-les dans « Mes disponibilités ».',
      v_nom, v_nom);
  elsif p_aujourdhui = v_fermeture - 1 then
    v_texte := format(
      'Dernier rappel : la saisie des disponibilités de %s se termine demain (5 %s). Sans disponibilités, aucun shift ne pourra vous être attribué.',
      v_nom, v_nom);
  elsif (p_aujourdhui - v_ouverture) % 5 = 0 then
    v_texte := format(
      'Rappel : vous n''avez pas encore rempli vos disponibilités de %s. La saisie est ouverte jusqu''au 5 %s.',
      v_nom, v_nom);
  else
    return 0;
  end if;

  insert into public.notifications (utilisateur_id, type, contenu, lien)
  select ru.utilisateur_id, 'rappel_dispos', v_texte, '/star/disponibilites'
  from public.roles_utilisateurs ru
  where ru.role = 'star' and ru.statut = 'valide'
    and (v_tous or not exists (
      select 1 from public.disponibilites d
      where d.star_id = ru.utilisateur_id
        and d.date >= v_mois and d.date < (v_mois + interval '1 month')::date
    ))
    and not exists (
      select 1 from public.notifications n
      where n.utilisateur_id = ru.utilisateur_id and n.type = 'rappel_dispos'
        and n.date_creation > now() - interval '20 hours'
    );
  get diagnostics nb = row_count;
  return nb;
end $function$;

revoke all on function public.rappels_disponibilites(date) from public, anon, authenticated;
grant execute on function public.rappels_disponibilites(date) to service_role;

-- Tous les jours vers 9 h (10 h en hiver) à Ottawa-Gatineau. pg_cron existe sur Supabase, pas dans
-- le Postgres temporaire des tests.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    perform cron.schedule(
      'deeplan-rappels-disponibilites',
      '0 14 * * *',
      'select public.rappels_disponibilites()'
    );
  end if;
end $$;
