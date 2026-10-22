-- ERMS Supabase Schema Migration
-- Run this in your Supabase SQL Editor

-- 0. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles Table (RBAC & User Management)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    uid UUID UNIQUE, -- Nullable for pre-registration
    email TEXT UNIQUE NOT NULL,
    display_name TEXT,
    role TEXT DEFAULT 'STAFF',
    department TEXT, -- ESTABLISHMENT or REGISTRY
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
    date_of_birth DATE,
    retirement_date DATE,
    phone TEXT,
    email TEXT,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Files Table (Document Metadata & Registry)
-- NOTE: If run on an existing database, the 'parent_id' column will be added via the 'Fix columns' DO block below.
CREATE TABLE IF NOT EXISTS public.files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    category TEXT NOT NULL, -- ESTABLISHMENT or REGISTRY
    department TEXT, -- Matching profile department
    file_type TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING',
    owner_id UUID NOT NULL REFERENCES public.profiles(uid),
    staff_id TEXT REFERENCES public.staff_profiles(staff_id),
    staff_name TEXT,
    classification TEXT DEFAULT 'PERMANENT',
    version TEXT DEFAULT 'v1',
    parent_id UUID, -- For versioning
    version_comment TEXT,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    download_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Audit Logs Table (Security Telemetry)
-- VERSION 2.5: Integrated Versioning & Stability Layer
COMMENT ON TABLE public.files IS 'ERMS Files Data Layer v2.5.0';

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

-- IMPORTANT: RUN THIS ENTIRE BLOCK IN THE SUPABASE SQL EDITOR TO MIRROR LOCAL SCHEMA CHANGES
DO $$
BEGIN
    -- files table versioning upgrade
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'files' AND column_name = 'parent_id') THEN 
        ALTER TABLE public.files ADD COLUMN parent_id UUID;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'files' AND column_name = 'version_comment') THEN 
        ALTER TABLE public.files ADD COLUMN version_comment TEXT; 
    END IF;

    -- profiles sanitization
    BEGIN
        ALTER TABLE public.profiles RENAME COLUMN "displayName" TO display_name;
    EXCEPTION WHEN undefined_column THEN END;
    
    BEGIN
        ALTER TABLE public.profiles RENAME COLUMN "isActive" TO is_active;
    EXCEPTION WHEN undefined_column THEN END;
    
    BEGIN
        ALTER TABLE public.profiles RENAME COLUMN "teamId" TO team_id;
    EXCEPTION WHEN undefined_column THEN END;

    BEGIN
        ALTER TABLE public.profiles RENAME COLUMN "createdAt" TO created_at;
    EXCEPTION WHEN undefined_column THEN END;
    
    BEGIN
        ALTER TABLE public.profiles RENAME COLUMN "updatedAt" TO updated_at;
    EXCEPTION WHEN undefined_column THEN END;

    -- Ensure columns exist in profiles
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name TEXT;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'STAFF';
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS department TEXT;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT false;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS team_id TEXT;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

    -- Ensure columns exist in staff_profiles
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS staff_id TEXT;
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS department TEXT;
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS rank TEXT;
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS position TEXT DEFAULT 'STAFF';
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS designation TEXT DEFAULT 'OFFICER';
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS date_of_appointment DATE;
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS date_of_birth DATE;
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS retirement_date DATE;
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
    ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

    -- Ensure columns exist in files
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS parent_id UUID;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS version_comment TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS name TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS category TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS department TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS file_type TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'PENDING';
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS staff_id TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS staff_name TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS classification TEXT DEFAULT 'PERMANENT';
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS version TEXT DEFAULT 'v1';
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS amount NUMERIC;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'NGN';
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS financial_year TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS payment_reference TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS download_url TEXT;
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
    ALTER TABLE public.files ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

    -- Ensure columns exist in audit_logs
    ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_id TEXT;
    ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_name TEXT;
    ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS action TEXT;
    ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS resource_type TEXT;
    ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS resource_id TEXT;
    ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS details TEXT;
    ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS timestamp TIMESTAMPTZ DEFAULT NOW();
    ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

    -- Data migration: category to department mapping
    UPDATE public.files SET department = category WHERE department IS NULL AND category IN ('ESTABLISHMENT', 'REGISTRY', 'BURSARY');
    UPDATE public.files SET category = 'BURSARY' WHERE (category IS NULL OR category = '') AND (department = 'BURSARY' OR file_type LIKE 'BUR_%' OR file_type IN ('PAYROLL', 'EXPENSE_REPORT', 'PURCHASE_ORDER', 'INVOICE'));

    -- SELF-HEALING: Ensure profiles exist for all auth users to prevent FK violations
    -- This helps if the app's sync logic was interrupted or failed RLS
    INSERT INTO public.profiles (uid, email, display_name, role, is_active)
    SELECT 
        id, 
        email, 
        COALESCE(raw_user_meta_data->>'displayName', email, 'User'),
        'STAFF',
        false
    FROM auth.users
    ON CONFLICT (uid) DO NOTHING;

    -- Ensure admins have active accounts
    UPDATE public.profiles 
    SET role = 'SUPER_ADMIN', is_active = true 
    WHERE email IN ('fidetvonline@gmail.com', 'fidelissibe@gmail.com');

    -- Force reload of PostgREST schema cache if possible
    NOTIFY pgrst, 'reload schema';

