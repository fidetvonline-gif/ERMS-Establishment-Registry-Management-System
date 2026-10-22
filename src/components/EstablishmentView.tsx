import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Building2, 
  Upload, 
  Search, 
  Download, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Users, 
  ShieldCheck, 
  Loader2,
  Filter
} from 'lucide-react';
import { ERMSFile, ERMSUser, ERMSFileType, StaffRecord } from '../hooks/useERMS';

interface EstablishmentViewProps {
  files: ERMSFile[];
  staffProfiles: StaffRecord[];
  onUpload: () => void;
  isUploading: boolean;
  onUpdateStatus: (id: string, status: ERMSFile['status']) => void;
  onDownload: (file: ERMSFile) => void;
  onReview?: (file: ERMSFile) => void;
  userRole: string;
  user?: ERMSUser | null;
}

const ESTABLISHMENT_FILE_TYPE_LABELS: Record<string, string> = {
  PERSONNEL: 'Personnel / Staff Files',
  NOMINAL_ROLL: 'Nominal Roll Files',
  RECRUITMENT: 'Recruitment Files',
  APPOINTMENT: 'Appointment Files',
  PROMOTION: 'Promotion Files',
  LEAVE: 'Leave Administration',
  DISCIPLINE: 'Discipline & Complaints',
  PENSION: 'Pension & Retirement',
  TRAINING: 'Training & Development',
  PAYROLL: 'Salary & Payroll',
  POSTING: 'Posting & Transfer',
  POLICY: 'Establishment Policy',
  EVALUATION: 'Performance Evaluation',
  ATTENDANCE: 'Attendance Management',
  WELFARE: 'Medical & Welfare'
};

