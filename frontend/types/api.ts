export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorDetail {
  code: string;
  details?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error: ApiErrorDetail;
}

export interface HealthData {
  status: string;
  service: string;
  environment: string;
  database: string;
  foreign_keys_enabled: boolean;
}

export interface RoleAssignment {
  role: string;
  college_id: string | null;
  department_id: string | null;
  batch_id: string | null;
  company_id: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  account_status: string;
  email_verified: boolean;
  roles: string[];
  assignments: RoleAssignment[];
  permissions: string[];
  csrf_token: string | null;
  last_login_at: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  account_type: "student" | "college" | "company";
}

export interface RegisterResponseData {
  user_id: string;
  email: string;
  account_status: string;
  verification_required: boolean;
}
