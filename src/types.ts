export type UserRole = 'profissional' | 'indicado' | 'avulso';

export type ProfessionalStatus =
  | 'nao_solicitado'
  | 'pendente'
  | 'aprovado'
  | 'recusado'
  | null;

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  birth_date: string | null;
  country: string | null;
  city: string | null;
  role: UserRole;
  professional_status: ProfessionalStatus;
  referral_code: string | null;
  referred_by: string | null;
  is_admin: boolean;
  account_status: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
}

export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  description: string | null;
  ingredients: string | null;
  usage_info: string | null;
  category_id: string | null;
  category_name: string | null;
  images: string[] | null;
  badge: string | null;
  is_featured: boolean;
  is_new: boolean;
  stock: number;
  public_price: number;
  effective_price: number;
  is_professional_price: boolean;
}

export interface CartItemStorage {
  product_id: string;
  qty: number;
}

export type OrderStatus =
  | 'pagamento_pendente'
  | 'pago'
  | 'em_separacao'
  | 'enviado'
  | 'entregue'
  | 'cancelado'
  | 'devolvido';

export interface Address {
  id: string;
  user_id: string;
  label: string;
  cep: string;
  street: string;
  number: string;
  complement: string | null;
  district: string;
  city: string;
  state: string;
  is_default: boolean;
}

export type AddressInput = Omit<Address, 'id' | 'user_id'>;

export interface OrderItem {
  id?: string;
  order_id: string;
  product_name: string;
  qty: number;
  unit_price: number;
  line_total: number;
}

export interface OrderStatusHistory {
  id?: string;
  order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  changed_at: string;
}

