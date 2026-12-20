-- Hospital Management System Database Schema (PostgreSQL / Supabase)

-- Departments table
CREATE TABLE IF NOT EXISTS departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Doctors table
CREATE TABLE IF NOT EXISTS doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  avatar_color TEXT DEFAULT 'blue',
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_doctors_name_specialty UNIQUE (name, specialty)
);

-- Patients table (queue entries)
CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  phone TEXT,
  email TEXT,
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  assigned_doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
  severity TEXT CHECK (severity IN ('Low', 'Moderate', 'High')) DEFAULT 'Low',
  symptoms TEXT,
  status TEXT CHECK (status IN ('waiting', 'in-progress', 'completed', 'cancelled')) DEFAULT 'waiting',
  queue_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  queue_number INT,
  estimated_wait_minutes INT DEFAULT 30,
  check_in_time TIMESTAMPTZ DEFAULT NOW(),
  called_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_queue_daily
  ON patients (queue_date, queue_number)
  WHERE queue_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_patients_status_checkin
  ON patients (status, check_in_time DESC);

CREATE INDEX IF NOT EXISTS idx_patients_email
  ON patients (LOWER(email));

-- Patient history / visit records
CREATE TABLE IF NOT EXISTS visit_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
  doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
  patient_name TEXT NOT NULL,
  patient_email TEXT,
  department TEXT,
  doctor_name TEXT,
  diagnosis TEXT,
  prescription TEXT,
  visit_date TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_visit_history_email
  ON visit_history (LOWER(patient_email));

-- DB logs for admin panel
CREATE TABLE IF NOT EXISTS db_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operation TEXT CHECK (operation IN ('INSERT', 'UPDATE', 'SELECT', 'DELETE', 'ALERT')) NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_db_logs_created_at
  ON db_logs (created_at DESC);

-- Insert default departments
INSERT INTO departments (name) VALUES
  ('General Medicine'),
  ('Emergency'),
  ('Pediatrics'),
  ('Cardiology'),
  ('Orthopedics'),
  ('Neurology'),
  ('Dermatology')
ON CONFLICT (name) DO NOTHING;

-- Insert sample doctors (idempotent)
INSERT INTO doctors (name, specialty, department_id, avatar_color, is_available)
SELECT 'Dr. Sarah Chen', 'General Practitioner', d.id, 'emerald', true
FROM departments d WHERE d.name = 'General Medicine'
ON CONFLICT (name, specialty) DO NOTHING;

INSERT INTO doctors (name, specialty, department_id, avatar_color, is_available)
SELECT 'Dr. James Wilson', 'Emergency Medicine', d.id, 'rose', true
FROM departments d WHERE d.name = 'Emergency'
ON CONFLICT (name, specialty) DO NOTHING;

INSERT INTO doctors (name, specialty, department_id, avatar_color, is_available)
SELECT 'Dr. Emily Rodriguez', 'Pediatrician', d.id, 'amber', true
FROM departments d WHERE d.name = 'Pediatrics'
ON CONFLICT (name, specialty) DO NOTHING;

INSERT INTO doctors (name, specialty, department_id, avatar_color, is_available)
SELECT 'Dr. Michael Park', 'Cardiologist', d.id, 'sky', true
FROM departments d WHERE d.name = 'Cardiology'
ON CONFLICT (name, specialty) DO NOTHING;

INSERT INTO doctors (name, specialty, department_id, avatar_color, is_available)
SELECT 'Dr. Lisa Thompson', 'Orthopedic Surgeon', d.id, 'violet', false
FROM departments d WHERE d.name = 'Orthopedics'
ON CONFLICT (name, specialty) DO NOTHING;

-- Function to log database operations
CREATE OR REPLACE FUNCTION log_db_operation()
RETURNS TRIGGER AS $$
DECLARE
  target_id UUID;
BEGIN
  target_id := COALESCE(NEW.id, OLD.id);

  INSERT INTO db_logs (operation, table_name, record_id, details)
  VALUES (
    TG_OP,
    TG_TABLE_NAME,
    target_id,
    CASE
      WHEN TG_OP = 'INSERT' THEN 'New record created'
      WHEN TG_OP = 'UPDATE' THEN 'Record updated'
      WHEN TG_OP = 'DELETE' THEN 'Record deleted'
      ELSE 'Unknown operation'
    END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Triggers for logging
DROP TRIGGER IF EXISTS log_patients_changes ON patients;
CREATE TRIGGER log_patients_changes
  AFTER INSERT OR UPDATE OR DELETE ON patients
  FOR EACH ROW EXECUTE FUNCTION log_db_operation();

DROP TRIGGER IF EXISTS log_doctors_changes ON doctors;
CREATE TRIGGER log_doctors_changes
  AFTER INSERT OR UPDATE OR DELETE ON doctors
  FOR EACH ROW EXECUTE FUNCTION log_db_operation();

-- Function to generate daily queue numbers safely
CREATE OR REPLACE FUNCTION generate_queue_number()
RETURNS TRIGGER AS $$
DECLARE
  target_date DATE;
  next_num INT;
BEGIN
  target_date := COALESCE(NEW.queue_date, (NEW.check_in_time AT TIME ZONE 'Asia/Kolkata')::DATE, CURRENT_DATE);
  NEW.queue_date := target_date;

  -- Transaction-scoped advisory lock per date to avoid duplicate queue numbers
  PERFORM pg_advisory_xact_lock(hashtext('queue_' || target_date::TEXT));

  SELECT COALESCE(MAX(queue_number), 0) + 1
    INTO next_num
  FROM patients
  WHERE queue_date = target_date;

  NEW.queue_number := next_num;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_queue_number ON patients;
CREATE TRIGGER set_queue_number
  BEFORE INSERT ON patients
  FOR EACH ROW EXECUTE FUNCTION generate_queue_number();

-- Enable RLS (demo mode)
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE visit_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE db_logs ENABLE ROW LEVEL SECURITY;

-- Idempotent policies for public access (demo mode)
DROP POLICY IF EXISTS "Allow public read departments" ON departments;
CREATE POLICY "Allow public read departments" ON departments FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read doctors" ON doctors;
CREATE POLICY "Allow public read doctors" ON doctors FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public all patients" ON patients;
CREATE POLICY "Allow public all patients" ON patients FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public all visit_history" ON visit_history;
CREATE POLICY "Allow public all visit_history" ON visit_history FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read db_logs" ON db_logs;
CREATE POLICY "Allow public read db_logs" ON db_logs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert db_logs" ON db_logs;
CREATE POLICY "Allow public insert db_logs" ON db_logs FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update doctors" ON doctors;
CREATE POLICY "Allow public update doctors" ON doctors FOR UPDATE USING (true) WITH CHECK (true);