export const EstablishmentView: React.FC<EstablishmentViewProps> = ({
  files,
  staffProfiles,
  onUpload,
  isUploading,
  onUpdateStatus,
  onDownload,
  onReview,
  userRole,
  user
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const establishmentFiles = useMemo(() => {
    return files.filter(f => {
      const isEstCat = (f.category || '').toUpperCase() === 'ESTABLISHMENT';
      const isEstDept = (f.department || '').toUpperCase() === 'ESTABLISHMENT';
      const isEstType = Object.keys(ESTABLISHMENT_FILE_TYPE_LABELS).includes(f.fileType);
      return isEstCat || isEstDept || isEstType;
    });
  }, [files]);

  const filteredFiles = useMemo(() => {
    return establishmentFiles.filter(f => {
      const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
      const matchesType = typeFilter === 'ALL' || f.fileType === typeFilter;
      const matchesSearch = !searchQuery || 
        f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (f.staffName && f.staffName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (f.staffId && f.staffId.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (f.fileType && (ESTABLISHMENT_FILE_TYPE_LABELS[f.fileType] || f.fileType).toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesStatus && matchesType && matchesSearch;
    });
  }, [establishmentFiles, statusFilter, typeFilter, searchQuery]);

  const totalFiles = establishmentFiles.length;
  const pendingFiles = establishmentFiles.filter(f => f.status === 'PENDING').length;
  const approvedFiles = establishmentFiles.filter(f => f.status === 'APPROVED').length;
  const totalStaff = staffProfiles.length;

  const canManage = userRole === 'SUPER_ADMIN' || userRole === 'ESTABLISHMENT_OFFICER';

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded-sm flex items-center justify-center text-white">
              <Building2 size={24} />
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tighter text-slate-900 uppercase">
                Establishment Division
              </h2>
              <p className="text-slate-500 font-medium text-xs mt-0.5">
                Personnel administration, appointments, promotions, nominal rolls, and service records
              </p>
            </div>
          </div>
        </div>

        <button 
          onClick={onUpload}
          disabled={isUploading}
          className="bg-amber-600 hover:bg-amber-500 text-white px-6 py-3 rounded-sm font-black text-xs uppercase tracking-widest transition-all flex items-center gap-2.5 shadow-[6px_6px_0px_0px_rgba(217,119,6,0.2)] disabled:opacity-50"
        >
          {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          Ingest Establishment Record
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border-2 border-slate-900 p-6 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Division Files</span>
            <FileText size={18} className="text-amber-500" />
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">{totalFiles}</div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">Personnel &amp; Policy Objects</p>
        </div>

        <div className="bg-white border-2 border-slate-900 p-6 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Pending Review</span>
            <Clock size={18} className="text-amber-500" />
          </div>
          <div className="text-3xl font-black text-amber-600 tracking-tight">{pendingFiles}</div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">Awaiting Clearance</p>
        </div>

        <div className="bg-white border-2 border-slate-900 p-6 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Approved Documents</span>
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-emerald-600 tracking-tight">{approvedFiles}</div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">Active Institutional Records</p>
        </div>

        <div className="bg-white border-2 border-slate-900 p-6 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Staff Profiles</span>
            <Users size={18} className="text-blue-600" />
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">{totalStaff}</div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">Indexed Personnel Records</p>
        </div>
      </div>

      {/* Workforce Analytics & Retirement Forecasting (Item 4) */}
      <div className="bg-slate-900 text-white p-6 border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(217,119,6,0.3)] flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 text-amber-400 font-mono text-[10px] uppercase tracking-widest mb-1">
            <Users size={14} /> Predictive Workforce &amp; Succession Intelligence
          </div>
          <h3 className="text-xl font-black uppercase tracking-tight">Establishment Retirement Forecasting (5-Year Horizon)</h3>
          <p className="text-xs text-slate-400 mt-1">Automated algorithmic modeling for institutional continuity and succession planning.</p>
        </div>
        <div className="flex items-center gap-6 bg-slate-950 p-4 border border-slate-800">
          <div className="text-center px-4 border-r border-slate-800">
            <span className="text-2xl font-black text-amber-400">
              {staffProfiles.filter(s => {
                if (!s.retirementDate) return false;
                const now = new Date();
                const fiveYears = new Date();
                fiveYears.setFullYear(now.getFullYear() + 5);
                const ret = new Date(s.retirementDate);
                return ret >= now && ret <= fiveYears;
              }).length}
            </span>
            <span className="block text-[9px] font-mono uppercase text-slate-400">Retiring in &le; 5 Yrs</span>
          </div>
          <div className="text-center px-2">
            <span className="text-2xl font-black text-emerald-400">{totalStaff}</span>
            <span className="block text-[9px] font-mono uppercase text-slate-400">Total Indexed</span>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-sm w-full md:w-80">
          <Search size={14} className="text-slate-400" />
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search establishment files, staff..."
            className="bg-transparent border-none outline-none text-xs font-mono text-slate-700 w-full placeholder:text-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Filter size={13} className="text-slate-400" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold uppercase py-1.5 px-3 rounded-sm outline-none"
            >
              <option value="ALL">All File Types</option>
              {Object.entries(ESTABLISHMENT_FILE_TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-sm">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-[10px] font-black uppercase tracking-wider rounded-xs transition-all ${
                  statusFilter === st ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase border-b border-slate-200">
                <th className="px-6 py-4 font-black tracking-widest">Document Record</th>
                <th className="px-6 py-4 font-black tracking-widest">Establishment Type</th>
                <th className="px-6 py-4 font-black tracking-widest text-center">Associated Staff</th>
                <th className="px-6 py-4 font-black tracking-widest text-center">Governance State</th>
                <th className="px-6 py-4 font-black tracking-widest">Security Clearance</th>
                <th className="px-6 py-4 font-black tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredFiles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center text-slate-300 font-black text-xs uppercase tracking-[0.3em]">
                    No Establishment Records Found
                  </td>
                </tr>
              ) : filteredFiles.map((file) => (
                <tr key={file.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-amber-100 text-amber-700 flex items-center justify-center font-black rounded-sm text-xs flex-shrink-0">
                        E
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block truncate max-w-xs">{file.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">REF-{file.id.slice(0, 8).toUpperCase()} • {file.version || 'v1'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-black text-[10px] uppercase text-slate-800">
                      {ESTABLISHMENT_FILE_TYPE_LABELS[file.fileType] || file.fileType}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {file.staffId ? (
                      <span className="font-mono text-[10px] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-slate-700">
                        {file.staffId} {file.staffName ? `(${file.staffName})` : ''}
                      </span>
                    ) : (
                      <span className="text-slate-400 font-mono text-[10px]">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-sm ${
                      file.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      file.status === 'PENDING' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      file.status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        file.status === 'APPROVED' ? 'bg-emerald-500' :
                        file.status === 'PENDING' ? 'bg-amber-500 animate-pulse' :
                        file.status === 'REJECTED' ? 'bg-rose-500' : 'bg-slate-400'
                      }`} />
                      {file.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-[9px] font-black uppercase text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {file.classification || 'PERMANENT'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                    {onReview && (
                      <button
                        onClick={() => onReview(file)}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[9px] font-black uppercase tracking-wider transition-colors inline-flex items-center gap-1"
                        title="Review and Preview Document"
                      >
                        <Eye size={12} />
                        Review
                      </button>
                    )}
                    {canManage && file.status === 'PENDING' && (
                      <>
                        <button
                          onClick={() => onUpdateStatus(file.id, 'APPROVED')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[9px] font-black uppercase tracking-wider transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => onUpdateStatus(file.id, 'REJECTED')}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-[9px] font-black uppercase tracking-wider transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => onDownload(file)}
                      className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-400 rounded transition-colors inline-flex items-center gap-1 text-[10px] font-bold uppercase"
                      title="Export Record"
                    >
                      <Download size={13} />
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};