END $$;

-- Enable RLS (Row Level Security)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;

DROP POLICY IF EXISTS "Staff profiles are viewable by authorized roles" ON public.staff_profiles;
DROP POLICY IF EXISTS "Establishment can manage staff profiles" ON public.staff_profiles;

DROP POLICY IF EXISTS "Files visibility based on role" ON public.files;
DROP POLICY IF EXISTS "Files visibility based on role and department" ON public.files;
DROP POLICY IF EXISTS "Users can insert their own files" ON public.files;
DROP POLICY IF EXISTS "Admins can manage all files" ON public.files;
DROP POLICY IF EXISTS "Authorized users can update files" ON public.files;
DROP POLICY IF EXISTS "Admins can delete files" ON public.files;

DROP POLICY IF EXISTS "Admins and Auditors can view logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Anyone can insert logs" ON public.audit_logs;

-- Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone" 
ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profiles" 
ON public.profiles FOR INSERT WITH CHECK ((auth.uid())::text = uid::text);

CREATE POLICY "Users can update their own profiles" 
ON public.profiles FOR UPDATE USING ((auth.uid())::text = uid::text);

CREATE POLICY "Admins can insert profiles" 
ON public.profiles FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND role = 'SUPER_ADMIN')
);

CREATE POLICY "Admins can update all profiles" 
ON public.profiles FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND role = 'SUPER_ADMIN')
);

CREATE POLICY "Admins can delete profiles" 
ON public.profiles FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND role = 'SUPER_ADMIN')
);

-- Staff Profiles Policies (Accessible by Establishment, Registrar, Bursary, Auditor, and Super Admin)
CREATE POLICY "Staff profiles are viewable by authorized roles" 
ON public.staff_profiles FOR SELECT 
USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE uid::text = (auth.uid())::text 
    AND (role IN ('SUPER_ADMIN', 'AUDITOR', 'ESTABLISHMENT_OFFICER', 'REGISTRAR', 'BURSAR', 'BURSARY_OFFICER', 'ACCOUNTS_OFFICER'))
));

CREATE POLICY "Establishment can manage staff profiles" 
ON public.staff_profiles FOR ALL 
USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE uid::text = (auth.uid())::text 
    AND (role IN ('SUPER_ADMIN', 'ESTABLISHMENT_OFFICER'))
));

