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
  category?: string;
  audience: "all" | "management";
  target_type?: "all" | "blocks" | "roles" | "management";
  target_blocks?: string[] | null;
  target_roles?: string[] | null;
  channels?: string[] | null;
  pinned: boolean;
  require_read_confirmation?: boolean;
  scheduled_at?: string | null;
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

export interface VehicleItem {
  id: number;
  condominium_id: number;
  unit_id: number | null;
  user_id: number;
  type: "carro" | "moto" | "bicicleta";
  brand: string | null;
  model: string;
  color: string;
  plate: string | null;
  parking_spot: string | null;
  notes: string | null;
  created_at: string;
  condominium: { id: number; name: string };
  unit: { id: number; code: string } | null;
  user: { id: number; name: string };
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: string;
  action_url: string | null;
  read_at: string | null;
  created_at: string | null;
}

export interface OccurrenceItem {
  id: number;
  condominium_id: number;
  unit_id: number | null;
  user_id: number;
  protocol: string;
  category: string;
  title: string;
  description: string;
  location: string | null;
  occurred_at: string;
  status: "registrada" | "em_analise" | "resolvida" | "arquivada";
  management_response: string | null;
  created_at: string;
  condominium: { id: number; name: string };
  unit: { id: number; code: string } | null;
  user: { id: number; name: string };
}

export interface UsefulContactItem {
  id: number;
  condominium_id: number;
  name: string;
  category: string;
  phone: string;
  whatsapp: string | null;
  hours: string | null;
  notes: string | null;
  is_emergency: boolean;
  condominium: { id: number; name: string };
}

export interface MoveRequestItem {
  id: number;
  condominium_id: number;
  unit_id: number | null;
  user_id: number;
  type: "entrada" | "saida";
  move_date: string;
  time_slot: string;
  carrier_name: string | null;
  carrier_phone: string | null;
  notes: string | null;
  status: "pendente" | "aprovada" | "recusada" | "concluida";
  management_notes: string | null;
  created_at: string;
  condominium: { id: number; name: string };
  unit: { id: number; code: string } | null;
  user: { id: number; name: string };
}

export interface UnitItem {
  id: number;
  condominium_id: number;
  code: string;
  block: string | null;
  number: string;
  condominium: { id: number; name: string };
}

export interface SupplierItem {
  id: number;
  condominium_id: number;
  name: string;
  category: string;
  document: string | null;
  contact_name: string | null;
  phone: string;
  email: string | null;
  status: "ativo" | "inativo";
  notes: string | null;
  condominium: { id: number; name: string };
}

export interface EmployeeItem {
  id: number;
  condominium_id: number;
  name: string;
  role_title: string;
  shift: string | null;
  phone: string | null;
  email: string | null;
  document: string | null;
  hired_at: string | null;
  status: "ativo" | "ferias" | "afastado" | "desligado";
  notes: string | null;
  condominium: { id: number; name: string };
}

export interface PetItem {
  id: number;
  condominium_id: number;
  unit_id: number | null;
  user_id: number;
  name: string;
  species: "cachorro" | "gato" | "ave" | "outro";
  breed: string | null;
  size: "pequeno" | "medio" | "grande";
  color: string | null;
  vaccinated: boolean;
  notes: string | null;
  condominium: { id: number; name: string };
  unit: { id: number; code: string } | null;
  user: { id: number; name: string };
}

export interface CondominiumDetails {
  id: number;
  name: string;
  short_name: string | null;
  code: string;
  city: string;
  state: string | null;
  zip_code: string | null;
  ibge_code: string | null;
  cnpj: string | null;
  building_type: "vertical" | "horizontal" | "misto" | "comercial";
  municipal_registration: string | null;
  land_area_m2: number | null;
  address: string | null;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  billing_due_day: number | null;
  reserve_fund_percent: number | null;
  individual_utilities: string[];
  convention_text: string | null;
  internal_rules_text: string | null;
  convention_updated_at: string | null;
  created_at: string | null;
  units_count: number;
  common_areas_count: number;
  floors_per_block: number | null;
  units_per_floor: number | null;
  sindico_name: string | null;
  administradora_name: string | null;
  blocks_summary: Array<{ block: string; units_count: number }>;
}

export interface AuditLogItem {
  id: number;
  condominium_id: number | null;
  user_id: number | null;
  user_name: string;
  module: string;
  action: string;
  description: string;
  ip_address: string | null;
  target_type: string | null;
  target_id: number | null;
  metadata: {
    changed_fields?: string[];
    changed_labels?: string[];
    roles_before?: string[];
    roles_after?: string[];
    [key: string]: unknown;
  } | null;
  created_at: string;
  condominium: { id: number; name: string } | null;
}
