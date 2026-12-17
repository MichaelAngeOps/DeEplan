-- Le tableau de bord du responsable n'affiche plus les alertes (2026-12-17) : une notification de
-- conflit de disponibilité ouvre le planning du mois concerné. Seul le lien change.

create or replace function public.disponibilites_notifier_conflit()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.statut <> 'indisponible' then
    return null;
  end if;
  if tg_op = 'UPDATE' and old.statut = 'indisponible' then
    return null;
  end if;

  insert into public.notifications (utilisateur_id, type, contenu, lien)
  select
    d.responsable_id,
    'conflit_dispo',
    format(
      'Conflit le %s au poste %s : %s %s n''est plus disponible.',
      to_char(p.date, 'DD/MM'), po.nom, u.prenom, u.nom
    ),
    '/responsable/planning?mois=' || to_char(p.date, 'YYYY-MM')
  from public.plannings p
  join public.postes po on po.id = p.poste_id
  join public.sections s on s.id = po.section_id
  join public.departements d on d.id = s.departement_id
  join public.utilisateurs u on u.id = p.star_id
  where p.star_id = new.star_id
    and p.date = new.date
    and p.date >= (now() at time zone 'America/Toronto')::date;

  return null;
end $function$;