-- Files Policies
-- 1. SELECT: Super Admin views ALL units; Bursary roles view Bursary records; Establishment views Establishment; Registry views Registry; Auditor views all; Owner views own.
CREATE POLICY "Files visibility based on role and department" 
ON public.files FOR SELECT 
USING (
    -- Super Admin has universal access across all units
    EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND role = 'SUPER_ADMIN') OR
    -- File owner can always access their uploaded documents
    (owner_id::text = (auth.uid())::text) OR
    -- Auditor has read-only institutional access across all units
    EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND role = 'AUDITOR') OR
    -- Registry unit officers access registry documents
    (EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND (role = 'REGISTRAR' OR department = 'REGISTRY' OR team_id = 'REGISTRY')) 
     AND (UPPER(category) = 'REGISTRY' OR UPPER(department) = 'REGISTRY')) OR
    -- Establishment unit officers access establishment documents
    (EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND (role = 'ESTABLISHMENT_OFFICER' OR department = 'ESTABLISHMENT' OR team_id = 'ESTABLISHMENT')) 
     AND (UPPER(category) = 'ESTABLISHMENT' OR UPPER(department) = 'ESTABLISHMENT')) OR
    -- Bursary unit officers and accounts staff access all Bursary documents
    (EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND (role IN ('BURSAR', 'BURSARY_OFFICER', 'ACCOUNTS_OFFICER') OR department = 'BURSARY' OR team_id = 'BURSARY')) 
     AND (UPPER(category) = 'BURSARY' OR UPPER(department) = 'BURSARY' OR file_type LIKE 'BUR_%' OR file_type IN ('PAYROLL', 'EXPENSE_REPORT', 'PURCHASE_ORDER', 'INVOICE')))
);

-- 2. INSERT: Authenticated users can insert files where they are the owner
CREATE POLICY "Users can insert their own files" 
ON public.files FOR INSERT WITH CHECK (
    (auth.uid())::text = owner_id::text
);

-- 3. UPDATE: Super Admins, Owners, and Authorized Unit Officers can update file records
CREATE POLICY "Authorized users can update files" 
ON public.files FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND role = 'SUPER_ADMIN') OR
    (owner_id::text = (auth.uid())::text) OR
    (EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND (
        role IN ('BURSAR', 'BURSARY_OFFICER', 'ACCOUNTS_OFFICER', 'ESTABLISHMENT_OFFICER', 'REGISTRAR')
    )))
);

-- 4. DELETE: Super Admin can manage and purge file records
CREATE POLICY "Admins can manage all files" 
ON public.files FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND role = 'SUPER_ADMIN')
);

-- Audit Log Policies
CREATE POLICY "Admins and Auditors can view logs" 
ON public.audit_logs FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE uid::text = (auth.uid())::text AND role IN ('SUPER_ADMIN', 'AUDITOR'))
);

CREATE POLICY "Anyone can insert logs" 
ON public.audit_logs FOR INSERT WITH CHECK (true);

-- Indices for performance
CREATE INDEX IF NOT EXISTS idx_files_staff_id ON public.files(staff_id);
CREATE INDEX IF NOT EXISTS idx_files_category ON public.files(category);
CREATE INDEX IF NOT EXISTS idx_files_department ON public.files(department);
CREATE INDEX IF NOT EXISTS idx_files_owner_id ON public.files(owner_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON public.audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_profiles_uid ON public.profiles(uid);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_id ON public.staff_profiles(staff_id);

-- 5. Admin Direct Password Reset RPC
-- Allows Super Administrators to directly reset a user's password in auth.users
CREATE OR REPLACE FUNCTION public.admin_reset_user_password(target_email TEXT, new_password TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
    caller_role TEXT;
    target_uid UUID;
BEGIN
    -- Verify the caller is an active Super Admin
    SELECT role INTO caller_role 
    FROM public.profiles 
    WHERE uid = auth.uid() AND is_active = true;

    IF caller_role != 'SUPER_ADMIN' AND NOT EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE uid = auth.uid() 
        AND LOWER(email) IN ('fidetvonline@gmail.com', 'fidelissibe@gmail.com')
    ) THEN
        RAISE EXCEPTION 'Access Denied: Only Super Administrators can reset user passwords.';
    END IF;

    -- Validate minimum password length
    IF LENGTH(new_password) < 6 THEN
        RAISE EXCEPTION 'Password must be at least 6 characters long.';
    END IF;

    -- Verify target user exists in auth.users
    SELECT id INTO target_uid FROM auth.users WHERE LOWER(email) = LOWER(target_email);
    IF target_uid IS NULL THEN
        RAISE EXCEPTION 'User with email % not found in auth records.', target_email;
    END IF;

    -- Update encrypted password in auth.users
    UPDATE auth.users
    SET encrypted_password = crypt(new_password, gen_salt('bf')),
        updated_at = NOW()
    WHERE id = target_uid;

    RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_reset_user_password(TEXT, TEXT) TO authenticated;

