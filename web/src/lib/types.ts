export type RoleName =
  | "administrador"
  | "administradora_condominio"
  | "sindico"
  | "morador";

export const ROLE_LABELS: Record<RoleName, string> = {
  administrador: "Administrador",
  administradora_condominio: "Administradora do Condomínio",
  sindico: "Síndico",
  morador: "Morador",
};

export interface SystemRole {
  name: RoleName;
  label: string;
  description: string;
}

export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  roles: RoleName[];
  condominium: { id: number; name: string; code: string } | null;
  unit: { id: number; code: string } | null;
  created_at: string;
}

export interface AclCatalogGroup {
  module: string;
  permissions: Array<{ name: string; label: string }>;
}

export interface AclRolePermissions {
  name: Exclude<RoleName, "administrador">;
  label: string;
  permissions: string[];
}

export interface Condominium {
  id: number;
  name: string;
  code: string;
  city: string;
}

export interface Unit {
  id: number;
  code: string;
  block: string | null;
  number: string;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  avatar_url?: string | null;
  two_factor?: {
    enabled: boolean;
    method: "app" | "email" | null;
  };
  roles: RoleName[];
  permissions: string[];
  condominium: Condominium | null;
  unit: Unit | null;
  condominiums: Condominium[];
}

export interface DashboardData {
  kpis: {
    open_tickets: number;
    priority_tickets: number;
    upcoming_reservations: number;
    pending_maintenance: number;
  };
  ticket_distribution: {
    aberto: number;
    em_atendimento: number;
    resolvido: number;
    encerrado: number;
  };
  recent_activities: Array<{
    type: "comunicado" | "chamado";
    id: number;
    protocol?: string;
    title: string;
    condominium: string;
    status: string;
    created_at: string;
  }>;
}

export interface Announcement {
  id: number;
  condominium_id: number;
  title: string;
  body: string;
  audience: "all" | "management";
  pinned: boolean;
  created_at: string;
  condominium: { id: number; name: string };
  author: { id: number; name: string };
}

export interface Ticket {
  id: number;
  condominium_id: number;
  author_id: number;
  protocol: string;
  title: string;
  category: string;
  priority: "baixa" | "media" | "alta";
  status: "aberto" | "em_atendimento" | "resolvido" | "encerrado";
  assignee_name: string | null;
  description: string;
  created_at: string;
  condominium: { id: number; name: string };
  author: { id: number; name: string };
  unit: { id: number; code: string } | null;
}

export interface CommonArea {
  id: number;
  condominium_id: number;
  name: string;
  capacity: number;
  opening_hours: string;
  description: string | null;
  condominium: { id: number; name: string };
}

export interface Reservation {
  id: number;
  condominium_id: number;
  common_area_id: number;
  user_id: number;
  reservation_date: string;
  time_slot: string;
  status: "confirmada" | "cancelada";
  condominium: { id: number; name: string };
  common_area: { id: number; name: string; capacity: number; opening_hours: string };
  user: { id: number; name: string };
}

export interface DocumentItem {
  id: number;
  condominium_id: number;
  title: string;
  category: string;
  visibility: "public" | "management";
  summary: string | null;
  published_at: string;
  condominium: { id: number; name: string };
}

export interface MaintenanceOrder {
  id: number;
  condominium_id: number;
  type: "preventiva" | "corretiva";
  title: string;
  description: string;
  assignee_name: string;
  due_date: string;
  status: "planejada" | "em_execucao" | "concluida";
  is_public: boolean;
  condominium: { id: number; name: string };
}
