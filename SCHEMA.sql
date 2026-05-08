-- ERMS Supabase Schema Migration
-- Run this in your Supabase SQL Editor

-- 1. Profiles Table (RBAC & User Management)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    uid TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT,
    role TEXT DEFAULT 'STAFF',
    is_active BOOLEAN DEFAULT false,
    team_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Staff Profiles Table (Institutional Personnel Records)
CREATE TABLE IF NOT EXISTS public.staff_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    department TEXT NOT NULL,
    rank TEXT NOT NULL,
    position TEXT NOT NULL,
    designation TEXT NOT NULL,
    date_of_appointment DATE NOT NULL,
    phone TEXT,
    email TEXT,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Files Table (Document Metadata & Registry)
CREATE TABLE IF NOT EXISTS public.files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    category TEXT NOT NULL, -- ESTABLISHMENT or REGISTRY
    file_type TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING',
    owner_id TEXT NOT NULL,
    staff_id TEXT REFERENCES public.staff_profiles(staff_id),
    staff_name TEXT,
    classification TEXT DEFAULT 'PERMANENT',
    version TEXT DEFAULT 'v1',
    tags TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    download_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Audit Logs Table (Security Telemetry)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL,
    user_name TEXT,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT,
    details TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS (Row Level Security) - Simplified for this context
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create Policies (Note: You may need to tune these for Production)
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profiles" ON public.profiles FOR UPDATE USING (auth.uid()::text = uid);

CREATE POLICY "Staff profiles are viewable by authorized roles" 
ON public.staff_profiles FOR SELECT 
USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE uid = auth.uid()::text AND (role IN ('SUPER_ADMIN', 'AUDITOR', 'ESTABLISHMENT_OFFICER'))
));

CREATE POLICY "Establishment can manage staff profiles" 
ON public.staff_profiles FOR ALL 
USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE uid = auth.uid()::text AND (role IN ('SUPER_ADMIN', 'ESTABLISHMENT_OFFICER'))
));

CREATE POLICY "Files visibility based on role" 
ON public.files FOR SELECT 
USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE uid = auth.uid()::text AND role = 'SUPER_ADMIN') OR
    (owner_id = auth.uid()::text) OR
    (EXISTS (SELECT 1 FROM public.profiles WHERE uid = auth.uid()::text AND role = 'AUDITOR'))
);

CREATE POLICY "Users can insert their own files" ON public.files FOR INSERT WITH CHECK (auth.uid()::text = owner_id);
CREATE POLICY "Admins can manage all files" ON public.files FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE uid = auth.uid()::text AND role = 'SUPER_ADMIN'));

-- Audit log policies
CREATE POLICY "Admins and Auditors can view logs" ON public.audit_logs FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE uid = auth.uid()::text AND role IN ('SUPER_ADMIN', 'AUDITOR'))
);
CREATE POLICY "Anyone can insert logs" ON public.audit_logs FOR INSERT WITH CHECK (true);

-- Indices for performance
CREATE INDEX IF NOT EXISTS idx_files_staff_id ON public.files(staff_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON public.audit_logs(timestamp);
