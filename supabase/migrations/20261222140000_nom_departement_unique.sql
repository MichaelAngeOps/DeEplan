-- Lot U2 (2026-12-22) : deux départements ne peuvent pas porter le même nom.
-- « COM », « com », « Com  » et « Côm » sont considérés comme le même nom : un star membre de deux
-- départements ne doit pas pouvoir les confondre.

-- Nom ramené à une forme comparable : sans accents, en minuscules, espaces simples.
create or replace function public.nom_normalise(t text)
  returns text
  language sql immutable parallel safe
  set search_path to ''
as $$
  select regexp_replace(
    lower(translate(btrim(t),
      'ÀÁÂÃÄÅàáâãäåÇçÈÉÊËèéêëÌÍÎÏìíîïÑñÒÓÔÕÖòóôõöÙÚÛÜùúûüÝŸýÿŒœÆæ',
      'AAAAAAaaaaaaCcEEEEeeeeIIIIiiiiNnOOOOOoooooUUUUuuuuYYyyOoAa')),
    '\s+', ' ', 'g');
$$;

create unique index departements_nom_unique on public.departements (public.nom_normalise(nom));

-- Avant l'inscription d'un responsable : le nom choisi est-il déjà pris ? Ne renvoie que vrai ou
-- faux (les noms des départements sont déjà visibles des stars qui cherchent à en rejoindre un).
create or replace function public.nom_departement_pris(p_nom text)
  returns boolean
  language sql stable security definer
  set search_path to ''
as $$
  select exists (
    select 1 from public.departements d
    where public.nom_normalise(d.nom) = public.nom_normalise(p_nom)
  );
$$;
revoke execute on function public.nom_departement_pris(text) from public;
grant execute on function public.nom_departement_pris(text) to anon, authenticated;
