import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Archive, 
  Upload, 
  Search, 
  Download, 
  CheckCircle2, 
  Clock, 
  FileText, 
  ShieldAlert, 
  Loader2,
  Filter,
  Lock,
  FolderKanban
} from 'lucide-react';
import { ERMSFile, ERMSUser, ERMSFileType } from '../hooks/useERMS';

interface RegistryViewProps {
  files: ERMSFile[];
  onUpload: () => void;
  isUploading: boolean;
  onUpdateStatus: (id: string, status: ERMSFile['status']) => void;
  onDownload: (file: ERMSFile) => void;
  onReview?: (file: ERMSFile) => void;
  userRole: string;
  user?: ERMSUser | null;
}

const REGISTRY_FILE_TYPE_LABELS: Record<string, string> = {
  COMMITTEE: 'Committee & Board Minutes',
  CORRESPONDENCE: 'Official Correspondence',
  CONFIDENTIAL: 'Confidential Records',
  REGISTRY_LOGS: 'Registry Filing Records',
  INDUSTRIAL_RELATIONS: 'Industrial Relations'
};

export const RegistryView: React.FC<RegistryViewProps> = ({
  files,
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
  const [classificationFilter, setClassificationFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const registryFiles = useMemo(() => {
    return files.filter(f => {
      const isRegCat = (f.category || '').toUpperCase() === 'REGISTRY';
      const isRegDept = (f.department || '').toUpperCase() === 'REGISTRY';
      const isRegType = Object.keys(REGISTRY_FILE_TYPE_LABELS).includes(f.fileType);
      return isRegCat || isRegDept || isRegType;
    });
  }, [files]);

  const filteredFiles = useMemo(() => {
    return registryFiles.filter(f => {
      const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
      const matchesType = typeFilter === 'ALL' || f.fileType === typeFilter;
      const matchesClassification = classificationFilter === 'ALL' || (f.classification || 'PERMANENT') === classificationFilter;
      const matchesSearch = !searchQuery || 
        f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (f.fileType && (REGISTRY_FILE_TYPE_LABELS[f.fileType] || f.fileType).toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesStatus && matchesType && matchesClassification && matchesSearch;
    });
  }, [registryFiles, statusFilter, typeFilter, classificationFilter, searchQuery]);

  const totalFiles = registryFiles.length;
  const pendingFiles = registryFiles.filter(f => f.status === 'PENDING').length;
  const confidentialFiles = registryFiles.filter(f => f.classification === 'CONFIDENTIAL' || f.fileType === 'CONFIDENTIAL').length;
  const committeeFiles = registryFiles.filter(f => f.fileType === 'COMMITTEE').length;

  const canManage = userRole === 'SUPER_ADMIN' || userRole === 'REGISTRAR';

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
            <div className="w-10 h-10 bg-blue-600 rounded-sm flex items-center justify-center text-white">
              <Archive size={24} />
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tighter text-slate-900 uppercase">
                Registry Division
              </h2>
              <p className="text-slate-500 font-medium text-xs mt-0.5">
                Central archival repository, committee proceedings, official correspondence, and confidential filing
              </p>
            </div>
          </div>
        </div>

        <button 
          onClick={onUpload}
          disabled={isUploading}
          className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-sm font-black text-xs uppercase tracking-widest transition-all flex items-center gap-2.5 shadow-[6px_6px_0px_0px_rgba(37,99,235,0.2)] disabled:opacity-50"
        >
          {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          Ingest Registry Record
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border-2 border-slate-900 p-6 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Registry Objects</span>
            <Archive size={18} className="text-blue-600" />
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">{totalFiles}</div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">Archived Institutional Assets</p>
        </div>

        <div className="bg-white border-2 border-slate-900 p-6 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Confidential Records</span>
            <Lock size={18} className="text-rose-600" />
          </div>
          <div className="text-3xl font-black text-rose-600 tracking-tight">{confidentialFiles}</div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">Restricted Clearance Access</p>
        </div>

        <div className="bg-white border-2 border-slate-900 p-6 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Committee Proceedings</span>
            <FolderKanban size={18} className="text-blue-500" />
          </div>
          <div className="text-3xl font-black text-blue-600 tracking-tight">{committeeFiles}</div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">Minutes &amp; Board Records</p>
        </div>

        <div className="bg-white border-2 border-slate-900 p-6 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Pending Filing Review</span>
            <Clock size={18} className="text-amber-500" />
          </div>
          <div className="text-3xl font-black text-amber-600 tracking-tight">{pendingFiles}</div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">Awaiting Registry Ingestion</p>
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
            placeholder="Search registry records, titles..."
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
              <option value="ALL">All Registry Types</option>
              {Object.entries(REGISTRY_FILE_TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>

          <select
            value={classificationFilter}
            onChange={(e) => setClassificationFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold uppercase py-1.5 px-3 rounded-sm outline-none"
          >
            <option value="ALL">All Classifications</option>
            <option value="PERMANENT">Permanent</option>
            <option value="TEMPORARY">Temporary</option>
            <option value="CONFIDENTIAL">Confidential</option>
          </select>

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
                <th className="px-6 py-4 font-black tracking-widest">Registry Series</th>
                <th className="px-6 py-4 font-black tracking-widest text-center">Classification</th>
                <th className="px-6 py-4 font-black tracking-widest text-center">Governance State</th>
                <th className="px-6 py-4 font-black tracking-widest">Date Ingested</th>
                <th className="px-6 py-4 font-black tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredFiles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center text-slate-300 font-black text-xs uppercase tracking-[0.3em]">
                    No Registry Records Found
                  </td>
                </tr>
              ) : filteredFiles.map((file) => (
                <tr key={file.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 text-blue-700 flex items-center justify-center font-black rounded-sm text-xs flex-shrink-0">
                        R
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block truncate max-w-xs">{file.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">REG-{file.id.slice(0, 8).toUpperCase()} • {file.version || 'v1'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-black text-[10px] uppercase text-slate-800">
                      {REGISTRY_FILE_TYPE_LABELS[file.fileType] || file.fileType}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                      file.classification === 'CONFIDENTIAL' 
                        ? 'bg-rose-50 text-rose-700 border-rose-300' 
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}>
                      {file.classification || 'PERMANENT'}
                    </span>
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
                    <span className="text-[10px] font-mono text-slate-500">
                      {new Date(file.createdAt).toLocaleDateString()}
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
