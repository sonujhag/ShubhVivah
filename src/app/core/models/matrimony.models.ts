export type Gender = 'Male' | 'Female' | 'Other';
export type CreatedFor = 'Self' | 'Son' | 'Daughter' | 'Brother' | 'Sister' | 'Friend' | 'Relative';
export type MaritalStatus = 'Never Married' | 'Divorced' | 'Widowed' | 'Awaiting Divorce' | 'Annulled';
export type Diet = 'Vegetarian' | 'Non-Vegetarian' | 'Eggetarian' | 'Jain' | 'Vegan';
export type Habit = 'No' | 'Occasionally' | 'Yes';
export type FamilyType = 'Nuclear' | 'Joint' | 'Other';
export type FamilyValues = 'Traditional' | 'Moderate' | 'Liberal';
export type FamilyStatus = 'Middle Class' | 'Upper Middle Class' | 'Rich / Affluent';
export type PhotoPrivacy = 'all' | 'accepted_only';
export type InterestStatus = 'pending' | 'accepted' | 'declined';
export type ReportReason =
  | 'Fake Profile'
  | 'Inappropriate Photo'
  | 'Harassment'
  | 'Spam / Scam'
  | 'Already Married'
  | 'Other';

export interface Profile {
  user_id: string;
  profile_code: string;
  created_for: CreatedFor;
  full_name: string;
  gender: Gender;
  dob: string;
  height_cm: number | null;
  marital_status: MaritalStatus;
  religion: string;
  community: string;
  sub_community: string | null;
  mother_tongue: string;
  country: string;
  state: string;
  city: string;
  education: string | null;
  education_detail: string | null;
  occupation: string | null;
  company: string | null;
  annual_income_lpa: number | null;
  work_location: string | null;
  diet: Diet | null;
  smoke: Habit | null;
  drink: Habit | null;
  family_type: FamilyType | null;
  family_values: FamilyValues | null;
  family_status: FamilyStatus | null;
  father_occupation: string | null;
  mother_occupation: string | null;
  siblings: string | null;
  about_me: string | null;
  primary_photo_path: string | null;
  photo_privacy: PhotoPrivacy;
  is_verified: boolean;
  is_hidden: boolean;
  is_suspended: boolean;
  onboarding_completed: boolean;
  last_active_at: string;
  created_at: string;
  updated_at: string;
}

export interface ProfileContact {
  user_id: string;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  contact_person: string | null;
  updated_at?: string;
}

export interface ProfilePhoto {
  id: string;
  user_id: string;
  storage_path: string;
  is_primary: boolean;
  visibility: PhotoPrivacy;
  is_approved: boolean;
  created_at: string;
}

export interface PartnerPreferences {
  user_id: string;
  min_age: number;
  max_age: number;
  min_height_cm: number;
  max_height_cm: number;
  marital_statuses: string[];
  religions: string[];
  communities: string[];
  mother_tongues: string[];
  states: string[];
  diets: string[];
  min_income_lpa: number | null;
  about_partner: string | null;
  updated_at?: string;
}

export interface Interest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: InterestStatus;
  message: string | null;
  responded_at: string | null;
  created_at: string;
}

export interface Shortlist {
  id: string;
  user_id: string;
  target_user_id: string;
  created_at: string;
}

export interface ProfileView {
  id: string;
  viewer_id: string;
  viewed_id: string;
  viewed_at: string;
}

export interface BlockRecord {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

export interface ReportRecord {
  id: string;
  reporter_id: string;
  reported_id: string;
  reason: ReportReason;
  details: string | null;
  status: 'open' | 'reviewed' | 'dismissed' | 'action_taken';
  created_at: string;
}

export interface Conversation {
  id: string;
  user_a: string;
  user_b: string;
  last_message_preview: string | null;
  last_message_at: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface MatchCriterion {
  label: string;
  matched: boolean;
  detail: string;
}

export interface MatchScoreResult {
  score: number;
  matchedCount: number;
  totalCount: number;
  criteria: MatchCriterion[];
}

export interface DiscoveryFilters {
  search: string;
  gender: Gender | 'All';
  minAge: number;
  maxAge: number;
  religion: string;
  community: string;
  motherTongue: string;
  state: string;
  maritalStatus: string;
  diet: string;
  verifiedOnly: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}
