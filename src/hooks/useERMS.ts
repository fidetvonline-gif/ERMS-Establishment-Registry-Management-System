import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabase';

export type ERMSFileType = 
  | 'PERSONNEL' | 'NOMINAL_ROLL' | 'RECRUITMENT' | 'APPOINTMENT' | 'PROMOTION' 
  | 'LEAVE' | 'DISCIPLINE' | 'PENSION' | 'TRAINING' | 'PAYROLL' 
  | 'POSTING' | 'POLICY' | 'EVALUATION' | 'ATTENDANCE' | 'WELFARE' 
  | 'COMMITTEE' | 'CORRESPONDENCE' | 'CONFIDENTIAL' | 'REGISTRY_LOGS' | 'INDUSTRIAL_RELATIONS'
  | 'BUR_BUDGET_PLANNING' | 'BUR_PAYMENT_VOUCHERS' | 'BUR_PAYROLL_SALARIES' | 'BUR_STUDENT_FINANCIAL' | 'BUR_ACCOUNTING_BANKING'
  | 'BUR_REVENUE_INCOME' | 'BUR_AUDIT_COMPLIANCE' | 'BUR_PROCUREMENT_SUPPLIER' | 'BUR_FINANCIAL_CORRESPONDENCE' | 'BUR_GRANTS_SCHOLARSHIPS'
  | 'BUR_ASSET_ACCOUNTING' | 'BUR_TAX_REMITTANCES' | 'BUR_INSURANCE_RISK' | 'BUR_FINANCIAL_REPORTS' | 'BUR_ARCHIVED_LEGACY'
  | 'BUDGET' | 'PAYMENT_VOUCHER' | 'PAYMENT_REQUEST' | 'RECEIPT' | 'INVOICE' | 'STUDENT_REFUND' | 'SCHOLARSHIP' | 'SUPPLIER_PAYMENT' | 'FINANCIAL_APPROVAL' | 'EXPENDITURE_REPORT' | 'REVENUE' | 'AUDIT_RECONCILIATION' | 'BURSARY_DOCUMENT';

export interface ERMSUser {
  uid: string;
  email: string;
  displayName: string;
  role: 'SUPER_ADMIN' | 'REGISTRAR' | 'ESTABLISHMENT_OFFICER' | 'STAFF' | 'AUDITOR' | 'BURSAR' | 'BURSARY_OFFICER' | 'ACCOUNTS_OFFICER';
  department?: string;
  isActive: boolean;
  teamId?: string;
  createdAt: string;
}

