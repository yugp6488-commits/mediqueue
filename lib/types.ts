export type Severity = 'Low' | 'Moderate' | 'High'

// Pehle inline tha (Patient.status). Same values, ab reusable hai.
export type PatientStatus = 'waiting' | 'in_progress' | 'completed'

export type DbOperation = 'INSERT' | 'UPDATE' | 'SELECT' | 'DELETE' | 'ALERT'

// Runtime validation / dropdowns ke liye (types se sync rehte hain)
export const SEVERITY_LEVELS: readonly Severity[] = ['Low', 'Moderate', 'High']
export const PATIENT_STATUSES: readonly PatientStatus[] = ['waiting', 'in_progress', 'completed']

export interface Department {
  id: string
  name: string
  description: string | null
}

export interface Doctor {
  id: string
  name: string
  specialty: string
  department_id: string
  is_available: boolean
  avatar_color: string
  // joined relation: Supabase/SQL join me missing ho to null aa sakta hai
  department?: Department | null
}

export interface Patient {
  id: string
  full_name: string
  email: string
  phone: string
  date_of_birth: string
  department_id: string
  doctor_id: string | null
  symptoms: string
  severity: Severity
  status: PatientStatus
  queue_number: number
  check_in_time: string
  created_at: string
  travel_distance_km?: number
  department?: Department | null
  doctor?: Doctor | null
}

export interface VisitHistory {
  id: string
  patient_id: string
  doctor_id: string
  department_id: string
  visit_date: string
  diagnosis: string | null
  prescriptions: string[] | null
  notes: string | null
  doctor?: Doctor | null
  department?: Department | null
}

export interface DbLog {
  id: string
  operation: DbOperation
  table_name: string
  record_id: string | null
  details: string | null
  created_at: string
}

export interface DepartmentStats {
  department_id: string
  department_name: string
  total_patients: number
  waiting: number
  in_progress: number
  completed: number
}

export interface DoctorStats {
  doctor_id: string
  doctor_name: string
  specialty: string
  is_available: boolean
  seen_today: number
  in_queue: number
}

// ---- Naye helper types (sirf add kiye hain, purane code pe asar nahi) ----

// Check-in form / INSERT payload: server-generated fields hata di
export type NewPatient = Omit<
  Patient,
  'id' | 'queue_number' | 'check_in_time' | 'created_at' | 'department' | 'doctor'
>

// UPDATE payload
export type PatientUpdate = Partial<NewPatient>

export type NewVisitHistory = Omit<VisitHistory, 'id' | 'doctor' | 'department'>
