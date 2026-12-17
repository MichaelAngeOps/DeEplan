# Migrations Supabase

Le **schéma initial** (`20260827221806_initial_schema`) a été appliqué **hors de
ce dépôt** et n'est pas reproduit ici.

Ce dossier ne suit que les migrations **postérieures**, appliquées sur le projet
`deeplan-prod`. Elles sont posées via l'outil MCP Supabase (`apply_migration`) et
le fichier `.sql` est déposé ici pour l'historique et le rollback.

## Recréer la base

Ces migrations seules ne suffisent pas. Sur un projet Supabase **neuf** :

1. Appliquer `supabase/schema/schema-complet.sql`, qui inclut tout jusqu'à `20261106064650`.
2. Appliquer ensuite, dans l'ordre, les migrations dont la version est postérieure à `20261106064650`.

Ne jamais appliquer `schema-complet.sql` sur une base existante.

## Historique

| Version | Nom | Objet |
|---|---|---|
| 20260827221806 | initial_schema | (hors dépôt) 10 tables + RLS |
| 20260828013214 | durcir_rls_roles_et_search_path | ferme l'auto-validation de compte + `search_path` des fonctions RLS (voir `docs/SCHEMA.md`) |
| 20260828052524 | plannings_horaires_nullable_et_unicite_poste_date | `plannings.heure_debut`/`heure_fin` → nullable ; index unique `(poste_id, date)` (Lot 4b) |
| 20260828063732 | notifications_insert_par_responsable | policy INSERT sur `notifications` : un responsable notifie les stars de son département (Lot 5d) |
| 20260828072237 | revoke_execute_fonctions_rls | ⚠️ **annulée** — tentative de fermer l'advisor 0028/0029, cassait les policies SELECT (PG 17 exige EXECUTE pour l'évaluation des policies) |
| 20260828072334 | regrant_execute_fonctions_rls | rétablit EXECUTE ; advisor 0028/0029 **accepté** (voir `docs/SCHEMA.md` #7) |
| 20260828201350 | star_choisit_departement_a_inscription | `roles_utilisateurs.departement_id` (Lot A2, **mono-département**) — remplacé par A2-bis |
| 20260828204806 | star_multi_departements_demandes | **A2-bis** — table `demandes_departement` (multi-département), trigger de sync du statut du rôle star, RLS scopées, `roles_utilisateurs.departement_id` supprimé |
| 20260828205006 | fn_star_planifie_ce_jour | fonction (mono) — remplacée par la version batch |
| 20260828205352 | fn_stars_planifies_le_batch | `stars_planifies_le(stars[], date, exclure_poste)` — avertissement inter-départements à l'assignation |
| 20260829233412 | push_subscriptions_et_realtime_notifications | table `push_subscriptions` (type web/fcm/apns) + RPC de lecture (SECURITY DEFINER) + `notifications` ajoutée à la publication Realtime (Lot A7d) |
| 20261106041019 | formulaires_et_lien_notifications | **A9a** — tables `formulaires`, `formulaire_questions`, `formulaire_reponses`, triggers de garde et de validation, RLS, colonne `notifications.lien` |
| 20261106064650 | formulaires_suppression_si_ferme | **A10** — suppression d'un formulaire brouillon ou fermé (réponses en cascade), trigger retirant les notifications liées |
| 20261107051150 | plannings_filtrage_strict | **R2** — déclencheur : un shift n'est attribué qu'à un star de la section, validé et disponible ce jour-là |
| 20261107052231 | shifts_a_confirmer_automatique | **R3** — fonction `shifts_marquer_a_confirmer`, tâche `pg_cron` horaire `deeplan-shifts-a-confirmer` |
| 20261107054045 | notifier_responsable_conflit_dispo | **R4** — déclencheur : notifie le responsable quand un star devient indisponible un jour où il a un shift à venir |
| 20261107212557 | index_cles_etrangeres | **C3** — 5 index de clés étrangères (`star_sections.section_id`, `demandes_departement.departement_id`, `departements.responsable_id`, `plannings.cree_par`, `annonces.responsable_id`) ; retrait de 2 doublons d'index uniques |
| 20261203224338 | suppression_compte | **M3** — `plannings.star_id` nullable (shift passé anonymisé), filtrage R2 adapté, fonction `supprimer_mon_compte()` |
| 20261211150000 | dispos_ouvertes_par_departement | **V5** — `departements.dispos_ouvertes` (interrupteur du responsable, tous les mois) ; déclencheur qui bloque les écritures du star quand l'un de ses départements est fermé ; RPC `mes_dispos_fermees()` |
| 20261211160000 | echanges_shift | **V6** — table `echanges_shift` (invitation « donner mon shift ») ; RPC `creer_`, `annuler_`, `voir_`, `accepter_echange_shift` (contrôles : star validé, même section, disponible, pas déjà planifié, avant la veille) ; notifications `echange_shift` (responsable) et `shift_donne` (donneur) |
| 20261211170000 | dispos_periode_automatique | **V5 révisée** — retire l'interrupteur par département (20261211150000) ; période de saisie automatique, la même pour tous (24 du mois précédent → 5 du mois), déclencheur de blocage ; `rappels_disponibilites()` et tâche `pg_cron` quotidienne `deeplan-rappels-disponibilites` |
| 20261217120000 | lien_conflit_vers_planning | La notification de conflit ouvre le planning du mois (le tableau de bord n'a plus d'alertes) |

Régénérer les types après toute migration :
`npx supabase gen types typescript --project-id wjsvygzatbguwzzzvopv > src/types/supabase.ts`
