# Activer la sécurité de l'inscription (S1)

Le code de S1 fonctionne **avec ou sans** confirmation de l'e-mail. Ces réglages se
font dans le tableau de bord Supabase (projet `deeplan-prod`) : ce sont des
**ÉTAPES_INGÉNIEUR_PRINCIPAL**. Faire les étapes dans l'ordre.

## 1. Mot de passe minimum côté Supabase (à faire tout de suite)

Sans ce réglage, quelqu'un qui contourne l'app peut encore créer un compte avec
« abc123 » (vérifié le 2026-12-04).

Authentication → Sign In / Providers → Email :
- **Minimum password length** : `10`
- **Password requirements** : *Letters and digits*

L'app applique en plus le refus des mots de passe courants et des données
personnelles (`src/lib/mot-de-passe.ts`).

## 2. Service d'envoi d'e-mails (avant d'activer la confirmation)

L'envoi intégré à Supabase est limité à quelques e-mails par heure : il ne convient
pas à de vraies inscriptions.

1. Le nom de domaine **`deeplan.ca`** (choisi le 2026-12-04, à acheter s'il ne l'est pas encore).
2. Un compte chez un fournisseur d'envoi (Resend ou Brevo, offre gratuite suffisante).
3. Chez le fournisseur du domaine : ajouter les enregistrements DNS demandés (SPF, DKIM).
4. Authentication → Emails → SMTP Settings : activer *Custom SMTP* et saisir l'hôte,
   le port, l'identifiant et le mot de passe fournis. Expéditeur :
   `DeEplan <no-reply@deeplan.ca>`. **Ces identifiants ne vont jamais dans le dépôt.**

## 3. Modèles d'e-mail en français

Authentication → Emails → Templates. Les liens passent par `/auth/confirm`, qui
fonctionne même si le lien est ouvert sur un autre appareil que celui de l'inscription.

**Confirm signup** — sujet : `Confirmez votre adresse e-mail — DeEplan`

```html
<h2>Bienvenue sur DeEplan</h2>
<p>Pour activer votre compte, confirmez votre adresse e-mail :</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirmer mon adresse</a></p>
<p>Si vous n'avez pas créé de compte, ignorez ce message.</p>
```

**Reset password** — sujet : `Réinitialisation de votre mot de passe — DeEplan`

```html
<h2>Mot de passe oublié</h2>
<p>Pour choisir un nouveau mot de passe :</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Choisir un nouveau mot de passe</a></p>
<p>Si vous n'avez rien demandé, ignorez ce message : votre mot de passe ne change pas.</p>
```

Vérifier : Authentication → URL Configuration → **Site URL** = `https://deeplan.ca`
(domaine définitif depuis le 2026-12-30).

## 4. Activer la confirmation

Authentication → Sign In / Providers → Email → **Confirm email** : activé.

Les comptes existants sont déjà confirmés (10 sur 10 au 2026-12-04) : personne n'est bloqué.

## 5. Essai réel (avec une vraie adresse)

1. S'inscrire avec une adresse personnelle → écran « Vérifiez votre boîte de réception ».
2. Se connecter avant de cliquer → même écran, avec « Renvoyer le lien ».
3. Cliquer sur le lien (idéalement depuis le téléphone) → compte actif, profil créé,
   arrivée sur « Choisir un département » (star) ou « Bienvenue » (responsable).
4. « Mot de passe oublié » → e-mail en français → nouveau mot de passe.