export interface Order {
  id: string;
  number?: string | number;
  user_id: string;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  price_tier: string | null;
  address: Partial<Address> | null;
  tracking_code: string | null;
  created_at: string;
  order_items?: OrderItem[];
  order_status_history?: OrderStatusHistory[];
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface CreateOrderResult {
  order_id: string;
  total: number;
}

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

export interface ReferralSummary {
  total_referrals: number;
  buyers: number;
  commission_pending: number;
  commission_available: number;
  commission_paid: number;
}

export interface DirectReferral {
  first_name: string;
  joined_at: string;
  has_purchased?: boolean;
  orders_count?: number;
}

export type CommissionStatus =
  | 'pendente'
  | 'aprovada'
  | 'disponivel'
  | 'paga'
  | 'estornada';

export interface CommissionEntry {
  created_at: string;
  amount: number;
  percent: number;
  base_amount: number;
  status: CommissionStatus;
  available_at: string | null;
}

export type PixKeyType = 'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria';

export interface CommissionPayout {
  id?: string;
  amount: number;
  pix_key_type?: string | null;
  pix_key?: string | null;
  status: string;
  created_at?: string;
  requested_at?: string;
  paid_at?: string | null;
}

export type RewardPillarKey = 'compras' | 'indicacoes' | 'recompras';

export interface RewardPillar {
  key: RewardPillarKey;
  label: string;
  value: number;
  target: number;
  percent: number;
}

export interface RewardsProgress {
  campaign_name: string | null;
  period_start: string | null;
  period_end: string | null;
  current_tier: string;
  next_tier: string | null;
  overall_percent: number;
  pillars: RewardPillar[];
}

export interface AchievementItem {
  id: string;
  code?: string | null;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  icon?: string | null;
  badge_url?: string | null;
}

export interface UserAchievement {
  id?: string;
  user_id?: string;
  achievement_id: string;
  earned_at?: string | null;
  unlocked_at?: string | null;
  created_at?: string | null;
}

export interface RewardCatalogItem {
  id: string;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  image_url?: string | null;
  min_tier?: string | null;
  tier_required?: string | null;
  stock: number;
  active?: boolean;
}

export interface RewardRedemption {
  id: string;
  reward_id: string;
  reward_name?: string | null;
  status: string;
  created_at?: string | null;
  redeemed_at?: string | null;
  updated_at?: string | null;
  notes?: string | null;
}

export interface ConsentRecord {
  id?: string;
  user_id?: string;
  consent_type: string;
  granted: boolean;
  version: string;
  created_at?: string;
}

export type QuestionType = 'single' | 'multi' | 'text' | 'number' | 'scale';

export type QuestionOption = string | { label: string; value: string };

export interface QuestionnaireQuestion {
  id: string;
  label: string;
  type: QuestionType;
  options?: QuestionOption[];
  min?: number;
  max?: number;
  required?: boolean;
  placeholder?: string;
}

export interface Questionnaire {
  id: string;
  title?: string | null;
  description?: string | null;
  questions: QuestionnaireQuestion[];
  active?: boolean;
  is_active?: boolean;
}

export interface CarePlan {
  id: string;
  user_id: string;
  title?: string | null;
  notes?: string | null;
  status: string;
  created_at?: string;
}

export interface CarePlanItem {
  id: string;
  care_plan_id: string;
  title: string;
  icon?: string | null;
  target: number;
  unit?: string | null;
  frequency?: string | null;
  sort_order?: number | null;
}

export interface HabitLog {
  id?: string;
  user_id?: string;
  care_plan_item_id: string;
  value: number;
  logged_at?: string | null;
  created_at?: string | null;
  log_date?: string | null;
}

export interface CareReminder {
  id: string;
  user_id?: string;
  title: string;
  time: string;
  days: string[] | string | null;
  active: boolean;
  created_at?: string;
}

export type ContentKind = 'video' | 'aula' | 'receita' | 'material';

export interface ContentItem {
  id: string;
  title: string;
  cover_url?: string | null;
  description?: string | null;
  category?: string | null;
  kind?: ContentKind | string | null;
  duration_min?: number | null;
  youtube_url?: string | null;
  body?: string | null;
  published?: boolean;
  created_at: string;
}

export type TestimonialDisplayMode = 'nome' | 'iniciais' | 'anonimo';

export interface TestimonialPublic {
  id: string;
  title?: string | null;
  body: string;
  category?: string | null;
  product_id?: string | null;
  product_name?: string | null;
  period?: string | null;
  display_name?: string | null;
  display_mode?: TestimonialDisplayMode | string | null;
  media_paths?: string[] | null;
  media_path?: string | null;
  media_type?: 'image' | 'video' | string | null;
  is_featured?: boolean;
  created_at: string;
}

export interface MyTestimonial {
  id: string;
  user_id?: string;
  title?: string | null;
  body: string;
  category?: string | null;
  product_id?: string | null;
  product_name?: string | null;
  period?: string | null;
  display_mode?: TestimonialDisplayMode | string | null;
  media_paths?: string[] | null;
  media_path?: string | null;
  media_type?: 'image' | 'video' | string | null;
  status: string;
  moderation_note?: string | null;
  consent_app?: boolean;
  consent_ads?: boolean;
  created_at: string;
}

export interface AssistantSource {
  title?: string;
  label?: string;
  category?: string;
  url?: string;
  snippet?: string;
}

export interface AssistantConversation {
  id: string;
  user_id?: string;
  title?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface AssistantMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: AssistantSource[] | null;
  created_at: string;
}

export type CareMode = 'online' | 'presencial';

export interface CareProfessional {
  id: string;
  name: string;
  photo_url?: string | null;
  specialty?: string | null;
  credentials?: string | null;
  bio?: string | null;
  rating?: number | null;
  modalities?: string[] | null;
  modes?: string[] | null;
  active?: boolean;
}

export interface CareSlot {
  id: string;
  professional_id: string;
  starts_at: string;
  ends_at?: string | null;
  is_booked: boolean;
  mode?: string | null;
}

export type AppointmentStatus =
  | 'solicitada'
  | 'confirmada'
  | 'cancelada'
  | 'realizada';

export interface CareAppointment {
  id: string;
  user_id?: string;
  professional_id?: string | null;
  professional_name?: string | null;
  slot_id?: string | null;
  starts_at?: string | null;
  scheduled_at?: string | null;
  mode?: CareMode | string | null;
  reason?: string | null;
  share_health_data?: boolean | null;
  status: AppointmentStatus | string;
  created_at: string;
}





