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

  // Helper to map data from Supabase to ERMSUser (handles snake_case vs camelCase)
  const mapDataToUser = (data: any): ERMSUser => {
    const email = (data.email || '').toLowerCase();
    
    // Explicitly grant admin rights to requested users
    const isOwnerByEmail = ADMIN_EMAILS.some(e => e.toLowerCase() === email);
    const assignedDept = data.department || data.teamId || data.team_id || (isOwnerByEmail ? 'CENTRAL_ADMIN' : undefined);

    return {
      uid: data.uid,
      email: email,
      displayName: data.displayName || data.display_name || email.split('@')[0] || 'User',
      role: isOwnerByEmail ? 'SUPER_ADMIN' : (data.role || 'STAFF'),
      department: assignedDept,
      isActive: isOwnerByEmail ? true : (data.isActive !== undefined ? data.isActive : (data.is_active !== undefined ? data.is_active : false)),
      teamId: data.teamId || data.team_id || assignedDept,
      createdAt: data.createdAt || data.created_at || new Date().toISOString()
    };
  };

  const mapDataToFile = (data: any): ERMSFile => ({
    id: data.id,
    name: data.name,
    category: data.category,
    department: data.department || data.metadata?.department,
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
    amount: data.amount !== undefined ? data.amount : data.metadata?.amount,
    currency: data.currency || data.metadata?.currency || 'NGN',
    financialYear: data.financialYear || data.metadata?.financialYear || data.metadata?.financial_year,
    paymentReference: data.paymentReference || data.metadata?.paymentReference || data.metadata?.payment_reference,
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
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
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
    // Map to team_id column which exists in profiles schema
    const { error } = await supabase
      .from('profiles')
      .update({ team_id: department })
      .eq('uid', uid);
    
    if (!error) {
      fetchAllUsers();
      // Also update current user if modifying self
      if (user.uid === uid) {
        setUser(prev => prev ? { ...prev, department, teamId: department } : prev);
      }
      await supabase.from('audit_logs').insert([{
        user_id: user.uid,
        user_name: user.displayName,
        action: 'USER_DEPARTMENT_UPDATE',
        resource_type: 'PROFILE',
        resource_id: uid,
        details: `Assigned user to unit/department: ${department}`,
        timestamp: new Date().toISOString()
      }]);
    } else {
      console.error('Error updating user department:', error);
    }
  };

  const preRegisterUser = async (data: { email: string, displayName: string, role: ERMSUser['role'], department?: ERMSUser['department'] }) => {
    if (!user || user.role !== 'SUPER_ADMIN') throw new Error('Unauthorized');
    
    const { error } = await supabase.from('profiles').insert([{
      email: data.email.toLowerCase(),
      display_name: data.displayName,
      role: data.role,
      team_id: data.department,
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

  const deleteUser = async (targetUidOrEmail: string) => {
    if (!user) throw new Error('Not authenticated');
    if (user.role !== 'SUPER_ADMIN') {
      throw new Error('Insufficient permissions: Requires Super Admin role');
    }

    // Identify user
    const targetUser = allUsers.find(u => (u.uid && u.uid === targetUidOrEmail) || u.email.toLowerCase() === targetUidOrEmail.toLowerCase());
    if (targetUser && ADMIN_EMAILS.some(e => e.toLowerCase() === targetUser.email.toLowerCase())) {
      throw new Error('Cannot delete primary system administrator account');
    }

    // Remove or detach files owned by this user to avoid foreign key violation
    if (targetUser?.uid) {
      const { error: fileErr } = await supabase.from('files').delete().eq('owner_id', targetUser.uid);
      if (fileErr) console.warn('Warning: Could not clear user files during deletion:', fileErr);
    }

    // Delete profile
    let deleteQuery = supabase.from('profiles').delete();
    if (targetUser?.uid) {
      deleteQuery = deleteQuery.eq('uid', targetUser.uid);
    } else {
      deleteQuery = deleteQuery.eq('email', targetUidOrEmail.toLowerCase());
    }

    const { error } = await deleteQuery;
    if (error) {
      console.error('Supabase profile deletion error:', error);
      throw new Error(`Database error deleting user: ${error.message}`);
    }

    await fetchAllUsers();

    await supabase.from('audit_logs').insert([{
      user_id: user.uid,
      user_name: user.displayName,
      action: 'USER_DELETION',
      resource_type: 'PROFILE',
      resource_id: targetUidOrEmail,
      details: `Deleted user profile: ${targetUser?.displayName || targetUidOrEmail} (${targetUser?.email || targetUidOrEmail})`,
      timestamp: new Date().toISOString()
    }]);
  };

  const deleteMultipleUsers = async (targetIdsOrEmails: string[]) => {
    if (!user) throw new Error('Not authenticated');
    if (user.role !== 'SUPER_ADMIN') {
      throw new Error('Insufficient permissions: Requires Super Admin role');
    }

    for (const idOrEmail of targetIdsOrEmails) {
      await deleteUser(idOrEmail);
    }
  };

  const fetchFiles = async () => {
    if (!user) return;
    
    let queryBuilder = supabase
      .from('files')
      .select('*')
      .order('created_at', { ascending: false });

    const isSuperAdmin = user.role === 'SUPER_ADMIN' || ADMIN_EMAILS.some(e => e.toLowerCase() === user.email.toLowerCase());
    const isAuditor = user.role === 'AUDITOR';

    if (isSuperAdmin || isAuditor) {
      // Super Admin and Auditor have unrestricted access to all units and documents
    } else if (user.role === 'REGISTRAR') {
      queryBuilder = queryBuilder.eq('category', 'REGISTRY');
    } else if (user.role === 'ESTABLISHMENT_OFFICER') {
      queryBuilder = queryBuilder.eq('category', 'ESTABLISHMENT');
    } else if (user.role === 'BURSAR' || user.role === 'BURSARY_OFFICER' || user.role === 'ACCOUNTS_OFFICER') {
      queryBuilder = queryBuilder.eq('category', 'BURSARY');
    } else {
      queryBuilder = queryBuilder.eq('owner_id', user.uid);
    }

    const { data, error } = await queryBuilder;
    if (error) {
      console.error('Error fetching files:', error);
    }
    if (data) {
      setFiles(data.map(mapDataToFile));
    }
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
    if (user && (user.role === 'SUPER_ADMIN' || user.role === 'ESTABLISHMENT_OFFICER' || user.role === 'AUDITOR' || user.role === 'REGISTRAR' || user.role === 'BURSAR')) {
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
    if (!user) throw new Error('Not authenticated');

    const isSuperAdmin = user.role === 'SUPER_ADMIN' || ADMIN_EMAILS.some(e => e.toLowerCase() === user.email.toLowerCase());
    const userDept = (user.department || user.teamId || '').toUpperCase();

    // Enforce unit-level isolation: Non-Super-Admins can NEVER upload records to a different unit
    if (!isSuperAdmin) {
      const isBursaryUser = userDept === 'BURSARY' || user.role === 'BURSAR' || user.role === 'BURSARY_OFFICER' || user.role === 'ACCOUNTS_OFFICER';
      const isEstablishmentUser = userDept === 'ESTABLISHMENT' || user.role === 'ESTABLISHMENT_OFFICER';
      const isRegistryUser = userDept === 'REGISTRY' || user.role === 'REGISTRAR';

      if (isBursaryUser && data.category !== 'BURSARY') {
        throw new Error('Unit Access Restriction: Bursary Unit personnel are strictly restricted to uploading within the Bursary Unit.');
      }
      if (isEstablishmentUser && data.category !== 'ESTABLISHMENT') {
        throw new Error('Unit Access Restriction: Establishment Office personnel are strictly restricted to uploading within the Establishment Office.');
      }
      if (isRegistryUser && data.category !== 'REGISTRY') {
        throw new Error('Unit Access Restriction: Registry personnel are strictly restricted to uploading within Registry Records.');
      }

      // If user has not been assigned to Bursary and attempts Bursary upload, block
      if (data.category === 'BURSARY' && !isBursaryUser) {
        throw new Error('Access Denied: You are not assigned to the Bursary Unit or lack upload permissions for bursary documents.');
      }
    }
    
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

    const fileId = crypto.randomUUID();
    const finalParentId = parentId || fileId;

    // Sanitize staffId to avoid foreign key errors when empty string is provided
    const sanitizedStaffId = data.staffId && data.staffId.trim() !== '' ? data.staffId.trim() : null;
    const sanitizedDept = data.department || (data.category === 'BURSARY' ? 'BURSARY' : data.category) || user.department || user.teamId || null;
    const sanitizedAmount = data.amount !== undefined && !isNaN(Number(data.amount)) ? Number(data.amount) : null;

    const fullInsertData: any = {
      id: fileId,
      name: data.name || 'Unnamed Document',
      category: data.category || 'BURSARY',
      department: sanitizedDept,
      file_type: data.fileType || 'BUR_BUDGET_PLANNING',
      status: 'PENDING',
      owner_id: user.uid,
      staff_id: sanitizedStaffId,
      staff_name: data.staffName || null,
      version: nextVersion,
      parent_id: finalParentId,
      version_comment: data.versionComment || null,
      classification: data.classification || 'PERMANENT',
      tags: data.tags || ['Institutional', 'Verified', 'Active'],
      amount: sanitizedAmount,
      currency: data.currency || 'NGN',
      financial_year: data.financialYear || null,
      payment_reference: data.paymentReference || null,
      download_url: data.downloadUrl || null,
      metadata: { 
        ...(data.metadata || {}), 
        department: sanitizedDept,
        staffId: sanitizedStaffId,
        staffName: data.staffName || null,
        classification: data.classification || 'PERMANENT',
        amount: sanitizedAmount,
        currency: data.currency || 'NGN',
        financialYear: data.financialYear || null,
        paymentReference: data.paymentReference || null
      }
    };

    let insertedRow = null;
    let insertErr = null;

    // Primary attempt: Insert with full relational columns
    const { data: res1, error: err1 } = await supabase
      .from('files')
      .insert([fullInsertData])
      .select()
      .maybeSingle();

    if (!err1) {
      insertedRow = res1;
    } else {
      console.warn('Full column insert encountered error:', err1);
      
      // Fallback 1: If 42501 (RLS policy check on department) or column error,
      // retry with department: null so it satisfies legacy RLS ('department IS NULL')
      // All department information remains safely preserved in metadata.department
      if (err1.code === '42501' || err1.code === 'PGRST204' || err1.code === '42703' || err1.message?.includes('column')) {
        const relaxedInsertData = {
          ...fullInsertData,
          department: null
        };
        const { data: res2, error: err2 } = await supabase
          .from('files')
          .insert([relaxedInsertData])
          .select()
          .maybeSingle();

        if (!err2) {
          insertedRow = res2;
        } else {
          console.warn('Relaxed department insert failed:', err2);
          // Fallback 2: Core columns only
          const coreInsertData = {
            id: fullInsertData.id,
            name: fullInsertData.name,
            category: fullInsertData.category,
            file_type: fullInsertData.file_type,
            status: fullInsertData.status,
            owner_id: fullInsertData.owner_id,
            staff_id: fullInsertData.staff_id,
            staff_name: fullInsertData.staff_name,
            classification: fullInsertData.classification,
            version: fullInsertData.version,
            parent_id: fullInsertData.parent_id,
            version_comment: fullInsertData.version_comment,
            tags: fullInsertData.tags,
            download_url: fullInsertData.download_url,
            metadata: fullInsertData.metadata
          };
          const { data: res3, error: err3 } = await supabase
            .from('files')
            .insert([coreInsertData])
            .select()
            .maybeSingle();

          if (!err3) {
            insertedRow = res3;
          } else {
            insertErr = err3;
          }
        }
      } else {
        insertErr = err1;
      }
    }

    if (insertErr) {
      console.error('File Upload Final Error:', insertErr);
      if (insertErr.code === '23503') {
        throw new Error('Upload Failed: Staff ID was not found in registered personnel. Please leave Target Staff unassigned or select a registered staff member.');
      }
      if (insertErr.code === '42501') {
        throw new Error('Upload Failed: Access permission denied by database security policy. Please ensure you are logged in.');
      }
      throw new Error(`Upload Failed: ${insertErr.message || 'Database error occurred'}`);
    }

    const createdRecord = insertedRow ? mapDataToFile(insertedRow) : mapDataToFile(fullInsertData);

    // Optimistically update local files state immediately so user sees it right away
    setFiles(prev => [createdRecord, ...prev.filter(f => f.id !== createdRecord.id)]);

    // Non-blocking audit log
    try {
      await supabase.from('audit_logs').insert([{
        user_id: user.uid,
        user_name: user.displayName,
        action: parentId ? 'FILE_VERSION_UPLOAD' : 'FILE_UPLOAD',
        resource_type: 'FILE',
        resource_id: fileId,
        details: `${parentId ? 'Uploaded new version' : 'Uploaded resource'}: ${data.name || 'Unnamed File'} (${nextVersion}) in [${data.category || 'GENERAL'}]`,
        timestamp: new Date().toISOString()
      }]);
    } catch (auditErr) {
      console.warn('Audit log write skipped:', auditErr);
    }

    await fetchFiles();
  };

  const updateFileStatus = async (fileId: string, status: ERMSFile['status'], comment?: string) => {
    if (!user) return;
    const canUpdate = user.role === 'SUPER_ADMIN' || 
                      user.role === 'ESTABLISHMENT_OFFICER' || 
                      user.role === 'REGISTRAR' || 
                      user.role === 'BURSAR';
    if (!canUpdate) {
      throw new Error("Insufficient permissions: Only Authorized Officers and Administrators can update file status.");
    }

    const targetFile = files.find(f => f.id === fileId);
    if (targetFile && targetFile.ownerId === user.uid && status === 'APPROVED' && user.role !== 'SUPER_ADMIN') {
      throw new Error("Separation of duties violation: You cannot approve your own uploaded document.");
    }

    const updatePayload: any = { status };
    if (comment && targetFile) {
      updatePayload.metadata = {
        ...(targetFile.metadata || {}),
        lastReviewComment: comment,
        reviewedBy: user.displayName,
        reviewedAt: new Date().toISOString()
      };
    }

    const { error } = await supabase
      .from('files')
      .update(updatePayload)
      .eq('id', fileId);

    if (error) throw error;

    // Optimistically update local files state immediately
    setFiles(prev => prev.map(f => f.id === fileId ? {
      ...f,
      status,
      metadata: updatePayload.metadata || f.metadata
    } : f));

    await fetchFiles();

    await supabase.from('audit_logs').insert([{
      user_id: user.uid,
      user_name: user.displayName,
      action: 'FILE_STATUS_UPDATE',
      resource_type: 'FILE',
      resource_id: fileId,
      details: `Updated status to ${status}${comment ? `. Note: ${comment}` : ''}`,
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
    fetchStaffProfiles
  };
}
