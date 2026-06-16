# Station Maroc — React Native App

## Project Context
Mobile app for managing gas stations (gestion de stations-service). Laravel backend at `/home/achraf/stationmaroc.com`. 
API: `https://stationsmaroc.com/api/v2`. Admin Blade templates at `resources/views/admin/`.

## Goal
Adapter les formulaires React Native pour correspondre aux formulaires Laravel admin.

## Key Conventions
- `hasPermission('all')` = super admin (sysadmin/superadmin roles)
- Toujours `roles` (pluriel) dans les payloads API users, jamais `role`
- TVA: 0% (Exonéré), 10% (Taux réduit), 20% (Taux normal) — dropdown radio
- `partner_id` visible uniquement si `hasPermission('all')`
- Switch pour toggles (is_credit, active), radio buttons pour sélecteurs
- Interface en français

## Files Modified

### CategoryFormScreen.jsx
- Ajout `partner_id` (super admin only, dropdown radio)
- Ajout partenaire dans label des catégories (super admin)

### CategoryScreen.jsx
- Correction import `MaterialCommunityIcons` (manquait dans l'import)

### SubCategoryFormScreen.jsx
- Ajout `partner_id` (super admin only, dropdown radio)
- Filtrage des catégories par partenaire sélectionné
- Partenaire affiché dans les chips de catégorie (super admin)

### ProductFormScreen.jsx
- Ajout `partner_id` (super admin only, dropdown radio)
- Filtrage des sous-catégories et bornes par partenaire
- Partenaire affiché dans les options des dropdowns (super admin)

### SupplierFormScreen.jsx
- Ajout `partner_id` (super admin only, dropdown radio)
- Ajout champ `rc` (Registre de Commerce)

### UserFormScreen.jsx
- Ajout `partner_id` (super admin only, dropdown radio)
- Ajout champ `téléphone` (phone)
- Rôles groupés par partenaire pour super admin (globaux puis par partenaire)
- Payload envoie `roles` (pluriel) + `partner_id` + `phone`

### PurchaseFormScreen.jsx
- TVA dropdown radio (0/10/20) avec descriptions
- `is_credit` toggle
- `total_price` readonly (calculé automatiquement)
- Partenaire affiché si `hasPermission('all')`
- Section Paiement visible uniquement en création
- Boutons radio pour fournisseurs avec partenaire en sous-titre

### PaymentFormScreen.jsx
- Déjà aligné avec le formulaire admin `purchase-payments/form.blade.php`

### RoleFormScreen.jsx
- Ajout `partner_id` (super admin only, dropdown radio)
- Boutons "Tout sélectionner" / "Tout désélectionner"
- Permission counter dynamique
- Liste des permissions groupées par préfixe avec badge + ligne horizontale (comme admin)
- Checkbox par permission avec nom + description
- Bouton "Tout" / "Tout retirer" par groupe
- Champ de recherche/filtre des permissions

### userService.js
- Messages d'erreur création/mise à jour corrigés

### transferService.js
- `createTransfer` : vérifie `response.data.success` pour les erreurs métier (ex: solde insuffisant retourné en HTTP 200 avec `success: false`)
- `updateTransfer` : retiré `_method=PUT` (route ne supporte pas PUT); utilise POST direct

### TransferFormScreen.jsx
- `BASE_URL` préfixé au chemin `piece_jointe` pour afficher les photos existantes

## API Alignment
- Tous les services envoient les champs attendus par le backend Laravel
- `users` → envoie `roles` (tableau), `partner_id`, `phone`
- `products` → FormData avec `partner_id`
- `suppliers` → JSON avec `partner_id`, `rc`
- `purchases` → JSON avec `is_credit`, `total_price`
- `subcategories` → FormData avec `partner_id`
- `roles` → JSON avec `partner_id`, `permissions` (tableau d'IDs)

## Remaining
- Vérifier les écrans index (listes) pour afficher le partenaire
- Vérifier le formulaire stock/inventory
