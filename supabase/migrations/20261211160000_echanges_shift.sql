-- V6 : un star donne son shift à un autre star par une invitation (lien partagé par WhatsApp, SMS…).
--
-- Décisions de l'ingénieur principal (2026-12-11) :
-- - lien ouvert : la première personne valide qui accepte prend le shift ;
-- - le preneur doit être un star validé de la section du poste et DISPONIBLE ce jour-là (filtrage
--   strict R2, aucune exception) ;
-- - refus si le preneur a déjà un shift ce jour-là ;
-- - règle des 4 dimanches : pas de contrôle pour le preneur ;
-- - pas d'approbation du responsable : il est seulement notifié (type `echange_shift`, espace
--   Responsable), le donneur aussi (type `shift_donne`, espace Star) ;
-- - le lien expire à la veille du shift (acceptation possible jusqu'au jour précédent inclus) ou dès
--   la première acceptation ; le donneur peut l'annuler tant que personne ne l'a accepté.
--
-- Tout passe par des fonctions SECURITY DEFINER : le preneur ne peut pas écrire dans `plannings`, et
-- l'invitation ne livre que le strict nécessaire (date, poste, section, prénom et nom du donneur).
-- L'identifiant aléatoire de l'invitation sert de jeton dans le lien.

create table public.echanges_shift (
  id uuid primary key default gen_random_uuid(),
  planning_id uuid not null references public.plannings (id) on delete cascade,
  donneur_id uuid not null references public.utilisateurs (id) on delete cascade,
  preneur_id uuid references public.utilisateurs (id) on delete set null,
  statut text not null default 'en_attente'
    constraint echanges_shift_statut_check check (statut in ('en_attente', 'accepte', 'annule')),
  date_creation timestamptz not null default now(),
  date_reponse timestamptz
);

-- Une seule invitation en attente par shift.
create unique index echanges_shift_un_en_attente
  on public.echanges_shift (planning_id) where statut = 'en_attente';
create index echanges_shift_donneur_id_idx on public.echanges_shift (donneur_id);
create index echanges_shift_preneur_id_idx on public.echanges_shift (preneur_id);

alter table public.echanges_shift enable row level security;

-- Lecture seule pour les comptes connectés (filtrée par la RLS) ; aucune écriture directe.
revoke all on public.echanges_shift from anon, authenticated;
grant select on public.echanges_shift to authenticated;
grant all on public.echanges_shift to service_role;

-- Le donneur voit ses invitations (pour afficher « invitation en attente » et l'annuler).
-- Aucune écriture directe : tout passe par les fonctions ci-dessous.
create policy "donneur lit ses echanges" on public.echanges_shift
  for select to authenticated using (donneur_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Créer (ou retrouver) l'invitation pour un de ses shifts à venir.
-- ---------------------------------------------------------------------------
create function public.creer_echange_shift(p_planning uuid)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_moi uuid := auth.uid();
  v_date date;
  v_id uuid;
begin
  if v_moi is null then
    raise exception 'Non connecte.' using errcode = '42501';
  end if;

  select p.date into v_date
  from public.plannings p
  where p.id = p_planning and p.star_id = v_moi;
  if v_date is null then
    raise exception 'Shift introuvable.' using errcode = 'P0002';
  end if;
  if v_date <= (now() at time zone 'America/Toronto')::date then
    raise exception 'Shift trop proche.' using errcode = '22023';
  end if;

  select e.id into v_id
  from public.echanges_shift e
  where e.planning_id = p_planning and e.statut = 'en_attente';
  if v_id is not null then
    return v_id;
  end if;

  insert into public.echanges_shift (planning_id, donneur_id)
  values (p_planning, v_moi)
  returning id into v_id;
  return v_id;
end $function$;

-- ---------------------------------------------------------------------------
-- Annuler son invitation en attente.
-- ---------------------------------------------------------------------------
create function public.annuler_echange_shift(p_echange uuid)
returns boolean
language sql
security definer
set search_path to ''
as $function$
  with maj as (
    update public.echanges_shift
    set statut = 'annule', date_reponse = now()
    where id = p_echange and donneur_id = auth.uid() and statut = 'en_attente'
    returning 1
  )
  select exists (select 1 from maj);
$function$;

-- ---------------------------------------------------------------------------
-- Ce que voit la personne qui ouvre le lien (connectée).
-- etat : 'en_attente' | 'accepte' | 'annule' | 'expire' | 'invalide' (shift retiré ou réattribué).
-- ---------------------------------------------------------------------------
create function public.voir_echange_shift(p_echange uuid)
returns table (
  etat text,
  date date,
  heure_debut time,
  heure_fin time,
  poste_nom text,
  section_nom text,
  departement_nom text,
  donneur_nom text,
  est_donneur boolean,
  est_preneur boolean
)
language sql
stable
security definer
set search_path to ''
as $function$
  select
    case
      when e.statut <> 'en_attente' then e.statut
      when p.id is null or p.star_id is distinct from e.donneur_id then 'invalide'
      when p.date <= (now() at time zone 'America/Toronto')::date then 'expire'
      else 'en_attente'
    end,
    p.date,
    p.heure_debut,
    p.heure_fin,
    po.nom,
    s.nom,
    d.nom,
    trim(u.prenom || ' ' || u.nom),
    e.donneur_id = auth.uid(),
    e.preneur_id is not distinct from auth.uid()
  from public.echanges_shift e
  join public.utilisateurs u on u.id = e.donneur_id
  left join public.plannings p on p.id = e.planning_id
  left join public.postes po on po.id = p.poste_id
  left join public.sections s on s.id = po.section_id
  left join public.departements d on d.id = s.departement_id
  where e.id = p_echange and auth.uid() is not null;
$function$;

-- ---------------------------------------------------------------------------
-- Accepter : vérifie tout, transfère le shift, notifie le responsable et le donneur.
-- Renvoie { resultat, notifications? } ; resultat = 'ok' ou la raison du refus :
--   introuvable | deja_pris | annule | expire | invalide | soi_meme | pas_star | pas_section
--   | pas_disponible | deja_planifie
-- ---------------------------------------------------------------------------
create function public.accepter_echange_shift(p_echange uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_moi uuid := auth.uid();
  e public.echanges_shift%rowtype;
  p public.plannings%rowtype;
  v_poste text;
  v_section uuid;
  v_responsable uuid;
  v_donneur text;
  v_preneur text;
  v_jour text;
  v_mois text;
  v_notifs jsonb;
begin
  if v_moi is null then
    return jsonb_build_object('resultat', 'introuvable');
  end if;

  -- Verrou : deux acceptations simultanées ne peuvent pas réussir toutes les deux.
  select * into e from public.echanges_shift where id = p_echange for update;
  if not found then
    return jsonb_build_object('resultat', 'introuvable');
  end if;
  if e.statut = 'accepte' then
    return jsonb_build_object('resultat', 'deja_pris');
  end if;
  if e.statut = 'annule' then
    return jsonb_build_object('resultat', 'annule');
  end if;

  select * into p from public.plannings where id = e.planning_id for update;
  if not found or p.star_id is distinct from e.donneur_id then
    return jsonb_build_object('resultat', 'invalide');
  end if;
  if p.date <= (now() at time zone 'America/Toronto')::date then
    return jsonb_build_object('resultat', 'expire');
  end if;
  if v_moi = e.donneur_id then
    return jsonb_build_object('resultat', 'soi_meme');
  end if;

  if not exists (
    select 1 from public.roles_utilisateurs ru
    where ru.utilisateur_id = v_moi and ru.role = 'star' and ru.statut = 'valide'
  ) then
    return jsonb_build_object('resultat', 'pas_star');
  end if;

  select po.nom, po.section_id, d.responsable_id
  into v_poste, v_section, v_responsable
  from public.postes po
  join public.sections s on s.id = po.section_id
  join public.departements d on d.id = s.departement_id
  where po.id = p.poste_id;

  if not exists (
    select 1 from public.star_sections ss
    where ss.star_id = v_moi and ss.section_id = v_section
  ) then
    return jsonb_build_object('resultat', 'pas_section');
  end if;

  if not exists (
    select 1 from public.disponibilites di
    where di.star_id = v_moi and di.date = p.date and di.statut = 'disponible'
  ) then
    return jsonb_build_object('resultat', 'pas_disponible');
  end if;

  if exists (
    select 1 from public.plannings autre
    where autre.star_id = v_moi and autre.date = p.date
  ) then
    return jsonb_build_object('resultat', 'deja_planifie');
  end if;

  -- Transfert (le déclencheur R2 revérifie section, validation et disponibilité).
  update public.plannings set star_id = v_moi where id = p.id;

  update public.echanges_shift
  set statut = 'accepte', preneur_id = v_moi, date_reponse = now()
  where id = e.id;

  select trim(u.prenom || ' ' || u.nom) into v_donneur from public.utilisateurs u where u.id = e.donneur_id;
  select trim(u.prenom || ' ' || u.nom) into v_preneur from public.utilisateurs u where u.id = v_moi;
  v_jour := to_char(p.date, 'DD/MM');
  v_mois := to_char(p.date, 'YYYY-MM');

  with ins as (
    insert into public.notifications (utilisateur_id, type, contenu, lien) values
    (
      v_responsable,
      'echange_shift',
      format('Échange de shift le %s au poste %s : %s a donné son shift à %s.', v_jour, v_poste, v_donneur, v_preneur),
      '/responsable/planning?mois=' || v_mois
    ),
    (
      e.donneur_id,
      'shift_donne',
      format('%s a pris votre shift du %s au poste %s.', v_preneur, v_jour, v_poste),
      '/star/calendrier?mois=' || v_mois
    )
    returning utilisateur_id, type, contenu, lien
  )
  select jsonb_agg(to_jsonb(ins)) into v_notifs from ins;

  -- Les notifications créées sont renvoyées pour l'envoi des push (côté serveur, avec la clé admin).
  return jsonb_build_object('resultat', 'ok', 'notifications', v_notifs);
end $function$;

revoke all on function public.creer_echange_shift(uuid) from public, anon;
revoke all on function public.annuler_echange_shift(uuid) from public, anon;
revoke all on function public.voir_echange_shift(uuid) from public, anon;
revoke all on function public.accepter_echange_shift(uuid) from public, anon;
grant execute on function public.creer_echange_shift(uuid) to authenticated, service_role;
grant execute on function public.annuler_echange_shift(uuid) to authenticated, service_role;
grant execute on function public.voir_echange_shift(uuid) to authenticated, service_role;
grant execute on function public.accepter_echange_shift(uuid) to authenticated, service_role;
