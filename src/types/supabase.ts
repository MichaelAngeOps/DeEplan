/**
 * Types générés depuis le schéma Supabase (projet deeplan-prod).
 * Régénérer après toute évolution du schéma :
 *   npx supabase gen types typescript --project-id wjsvygzatbguwzzzvopv > src/types/supabase.ts
 * (ou via l'outil MCP Supabase `generate_typescript_types`).
 *
 * NE PAS éditer à la main.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.17";
  };
  public: {
    Tables: {
      annonces: {
        Row: {
          contenu: string;
          date_publication: string;
          departement_id: string;
          id: string;
          responsable_id: string;
          titre: string;
        };
        Insert: {
          contenu: string;
          date_publication?: string;
          departement_id: string;
          id?: string;
          responsable_id: string;
          titre: string;
        };
        Update: {
          contenu?: string;
          date_publication?: string;
          departement_id?: string;
          id?: string;
          responsable_id?: string;
          titre?: string;
        };
        Relationships: [
          {
            foreignKeyName: "annonces_departement_id_fkey";
            columns: ["departement_id"];
            isOneToOne: false;
            referencedRelation: "departements";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "annonces_responsable_id_fkey";
            columns: ["responsable_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      departements: {
        Row: {
          description: string | null;
          id: string;
          nom: string;
          responsable_id: string;
        };
        Insert: {
          description?: string | null;
          id?: string;
          nom: string;
          responsable_id: string;
        };
        Update: {
          description?: string | null;
          id?: string;
          nom?: string;
          responsable_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "departements_responsable_id_fkey";
            columns: ["responsable_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      disponibilites: {
        Row: { date: string; id: string; star_id: string; statut: string };
        Insert: { date: string; id?: string; star_id: string; statut: string };
        Update: { date?: string; id?: string; star_id?: string; statut?: string };
        Relationships: [
          {
            foreignKeyName: "disponibilites_star_id_fkey";
            columns: ["star_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      echanges_shift: {
        Row: {
          date_creation: string;
          date_reponse: string | null;
          donneur_id: string;
          id: string;
          planning_id: string;
          preneur_id: string | null;
          statut: string;
        };
        Insert: {
          date_creation?: string;
          date_reponse?: string | null;
          donneur_id: string;
          id?: string;
          planning_id: string;
          preneur_id?: string | null;
          statut?: string;
        };
        Update: {
          date_creation?: string;
          date_reponse?: string | null;
          donneur_id?: string;
          id?: string;
          planning_id?: string;
          preneur_id?: string | null;
          statut?: string;
        };
        Relationships: [
          {
            foreignKeyName: "echanges_shift_planning_id_fkey";
            columns: ["planning_id"];
            isOneToOne: false;
            referencedRelation: "plannings";
            referencedColumns: ["id"];
          },
        ];
      };
      formulaire_questions: {
        Row: {
          formulaire_id: string;
          id: string;
          libelle: string;
          obligatoire: boolean;
          options: Json | null;
          ordre: number;
          type: string;
        };
        Insert: {
          formulaire_id: string;
          id?: string;
          libelle: string;
          obligatoire?: boolean;
          options?: Json | null;
          ordre: number;
          type: string;
        };
        Update: {
          formulaire_id?: string;
          id?: string;
          libelle?: string;
          obligatoire?: boolean;
          options?: Json | null;
          ordre?: number;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "formulaire_questions_formulaire_id_fkey";
            columns: ["formulaire_id"];
            isOneToOne: false;
            referencedRelation: "formulaires";
            referencedColumns: ["id"];
          },
        ];
      };
      formulaire_reponses: {
        Row: {
          date_modification: string;
          date_soumission: string;
          formulaire_id: string;
          id: string;
          reponses: Json;
          star_id: string;
        };
        Insert: {
          date_modification?: string;
          date_soumission?: string;
          formulaire_id: string;
          id?: string;
          reponses?: Json;
          star_id: string;
        };
        Update: {
          date_modification?: string;
          date_soumission?: string;
          formulaire_id?: string;
          id?: string;
          reponses?: Json;
          star_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "formulaire_reponses_formulaire_id_fkey";
            columns: ["formulaire_id"];
            isOneToOne: false;
            referencedRelation: "formulaires";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "formulaire_reponses_star_id_fkey";
            columns: ["star_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      formulaires: {
        Row: {
          date_creation: string;
          date_fermeture: string | null;
          date_publication: string | null;
          departement_id: string;
          description: string | null;
          id: string;
          responsable_id: string;
          statut: string;
          titre: string;
        };
        Insert: {
          date_creation?: string;
          date_fermeture?: string | null;
          date_publication?: string | null;
          departement_id: string;
          description?: string | null;
          id?: string;
          responsable_id: string;
          statut?: string;
          titre: string;
        };
        Update: {
          date_creation?: string;
          date_fermeture?: string | null;
          date_publication?: string | null;
          departement_id?: string;
          description?: string | null;
          id?: string;
          responsable_id?: string;
          statut?: string;
          titre?: string;
        };
        Relationships: [
          {
            foreignKeyName: "formulaires_departement_id_fkey";
            columns: ["departement_id"];
            isOneToOne: false;
            referencedRelation: "departements";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "formulaires_responsable_id_fkey";
            columns: ["responsable_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          contenu: string;
          date_creation: string;
          id: string;
          lien: string | null;
          lu: boolean;
          type: string;
          utilisateur_id: string;
        };
        Insert: {
          contenu: string;
          date_creation?: string;
          id?: string;
          lien?: string | null;
          lu?: boolean;
          type: string;
          utilisateur_id: string;
        };
        Update: {
          contenu?: string;
          date_creation?: string;
          id?: string;
          lien?: string | null;
          lu?: boolean;
          type?: string;
          utilisateur_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_utilisateur_id_fkey";
            columns: ["utilisateur_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      plannings: {
        Row: {
          cree_par: string;
          date: string;
          date_creation: string;
          description: string | null;
          heure_debut: string | null;
          heure_fin: string | null;
          id: string;
          poste_id: string;
          star_id: string | null;
          statut: string;
        };
        Insert: {
          cree_par: string;
          date: string;
          date_creation?: string;
          description?: string | null;
          heure_debut?: string | null;
          heure_fin?: string | null;
          id?: string;
          poste_id: string;
          star_id: string;
          statut?: string;
        };
        Update: {
          cree_par?: string;
          date?: string;
          date_creation?: string;
          description?: string | null;
          heure_debut?: string | null;
          heure_fin?: string | null;
          id?: string;
          poste_id?: string;
          star_id?: string | null;
          statut?: string;
        };
        Relationships: [
          {
            foreignKeyName: "plannings_cree_par_fkey";
            columns: ["cree_par"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "plannings_poste_id_fkey";
            columns: ["poste_id"];
            isOneToOne: false;
            referencedRelation: "postes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "plannings_star_id_fkey";
            columns: ["star_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      postes: {
        Row: {
          description: string | null;
          id: string;
          nom: string;
          section_id: string;
        };
        Insert: {
          description?: string | null;
          id?: string;
          nom: string;
          section_id: string;
        };
        Update: {
          description?: string | null;
          id?: string;
          nom?: string;
          section_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "postes_section_id_fkey";
            columns: ["section_id"];
            isOneToOne: false;
            referencedRelation: "sections";
            referencedColumns: ["id"];
          },
        ];
      };
      push_subscriptions: {
        Row: {
          auth: string | null;
          date_creation: string;
          endpoint: string;
          id: string;
          p256dh: string | null;
          type: string;
          user_id: string;
        };
        Insert: {
          auth?: string | null;
          date_creation?: string;
          endpoint: string;
          id?: string;
          p256dh?: string | null;
          type?: string;
          user_id: string;
        };
        Update: {
          auth?: string | null;
          date_creation?: string;
          endpoint?: string;
          id?: string;
          p256dh?: string | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      demandes_departement: {
        Row: {
          date_demande: string;
          departement_id: string;
          star_id: string;
          statut: string;
        };
        Insert: {
          date_demande?: string;
          departement_id: string;
          star_id: string;
          statut?: string;
        };
        Update: {
          date_demande?: string;
          departement_id?: string;
          star_id?: string;
          statut?: string;
        };
        Relationships: [
          {
            foreignKeyName: "demandes_departement_departement_id_fkey";
            columns: ["departement_id"];
            isOneToOne: false;
            referencedRelation: "departements";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "demandes_departement_star_id_fkey";
            columns: ["star_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      roles_utilisateurs: {
        Row: {
          date_creation: string;
          id: string;
          role: string;
          statut: string;
          utilisateur_id: string;
        };
        Insert: {
          date_creation?: string;
          id?: string;
          role: string;
          statut?: string;
          utilisateur_id: string;
        };
        Update: {
          date_creation?: string;
          id?: string;
          role?: string;
          statut?: string;
          utilisateur_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "roles_utilisateurs_utilisateur_id_fkey";
            columns: ["utilisateur_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      sections: {
        Row: { departement_id: string; id: string; nom: string };
        Insert: { departement_id: string; id?: string; nom: string };
        Update: { departement_id?: string; id?: string; nom?: string };
        Relationships: [
          {
            foreignKeyName: "sections_departement_id_fkey";
            columns: ["departement_id"];
            isOneToOne: false;
            referencedRelation: "departements";
            referencedColumns: ["id"];
          },
        ];
      };
      star_sections: {
        Row: { section_id: string; star_id: string };
        Insert: { section_id: string; star_id: string };
        Update: { section_id?: string; star_id?: string };
        Relationships: [
          {
            foreignKeyName: "star_sections_section_id_fkey";
            columns: ["section_id"];
            isOneToOne: false;
            referencedRelation: "sections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "star_sections_star_id_fkey";
            columns: ["star_id"];
            isOneToOne: false;
            referencedRelation: "utilisateurs";
            referencedColumns: ["id"];
          },
        ];
      };
      utilisateurs: {
        Row: {
          date_creation: string;
          email: string;
          id: string;
          nom: string;
          prenom: string;
        };
        Insert: {
          date_creation?: string;
          email: string;
          id: string;
          nom: string;
          prenom: string;
        };
        Update: {
          date_creation?: string;
          email?: string;
          id?: string;
          nom?: string;
          prenom?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      accepter_echange_shift: { Args: { p_echange: string }; Returns: Json };
      annuler_echange_shift: { Args: { p_echange: string }; Returns: boolean };
      creer_echange_shift: { Args: { p_planning: string }; Returns: string };
      voir_echange_shift: {
        Args: { p_echange: string };
        Returns: {
          etat: string;
          date: string;
          heure_debut: string | null;
          heure_fin: string | null;
          poste_nom: string;
          section_nom: string;
          departement_nom: string;
          donneur_nom: string;
          est_donneur: boolean;
          est_preneur: boolean;
        }[];
      };
      is_any_responsable: { Args: Record<never, never>; Returns: boolean };
      nom_departement_pris: { Args: { p_nom: string }; Returns: boolean };
      is_responsable_of: { Args: { dept_id: string }; Returns: boolean };
      is_star_in_departement: { Args: { dept_id: string }; Returns: boolean };
      star_a_repondu: { Args: { p_formulaire: string }; Returns: boolean };
      supprimer_mon_compte: { Args: Record<never, never>; Returns: undefined };
      star_peut_repondre: { Args: { p_formulaire: string }; Returns: boolean };
      stars_planifies_le: {
        Args: { p_stars: string[]; p_date: string; p_exclure_poste: string | null };
        Returns: string[];
      };
      push_subscriptions_pour: {
        Args: { p_user: string };
        Returns: {
          auth: string | null;
          date_creation: string;
          endpoint: string;
          id: string;
          p256dh: string | null;
          type: string;
          user_id: string;
        }[];
      };
      supprimer_abonnement_push: {
        Args: { p_endpoint: string };
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