export interface ERMSFile {
  id: string;
  name: string;
  category: 'ESTABLISHMENT' | 'REGISTRY' | 'BURSARY';
  department?: string;
  fileType: ERMSFileType;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED' | 'ARCHIVED';
  ownerId: string;
  staffId?: string;
  staffName?: string;
  classification?: 'PERMANENT' | 'TEMPORARY' | 'CONFIDENTIAL';
  version?: string;
  parentId?: string;
  versionComment?: string;
  tags: string[];
  metadata?: any;
  amount?: number;
  currency?: string;
  financialYear?: string;
  paymentReference?: string;
  downloadUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StaffRecord {
  id: string;
  staffId: string;
  fullName: string;
  department: string;
  rank: string;
  position: string;
  designation: string;
  dateOfAppointment: string;
  dateOfBirth?: string;
  retirementDate?: string;
  phone: string;
  email: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'RETIRED';
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  timestamp: string;
}

export const ADMIN_EMAILS = ['fidetvonline@gmail.com', 'fidelissibe@gmail.com'];

export function useERMS() {
  const [user, setUser] = useState<ERMSUser | null>(null);
  const [allUsers, setAllUsers] = useState<ERMSUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [files, setFiles] = useState<ERMSFile[]>([]);
  const [staffProfiles, setStaffProfiles] = useState<StaffRecord[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isPasswordRecoveryMode, setIsPasswordRecoveryMode] = useState<boolean>(() => {
    return typeof window !== 'undefined' && window.location.hash.includes('type=recovery');
  });

  // Helper to map data from Supabase to ERMSUser (handles snake_case vs camelCase)
  const mapDataToUser = (data: any): ERMSUser => {
    const email = (data.email || '').toLowerCase();
    
    // Explicitly grant admin rights to requested users
    const isOwnerByEmail = ADMIN_EMAILS.some(e => e.toLowerCase() === email);

    return {
      uid: data.uid,
      email: email,
      displayName: data.displayName || data.display_name || email.split('@')[0] || 'User',
      role: isOwnerByEmail ? 'SUPER_ADMIN' : (data.role || 'STAFF'),
      department: data.department,
      isActive: isOwnerByEmail ? true : (data.isActive !== undefined ? data.isActive : (data.is_active !== undefined ? data.is_active : false)),
      teamId: data.teamId || data.team_id,
      createdAt: data.createdAt || data.created_at || new Date().toISOString()
    };
  };

  const mapDataToFile = (data: any): ERMSFile => ({
    id: data.id,
    name: data.name,
    category: data.category,
    department: data.department,
    fileType: data.fileType || data.file_type,
    status: data.status,
    ownerId: data.ownerId || data.owner_id,
    staffId: data.staffId || data.staff_id,
    staffName: data.staffName || data.staff_name,
    classification: data.classification || data.metadata?.classification,
    version: data.version,
    parentId: data.parentId || data.parent_id,
    versionComment: data.versionComment || data.version_comment,
    tags: data.tags || [],
    metadata: data.metadata,
    downloadUrl: data.downloadUrl || data.download_url,
    createdAt: data.createdAt || data.created_at,
    updatedAt: data.updatedAt || data.updated_at
  });

  const mapDataToStaff = (data: any): StaffRecord => ({
    id: data.id,
    staffId: data.staffId || data.staff_id,
    fullName: data.fullName || data.full_name,
    department: data.department,
    rank: data.rank || data.gradeLevel || data.grade_level,
    position: data.position,
    designation: data.designation,
    dateOfAppointment: data.dateOfAppointment || data.date_of_appointment,
    dateOfBirth: data.dateOfBirth || data.date_of_birth,
    retirementDate: data.retirementDate || data.retirement_date,
    phone: data.phone,
    email: data.email,
    status: data.status,
    createdAt: data.createdAt || data.created_at
  });

  const mapDataToLog = (data: any): AuditLog => ({
    id: data.id,
    userId: data.userId || data.user_id,
    userName: data.userName || data.user_name,
    action: data.action,
    resourceType: data.resourceType || data.resource_type,
    resourceId: data.resourceId || data.resource_id,
    details: data.details,
    timestamp: data.timestamp || data.created_at || new Date().toISOString()
  });

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Auth listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecoveryMode(true);
      }
      if (session) {
        fetchProfile(session.user.id);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (uid: string) => {
    try {
      let { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('uid', uid)
        .single();

      if (error && error.code === 'PGRST116') {
        // Profile doesn't exist by UID, check if pre-registered by email
        const { data: userData } = await supabase.auth.getUser();
        const userEmail = (userData.user?.email || '').toLowerCase();

        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('*')
          .eq('email', userEmail)
          .is('uid', null)
          .maybeSingle();

        if (existingProfile) {
          // Claim existing profile
          const { data: updatedProfile, error: claimError } = await supabase
            .from('profiles')
            .update({ uid })
            .eq('id', existingProfile.id)
            .select()
            .single();
          
          if (!claimError && updatedProfile) {
            data = updatedProfile;
            error = null;
          }
        }

        if (!data) {
          // Still no profile, create new one
          const isOwner = ADMIN_EMAILS.some(e => e.toLowerCase() === userEmail);

          const newProfile = {
            uid,
            email: userEmail,
            display_name: userData.user?.user_metadata?.displayName || userEmail.split('@')[0] || 'New User',
            role: isOwner ? 'SUPER_ADMIN' : 'STAFF',
            is_active: isOwner ? true : false
          };
          
          const { error: insertError } = await supabase.from('profiles').insert([newProfile]);
          if (insertError) {
            console.error('Critical: Failed to sync user profile to DB:', insertError);
          }
          setUser(mapDataToUser(newProfile));
          return;
        }
      }

      if (data) {
        const mappedUser = mapDataToUser(data);
        setUser(mappedUser);

        // Healing logic: If user is admin by email but DB says otherwise, update DB
        const email = (mappedUser.email || '').toLowerCase();
        if (ADMIN_EMAILS.some(e => e.toLowerCase() === email) && (data.role !== 'SUPER_ADMIN' || !data.is_active)) {
          await supabase.from('profiles').update({ role: 'SUPER_ADMIN', is_active: true }).eq('uid', uid);
          // Update local state too
          setUser({ ...mappedUser, role: 'SUPER_ADMIN', isActive: true });
        }

        if (mappedUser.role === 'SUPER_ADMIN' || mappedUser.role === 'AUDITOR' || mappedUser.role === 'ESTABLISHMENT_OFFICER') {
          // These are handled by useEffects now
        }
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch all profiles for search and management purposes
  const fetchAllUsers = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (data) setAllUsers(data.map(mapDataToUser));
  };

  const activateUser = async (uid: string, status: boolean) => {
    if (user?.role !== 'SUPER_ADMIN') return;
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: status })
      .eq('uid', uid);
    
    if (!error) {
      fetchAllUsers();
      await supabase.from('audit_logs').insert([{
        user_id: user.uid,
        user_name: user.displayName,
        action: 'USER_ACTIVATION',
        resource_type: 'PROFILE',
        resource_id: uid,
        details: `${status ? 'Activated' : 'Deactivated'} user account`,
        timestamp: new Date().toISOString()
      }]);
    }
  };

  const updateUserRole = async (uid: string, role: ERMSUser['role']) => {
    if (user?.role !== 'SUPER_ADMIN') return;
    const { error } = await supabase
      .from('profiles')
      .update({ role })
      .eq('uid', uid);
    
    if (!error) {
      fetchAllUsers();
      await supabase.from('audit_logs').insert([{
        user_id: user.uid,
        user_name: user.displayName,
        action: 'USER_ROLE_UPDATE',
        resource_type: 'PROFILE',
        resource_id: uid,
        details: `Updated user role to ${role}`,
        timestamp: new Date().toISOString()
      }]);
    }
  };

  const updateUserTeam = async (uid: string, teamId: string) => {
    if (user?.role !== 'SUPER_ADMIN' && user?.role !== 'ESTABLISHMENT_OFFICER') return;
    const { error } = await supabase
      .from('profiles')
      .update({ team_id: teamId })
      .eq('uid', uid);
    
    if (!error) {
      fetchAllUsers();
      await supabase.from('audit_logs').insert([{
        user_id: user.uid,
        user_name: user.displayName,
        action: 'USER_TEAM_UPDATE',
        resource_type: 'PROFILE',
        resource_id: uid,
        details: `Assigned user to unit: ${teamId}`,
        timestamp: new Date().toISOString()
      }]);
    }
  };

  const updateUserDepartment = async (uid: string, department: ERMSUser['department']) => {
    if (user?.role !== 'SUPER_ADMIN') return;
    const { error } = await supabase
      .from('profiles')
      .update({ department })
      .eq('uid', uid);
    
    if (!error) {
      fetchAllUsers();
      await supabase.from('audit_logs').insert([{
        user_id: user.uid,
        user_name: user.displayName,
        action: 'USER_DEPARTMENT_UPDATE',
        resource_type: 'PROFILE',
        resource_id: uid,
        details: `Assigned user to department: ${department}`,
        timestamp: new Date().toISOString()
      }]);
    }
  };

  const preRegisterUser = async (data: { email: string, displayName: string, role: ERMSUser['role'], department?: ERMSUser['department'] }) => {
    if (!user || user.role !== 'SUPER_ADMIN') throw new Error('Unauthorized');
    
    const { error } = await supabase.from('profiles').insert([{
      email: data.email.toLowerCase(),
      display_name: data.displayName,
      role: data.role,
      department: data.department,
      is_active: true
    }]);

    if (error) {
      if (error.code === '23505') throw new Error('A profile with this email already exists.');
      throw error;
    }

    fetchAllUsers();
    
    await supabase.from('audit_logs').insert([{
      user_id: user.uid,
      user_name: user.displayName,
      action: 'USER_PRE_REGISTRATION',
      resource_type: 'PROFILE',
      resource_id: data.email,
      details: `Pre-registered user: ${data.displayName} (${data.email}) as ${data.role}`,
      timestamp: new Date().toISOString()
    }]);
  };

  const deleteUser = async (uidOrEmail: string) => {
    if (!user || user.role !== 'SUPER_ADMIN') throw new Error('Unauthorized: Requires Super Admin privileges');
    
    // Find target user to get details for audit and file cleanup
    const target = allUsers.find(u => (u.uid && u.uid === uidOrEmail) || u.email.toLowerCase() === uidOrEmail.toLowerCase());
    const emailToLog = target?.email || uidOrEmail;

    // Delete associated files owned by this user
    if (target?.uid) {
      await supabase.from('files').delete().eq('owner_id', target.uid);
    }

    let deleteQuery = supabase.from('profiles').delete();
    if (target?.uid) {
      deleteQuery = deleteQuery.eq('uid', target.uid);
    } else {
      deleteQuery = deleteQuery.eq('email', emailToLog.toLowerCase());
    }

    const { error } = await deleteQuery;
    if (error) {
      console.error('Supabase Delete Error:', error);
      throw new Error(`Database error deleting user: ${error.message}`);
    }

    await supabase.from('audit_logs').insert([{
      user_id: user.uid,
      user_name: user.displayName,
      action: 'USER_DELETION',
      resource_type: 'PROFILE',
      resource_id: emailToLog,
      details: `Permanently removed user account: ${emailToLog}`,
      timestamp: new Date().toISOString()
    }]);

    fetchAllUsers();
  };

  const deleteMultipleUsers = async (idsOrEmails: string[]) => {
    if (!user || user.role !== 'SUPER_ADMIN') throw new Error('Unauthorized');
    for (const item of idsOrEmails) {
      await deleteUser(item);
    }
  };

  const adminResetPassword = async (targetEmail: string, newPassword?: string): Promise<{ success: boolean; method: 'DIRECT' | 'EMAIL'; message: string }> => {
    if (!user || user.role !== 'SUPER_ADMIN') {
      throw new Error('Unauthorized: Only Super Administrators can reset user passwords.');
    }

    const cleanEmail = targetEmail.trim().toLowerCase();

    // Direct password update via Supabase RPC if newPassword is provided
    if (newPassword && newPassword.trim().length >= 6) {
      try {
        const { data, error } = await supabase.rpc('admin_reset_user_password', {
          target_email: cleanEmail,
          new_password: newPassword.trim()
        });

        if (!error && data === true) {
          await supabase.from('audit_logs').insert([{
            user_id: user.uid,
            user_name: user.displayName,
            action: 'ADMIN_PASSWORD_RESET_DIRECT',
            resource_type: 'USER_AUTH',
            resource_id: cleanEmail,
            details: `Direct password reset applied for user: ${cleanEmail}`,
            timestamp: new Date().toISOString()
          }]);

          return {
            success: true,
            method: 'DIRECT',
            message: `Password for ${cleanEmail} has been directly updated in the database.`
          };
        }
        if (error) {
          console.warn('Direct RPC password reset returned error, falling back to email reset link:', error);
        }
      } catch (rpcErr) {
        console.warn('Direct RPC execution failed:', rpcErr);
      }
    }

    // Fallback or explicit email reset link
    const redirectUrl = typeof window !== 'undefined' ? `${window.location.origin}/#reset-password` : undefined;
    const { error: emailErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: redirectUrl
    });

    if (emailErr) {
      throw new Error(`Failed to send password recovery email: ${emailErr.message}`);
    }

    await supabase.from('audit_logs').insert([{
      user_id: user.uid,
      user_name: user.displayName,
      action: 'ADMIN_PASSWORD_RESET_LINK',
      resource_type: 'USER_AUTH',
      resource_id: cleanEmail,
      details: `Password recovery reset link dispatched to: ${cleanEmail}`,
      timestamp: new Date().toISOString()
    }]);

    return {
      success: true,
      method: 'EMAIL',
      message: `Password recovery reset email successfully dispatched to ${cleanEmail}.`
    };
  };

  const sendPasswordResetEmail = async (email: string) => {
    const redirectUrl = typeof window !== 'undefined' ? `${window.location.origin}/#reset-password` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: redirectUrl
    });
    if (error) throw error;
  };

  const updateUserPassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;

    if (user) {
      await supabase.from('audit_logs').insert([{
        user_id: user.uid,
        user_name: user.displayName,
        action: 'PASSWORD_UPDATE',
        resource_type: 'USER_AUTH',
        resource_id: user.uid,
        details: 'User successfully updated their password.',
        timestamp: new Date().toISOString()
      }]);
    }
  };

  const fetchFiles = async () => {
    if (!user) return;
    
    let queryBuilder = supabase
      .from('files')
      .select('*')
      .order('created_at', { ascending: false });

    const userDept = (user.department || user.teamId || '').toUpperCase();

    if (user.role === 'SUPER_ADMIN' || user.role === 'AUDITOR') {
      // Super admin and auditor have universal/audit access
    } else if (user.role === 'REGISTRAR' || userDept === 'REGISTRY') {
      queryBuilder = queryBuilder.eq('category', 'REGISTRY');
    } else if (user.role === 'ESTABLISHMENT_OFFICER' || userDept === 'ESTABLISHMENT') {
      queryBuilder = queryBuilder.eq('category', 'ESTABLISHMENT');
    } else if (user.role === 'BURSAR' || user.role === 'BURSARY_OFFICER' || user.role === 'ACCOUNTS_OFFICER' || userDept === 'BURSARY') {
      queryBuilder = queryBuilder.eq('category', 'BURSARY');
    } else {
      queryBuilder = queryBuilder.eq('owner_id', user.uid);
    }

    const { data, error } = await queryBuilder;
    if (error) {
      console.error('Error fetching files:', error);
    }
    if (data) setFiles(data.map(mapDataToFile));
  };

  // Sync Files
  useEffect(() => {
    if (!user && !loading) {
      setFiles([]);
      return;
    }
    
    if (!user) return;

    // Subscribe to changes
    const channel = supabase
      .channel('files_changes')
      .on('postgres_changes', { event: '*', table: 'files', schema: 'public' }, () => {
        fetchFiles();
      })
      .subscribe();

    fetchFiles();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.uid, user?.role, loading]);

  // Sync Staff Profiles
  useEffect(() => {
    // Only clear if we are definitively logged out and finished loading
    if (!user && !loading) {
      setStaffProfiles([]);
      return;
    }

    // Only fetch if authenticated and authorized
    if (user && (user.role === 'SUPER_ADMIN' || user.role === 'ESTABLISHMENT_OFFICER' || user.role === 'AUDITOR' || user.role === 'REGISTRAR')) {
      // If we already have profiles, don't clear them, just refresh in background
      fetchStaffProfiles();
    }
  }, [user?.uid, user?.role, loading]);

  // Sync All Users
  useEffect(() => {
    if (!user && !loading) {
      setAllUsers([]);
      return;
    }

    if (user && (user.role === 'SUPER_ADMIN' || user.role === 'AUDITOR')) {
      fetchAllUsers();
    }
  }, [user?.uid, user?.role, loading]);

  const fetchStaffProfiles = async () => {
    if (!user) return;
    
    // Only set loading true if we don't have data yet to prevent flickering on refreshes
    if (staffProfiles.length === 0) setLoadingStaff(true);
    
    try {
      const { data, error } = await supabase.from('staff_profiles').select('*').order('full_name', { ascending: true });
      if (error) {
        console.error('Error fetching staff profiles:', error);
      } else if (data) {
        setStaffProfiles(data.map(mapDataToStaff));
      }
    } finally {
      setLoadingStaff(false);
    }
  };

  const createStaffProfile = async (profile: Partial<StaffRecord>) => {
    if (!user) throw new Error('Not authenticated');
    if (user.role !== 'ESTABLISHMENT_OFFICER' && user.role !== 'SUPER_ADMIN') {
      throw new Error('Insufficient permissions: Requires Establishment Officer or Super Admin role');
    }

    if (!profile.staffId) throw new Error('Staff ID is required');

    // Retirement Date Calculation: 35 years from appointment OR 65 years from DOB
    let retirementDate: string | null = null;
    if (profile.dateOfAppointment) {
      const tenureRetirement = new Date(profile.dateOfAppointment);
      tenureRetirement.setFullYear(tenureRetirement.getFullYear() + 35);
      
      let finalRetirement = tenureRetirement;
      
      if (profile.dateOfBirth) {
        const ageRetirement = new Date(profile.dateOfBirth);
        ageRetirement.setFullYear(ageRetirement.getFullYear() + 65);
        if (ageRetirement < tenureRetirement) {
          finalRetirement = ageRetirement;
        }
      }
      retirementDate = finalRetirement.toISOString().split('T')[0];
    }
    
    // Check if staff ID already exists
    const { data: existingStaff } = await supabase
      .from('staff_profiles')
      .select('staff_id')
      .eq('staff_id', profile.staffId)
      .maybeSingle();

    if (existingStaff) {
      throw new Error(`Staff record with ID "${profile.staffId}" already exists in the system.`);
    }
    
    // Map camelCase to snake_case for Postgres
    const insertData = {
      staff_id: profile.staffId,
      full_name: profile.fullName,
      department: profile.department,
      rank: profile.rank,
      position: profile.position,
      designation: profile.designation,
      date_of_appointment: profile.dateOfAppointment,
      date_of_birth: profile.dateOfBirth,
      retirement_date: retirementDate,
      phone: profile.phone,
      email: profile.email,
      status: profile.status
    };

    const { data: newStaff, error } = await supabase
      .from('staff_profiles')
      .insert([insertData])
      .select()
      .single();

    if (error) {
      console.error('Supabase Ingest Error:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    fetchStaffProfiles();

    await supabase.from('audit_logs').insert([{
      user_id: user.uid,
      user_name: user.displayName,
      action: 'STAFF_RECORD_CREATION',
      resource_type: 'STAFF',
      resource_id: newStaff.id,
      details: `Created profile for ${profile.fullName} (${profile.staffId})`,
      timestamp: new Date().toISOString()
    }]);

    return mapDataToStaff(newStaff);
  };

  const deleteStaffProfile = async (id: string) => {
    if (!user) throw new Error('Not authenticated');
    if (user.role !== 'SUPER_ADMIN') {
      throw new Error('Insufficient permissions: Requires Super Admin role');
    }

    const profileToDelete = staffProfiles.find(s => s.id === id);
    if (!profileToDelete) throw new Error('Staff profile not found');

    const { error } = await supabase
      .from('staff_profiles')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Supabase Delete Error:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    fetchStaffProfiles();

    await supabase.from('audit_logs').insert([{
      user_id: user.uid,
      user_name: user.displayName,
      action: 'STAFF_RECORD_DELETION',
      resource_type: 'STAFF',
      resource_id: id,
      details: `Permanently deleted record for ${profileToDelete.fullName} (${profileToDelete.staffId})`,
      timestamp: new Date().toISOString()
    }]);
  };

  // Sync Global Audit Logs
  useEffect(() => {
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'AUDITOR')) {
      setLogs([]);
      return;
    }

    const fetchLogs = async () => {
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false }) // Use created_at if timestamp fails, or vice versa
        .limit(50);
      
      if (data) {
        setLogs(data.map(mapDataToLog));
      } else {
        // Fallback for timestamp column
        const { data: logData } = await supabase
          .from('audit_logs')
          .select('*')
          .order('timestamp', { ascending: false })
          .limit(50);
        if (logData) setLogs(logData.map(mapDataToLog));
      }
    };

    const channel = supabase
      .channel('audit_logs_changes')
      .on('postgres_changes', { event: '*', table: 'audit_logs', schema: 'public' }, () => {
        fetchLogs();
      })
      .subscribe();

    fetchLogs();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signup = async (email: string, password: string, displayName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { displayName }
      }
    });
    if (error) throw error;
    return data;
  };

  const logout = () => supabase.auth.signOut();

  const uploadFile = async (data: Partial<ERMSFile>) => {
    if (!user) return;
    
    // Determine versioning
    let nextVersion = data.version || 'v1';
    let parentId = data.parentId;
    
    if (parentId) {
      // Find existing versions to increment
      const { data: existingFiles } = await supabase
        .from('files')
        .select('version')
        .eq('parent_id', parentId)
        .order('created_at', { ascending: false });
      
      if (existingFiles && existingFiles.length > 0) {
        const lastVersion = existingFiles[0].version;
        if (lastVersion && lastVersion.startsWith('v')) {
          const vNum = parseInt(lastVersion.substring(1));
          if (!isNaN(vNum)) {
            nextVersion = `v${vNum + 1}`;
          }
        }
      }
    }

    // Map to snake_case for Postgres
    const insertData = {
      name: data.name,
      category: data.category,
      department: user.department || data.department,
      file_type: data.fileType,
      status: 'PENDING',
      owner_id: user.uid,
      staff_id: data.staffId?.trim(),
      staff_name: data.staffName,
      version: nextVersion,
      parent_id: parentId,
      version_comment: data.versionComment,
      classification: data.classification || 'PERMANENT',
      tags: data.tags || [],
      metadata: { 
        ...(data.metadata || {}), 
        staffId: data.staffId,
        staffName: data.staffName,
        classification: data.classification
      },
      download_url: data.downloadUrl
    };

    const { data: newFile, error } = await supabase
      .from('files')
      .insert([insertData])
      .select()
      .single();

    if (error) {
      console.error('File Upload Error:', error);
      if (error.code === '23503') {
        throw new Error('Upload Failed: Access Denied. Your user profile could not be verified in the database records. Please try logging out and logging back in, or contact your administrator.');
      }
      throw error;
    }

    if (newFile) {
      // If this was the first file of a group, update its parent_id to itself
      if (!parentId) {
        await supabase.from('files').update({ parent_id: newFile.id }).eq('id', newFile.id);
      }

      // Audit log for the file upload
      await supabase.from('audit_logs').insert([{
        user_id: user.uid,
        user_name: user.displayName,
        action: parentId ? 'FILE_VERSION_UPLOAD' : 'FILE_UPLOAD',
        resource_type: 'FILE',
        resource_id: newFile.id,
        details: `${parentId ? 'Uploaded new version' : 'Uploaded resource'}: ${data.name || 'Unnamed File'} (${nextVersion})`,
        timestamp: new Date().toISOString()
      }]);

      await fetchFiles();
    }
  };

  const updateFileStatus = async (fileId: string, status: ERMSFile['status']) => {
    if (!user) return;
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'ESTABLISHMENT_OFFICER' && user.role !== 'REGISTRAR') {
      throw new Error("Insufficient permissions: Only Super Admin, Establishment Officer, and Registrar can update file status.");
    }
    const { error } = await supabase
      .from('files')
      .update({
        status
      })
      .eq('id', fileId);

    if (error) throw error;

    await fetchFiles();

    await supabase.from('audit_logs').insert([{
      user_id: user.uid,
      user_name: user.displayName,
      action: 'FILE_STATUS_UPDATE',
      resource_type: 'FILE',
      resource_id: fileId,
      details: `Updated status to ${status}`,
      timestamp: new Date().toISOString()
    }]);
  };

  return { 
    user, 
    allUsers,
    loading, 
    files, 
    staffProfiles,
    loadingStaff,
    logs, 
    login, 
    signup,
    logout, 
    uploadFile, 
    updateFileStatus,
    activateUser,
    updateUserRole,
    updateUserTeam,
    updateUserDepartment,
    preRegisterUser,
    createStaffProfile,
    deleteStaffProfile,
    deleteUser,
    deleteMultipleUsers,
    adminResetPassword,
    sendPasswordResetEmail,
    updateUserPassword,
    isPasswordRecoveryMode,
    setIsPasswordRecoveryMode,
    fetchStaffProfiles
  };
}
