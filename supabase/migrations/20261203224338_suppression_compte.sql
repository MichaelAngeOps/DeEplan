-- M3 : suppression de son propre compte (Loi 25, exigence des stores).
--
-- Star : shifts passés conservés sans lien vers la personne (star_id vide), shifts à venir
-- supprimés, et chaque responsable concerné prévenu (dates et postes, sans le nom). Tout le reste
-- part en cascade depuis auth.users : profil, disponibilités, sections, demandes, notifications,
-- abonnements push, réponses aux formulaires.
-- Responsable qui possède un département : refusé, pour ne pas effacer le département de tous
-- ses stars en cascade.
--
-- La clé étrangère plannings.star_id reste en cascade : une suppression faite par
-- l'administrateur efface tout, comme avant. Seule la fonction anonymise.

alter table public.plannings alter column star_id drop not null;

-- Filtrage strict (R2) : un shift sans star n'est admis que pour un shift passé qui en avait un
-- (anonymisation). Une nouvelle attribution exige toujours un star de la section, validé et
-- disponible.
create or replace function public.plannings_verifier_candidat()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if tg_op = 'UPDATE'
     and new.star_id is not distinct from old.star_id
     and new.poste_id = old.poste_id
     and new.date = old.date then
    return null;
  end if;

  if new.star_id is null then
    if tg_op = 'UPDATE'
       and old.star_id is not null
       and new.poste_id = old.poste_id
       and new.date = old.date
       and new.date < (now() at time zone 'America/Toronto')::date then
      return null;
    end if;
    raise exception 'Un shift doit etre attribue a un star.' using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.postes p
    join public.star_sections ss on ss.section_id = p.section_id
    where p.id = new.poste_id and ss.star_id = new.star_id
  ) then
    raise exception 'Ce star n''appartient pas a la section de ce poste.' using errcode = '23514';
  end if;

  if not exists (
    select 1 from public.roles_utilisateurs ru
    where ru.utilisateur_id = new.star_id and ru.role = 'star' and ru.statut = 'valide'
  ) then
    raise exception 'Ce star n''est pas valide.' using errcode = '23514';
  end if;

  if not exists (
    select 1 from public.disponibilites d
    where d.star_id = new.star_id and d.date = new.date and d.statut = 'disponible'
  ) then
    raise exception 'Ce star n''est pas disponible a cette date.' using errcode = '23514';
  end if;

  return null;
end $function$;

create function public.supprimer_mon_compte()
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  moi uuid := auth.uid();
  aujourdhui date := (now() at time zone 'America/Toronto')::date;
  departement text;
begin
  if moi is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;

  select d.nom into departement
  from public.departements d
  where d.responsable_id = moi
  order by d.nom
  limit 1;
  if departement is not null then
    raise exception 'Ce compte gere le departement %.', departement
      using errcode = 'P0001', hint = 'compte_responsable';
  end if;

  -- Une notification par responsable : shifts à venir à réattribuer, sans le nom de la personne.
  insert into public.notifications (utilisateur_id, type, contenu, lien)
  select
    d.responsable_id,
    'compte_supprime',
    'Un star a supprimé son compte. Shifts à réattribuer : '
      || string_agg(format('%s (%s)', to_char(p.date, 'DD/MM'), po.nom), ', ' order by p.date, po.nom)
      || '.',
    '/responsable/planning?mois=' || to_char(min(p.date), 'YYYY-MM')
  from public.plannings p
  join public.postes po on po.id = p.poste_id
  join public.sections s on s.id = po.section_id
  join public.departements d on d.id = s.departement_id
  where p.star_id = moi and p.date >= aujourdhui
  group by d.responsable_id;

  update public.plannings set star_id = null
  where star_id = moi and date < aujourdhui;

  -- Cascade : profil, rôles, disponibilités, sections, demandes, notifications, push,
  -- réponses aux formulaires, et les shifts restants (à venir).
  delete from auth.users where id = moi;
end $function$;

revoke all on function public.supprimer_mon_compte() from public, anon;
grant execute on function public.supprimer_mon_compte() to authenticated;
