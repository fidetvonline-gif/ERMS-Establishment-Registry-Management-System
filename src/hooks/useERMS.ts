import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabase';

export type ERMSFileType = 
  | 'PERSONNEL' | 'NOMINAL_ROLL' | 'RECRUITMENT' | 'APPOINTMENT' | 'PROMOTION' 
  | 'LEAVE' | 'DISCIPLINE' | 'PENSION' | 'TRAINING' | 'PAYROLL' 
  | 'POSTING' | 'POLICY' | 'EVALUATION' | 'ATTENDANCE' | 'WELFARE' 
  | 'COMMITTEE' | 'CORRESPONDENCE' | 'CONFIDENTIAL' | 'REGISTRY_LOGS' | 'INDUSTRIAL_RELATIONS';

export interface ERMSUser {
  uid: string;
  email: string;
  displayName: string;
  role: 'SUPER_ADMIN' | 'REGISTRAR' | 'ESTABLISHMENT_OFFICER' | 'STAFF' | 'AUDITOR';
  isActive: boolean;
  teamId?: string;
  createdAt: string;
}

export interface ERMSFile {
  id: string;
  name: string;
  category: 'ESTABLISHMENT' | 'REGISTRY';
  fileType: ERMSFileType;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ARCHIVED';
  ownerId: string;
  staffId?: string;
  staffName?: string;
  classification?: 'PERMANENT' | 'TEMPORARY' | 'CONFIDENTIAL';
  version?: string;
  tags: string[];
  metadata?: any;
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
  const [files, setFiles] = useState<ERMSFile[]>([]);
  const [staffProfiles, setStaffProfiles] = useState<StaffRecord[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);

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
      isActive: isOwnerByEmail ? true : (data.isActive !== undefined ? data.isActive : (data.is_active !== undefined ? data.is_active : false)),
      teamId: data.teamId || data.team_id,
      createdAt: data.createdAt || data.created_at || new Date().toISOString()
    };
  };

  const mapDataToFile = (data: any): ERMSFile => ({
    id: data.id,
    name: data.name,
    category: data.category,
    fileType: data.fileType || data.file_type,
    status: data.status,
    ownerId: data.ownerId || data.owner_id,
    staffId: data.staffId || data.staff_id,
    staffName: data.staffName || data.staff_name,
    classification: data.classification,
    version: data.version,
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
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('uid', uid)
        .single();

      if (error && error.code === 'PGRST116') {
        // Profile doesn't exist, create it (default to STAFF)
        const { data: userData } = await supabase.auth.getUser();
        const userEmail = (userData.user?.email || '').toLowerCase();
        const isOwner = ADMIN_EMAILS.some(e => e.toLowerCase() === userEmail);

        const newProfile = {
          uid,
          email: userEmail,
          display_name: userData.user?.user_metadata?.displayName || userEmail.split('@')[0] || 'New User',
          role: isOwner ? 'SUPER_ADMIN' : 'STAFF',
          is_active: isOwner ? true : false,
          created_at: new Date().toISOString()
        };
        
        await supabase.from('profiles').insert([newProfile]);
        setUser(mapDataToUser(newProfile));
      } else if (data) {
        const mappedUser = mapDataToUser(data);
        setUser(mappedUser);

        // Healing logic: If user is admin by email but DB says otherwise, update DB
        const email = (mappedUser.email || '').toLowerCase();
        if (ADMIN_EMAILS.some(e => e.toLowerCase() === email) && (data.role !== 'SUPER_ADMIN' || !data.is_active)) {
          await supabase.from('profiles').update({ role: 'SUPER_ADMIN', is_active: true }).eq('uid', uid);
          // Update local state too
          setUser({ ...mappedUser, role: 'SUPER_ADMIN', isActive: true });
        }

        // Use the mapped role for conditional fetches to ensure admins by email can fetch data
        const userRole = mappedUser.role;
        if (userRole === 'SUPER_ADMIN' || userRole === 'AUDITOR' || userRole === 'ESTABLISHMENT_OFFICER') {
          fetchAllUsers();
          fetchStaffProfiles();
        }
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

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

  // Sync Files
  useEffect(() => {
    if (!user) {
      setFiles([]);
      return;
    }

    let queryBuilder = supabase
      .from('files')
      .select('*')
      .order('created_at', { ascending: false });

    if (user.role === 'REGISTRAR') {
      queryBuilder = queryBuilder.eq('category', 'REGISTRY');
    } else if (user.role === 'ESTABLISHMENT_OFFICER') {
      queryBuilder = queryBuilder.eq('category', 'ESTABLISHMENT');
    } else if (user.role !== 'SUPER_ADMIN' && user.role !== 'AUDITOR') {
      queryBuilder = queryBuilder.eq('owner_id', user.uid);
    }

    // Subscribe to changes
    const channel = supabase
      .channel('files_changes')
      .on('postgres_changes', { event: '*', table: 'files', schema: 'public' }, () => {
        fetchFiles();
      })
      .subscribe();

    const fetchFiles = async () => {
      const { data } = await queryBuilder;
      if (data) setFiles(data.map(mapDataToFile));
    };

    fetchFiles();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchStaffProfiles = async () => {
    const { data } = await supabase.from('staff_profiles').select('*').order('full_name', { ascending: true });
    if (data) setStaffProfiles(data.map(mapDataToStaff));
  };

  const createStaffProfile = async (profile: Partial<StaffRecord>) => {
    if (!user) throw new Error('Not authenticated');
    if (user.role !== 'ESTABLISHMENT_OFFICER' && user.role !== 'SUPER_ADMIN') {
      throw new Error('Insufficient permissions: Requires Establishment Officer or Super Admin role');
    }

    if (!profile.staffId) throw new Error('Staff ID is required');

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
      phone: profile.phone,
      email: profile.email,
      status: profile.status,
      created_at: new Date().toISOString()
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
    
    // Map to snake_case for Postgres
    const insertData = {
      name: data.name,
      category: data.category,
      file_type: data.fileType,
      status: 'PENDING',
      owner_id: user.uid,
      staff_id: data.staffId,
      staff_name: data.staffName,
      classification: data.classification,
      version: data.version || 'v1',
      tags: data.tags || [],
      metadata: data.metadata || {},
      download_url: data.downloadUrl,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data: newFile, error } = await supabase
      .from('files')
      .insert([insertData])
      .select()
      .single();

    if (error) {
      console.error('File Upload Error:', error);
      throw error;
    }

    if (newFile) {
      // Audit log for the file upload
      await supabase.from('audit_logs').insert([{
        user_id: user.uid,
        user_name: user.displayName,
        action: 'FILE_UPLOAD',
        resource_type: 'FILE',
        resource_id: newFile.id,
        details: `Uploaded resource: ${data.name || 'Unnamed File'}`,
        timestamp: new Date().toISOString()
      }]);
    }
  };

  const updateFileStatus = async (fileId: string, status: ERMSFile['status']) => {
    if (!user) return;
    const { error } = await supabase
      .from('files')
      .update({
        status,
        updated_at: new Date().toISOString()
      })
      .eq('id', fileId);

    if (error) throw error;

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
    logs, 
    login, 
    signup,
    logout, 
    uploadFile, 
    updateFileStatus,
    activateUser,
    updateUserRole,
    updateUserTeam,
    createStaffProfile,
    fetchStaffProfiles
  };
}
