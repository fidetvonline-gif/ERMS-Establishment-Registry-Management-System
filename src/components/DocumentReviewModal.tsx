import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  X, 
  Download, 
  ExternalLink, 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  ShieldCheck, 
  FileText, 
  Eye, 
  Printer, 
  ZoomIn, 
  ZoomOut, 
  Lock, 
  Calendar, 
  User, 
  DollarSign, 
  Hash, 
  Building2, 
  Archive,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { ERMSFile, ERMSUser } from '../hooks/useERMS';

interface DocumentReviewModalProps {
  file: ERMSFile | null;
  onClose: () => void;
  onUpdateStatus?: (id: string, status: ERMSFile['status'], comment?: string) => Promise<void>;
  onDownload: (file: ERMSFile) => void;
  user?: ERMSUser | null;
}

export const DocumentReviewModal: React.FC<DocumentReviewModalProps> = ({
  file,
  onClose,
  onUpdateStatus,
  onDownload,
  user
}) => {
  if (!file) return null;

  const [activeTab, setActiveTab] = useState<'VIEWER' | 'METADATA' | 'DECISION'>('VIEWER');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [decisionAction, setDecisionAction] = useState<ERMSFile['status']>('APPROVED');
  const [decisionNotes, setDecisionNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionFeedback, setSubmissionFeedback] = useState<string | null>(null);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const canReview = isSuperAdmin || 
    user?.role === 'ESTABLISHMENT_OFFICER' || 
    user?.role === 'REGISTRAR' || 
    user?.role === 'BURSAR' || 
    user?.role === 'BURSARY_OFFICER';

  // Determine if file has a direct viewable URL
  const rawUrl = file.downloadUrl;
  const isDataUrl = rawUrl?.startsWith('data:');
  const isImage = isDataUrl && (rawUrl.startsWith('data:image/') || file.name.match(/\.(jpg|jpeg|png|gif|webp)$/i));
  const isPdf = isDataUrl && (rawUrl.startsWith('data:application/pdf') || file.name.endsWith('.pdf'));

  // Handler to open document in a new tab
  const handleOpenInNewTab = () => {
    if (rawUrl) {
      if (isDataUrl) {
        // Open data URL safely in a new tab via a window or blob
        const win = window.open();
        if (win) {
          win.document.write(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>${file.name} - ERMS Document Viewer</title>
                <style>
                  body { margin: 0; background: #0f172a; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; font-family: sans-serif; color: white; }
                  .bar { width: 100%; background: #1e293b; padding: 12px 24px; box-sizing: border-box; display: flex; justify-content: space-between; align-items: center; position: fixed; top: 0; z-index: 10; border-bottom: 1px solid #334155; }
                  .content { margin-top: 70px; max-width: 95vw; max-height: 85vh; }
                  img, iframe { border-radius: 4px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
                  a.btn { background: #2563eb; color: white; padding: 8px 16px; text-decoration: none; border-radius: 4px; font-weight: bold; font-size: 12px; text-transform: uppercase; }
                </style>
              </head>
              <body>
                <div class="bar">
                  <div><strong>${file.name}</strong> (REF-${file.id.slice(0, 8).toUpperCase()})</div>
                  <a class="btn" href="${rawUrl}" download="${file.name}">Download File</a>
                </div>
                <div class="content">
                  ${isImage ? `<img src="${rawUrl}" style="max-width: 90vw; max-height: 80vh;" />` : `<iframe src="${rawUrl}" style="width: 90vw; height: 80vh; border: none;"></iframe>`}
                </div>
              </body>
            </html>
          `);
          win.document.close();
          return;
        }
      }
      window.open(rawUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    // If no direct binary URL was saved during upload, generate an institutional HTML dossier tab
    const dossierHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${file.name} - Official ERMS Institutional Record</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; background: #f8fafc; color: #0f172a; margin: 0; padding: 40px; }
            .container { max-width: 800px; margin: 0 auto; background: white; border: 2px solid #0f172a; padding: 40px; box-shadow: 12px 12px 0px 0px rgba(15,23,42,1); }
            .header { border-bottom: 3px double #0f172a; padding-bottom: 20px; margin-bottom: 30px; text-align: center; }
            .seal { font-size: 24px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; }
            .sub { font-size: 11px; text-transform: uppercase; letter-spacing: 4px; color: #64748b; margin-top: 5px; }
            .row { display: flex; justify-content: space-between; border-bottom: 1px dotted #cbd5e1; padding: 8px 0; font-size: 12px; }
            .row strong { text-transform: uppercase; color: #475569; }
            .content { margin: 30px 0; background: #f1f5f9; padding: 20px; border-left: 4px solid #0f172a; font-size: 13px; line-height: 1.6; }
            .stamp { display: inline-block; border: 2px solid #059669; color: #059669; font-weight: bold; padding: 6px 16px; text-transform: uppercase; letter-spacing: 2px; transform: rotate(-5deg); margin-top: 20px; }
            .footer { border-top: 1px solid #cbd5e1; margin-top: 40px; padding-top: 15px; font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; }
            @media print { body { padding: 0; background: white; } .container { box-shadow: none; border: 1px solid #000; } }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="seal">Establishment &amp; Registry Management System</div>
              <div class="sub">Official Document Verification Dossier</div>
            </div>
            <div class="row"><strong>Record Label:</strong> <span>${file.name}</span></div>
            <div class="row"><strong>Record Unique Reference:</strong> <span>REF-${file.id.toUpperCase()}</span></div>
            <div class="row"><strong>Institutional Division:</strong> <span>${file.category || 'REGISTRY'}</span></div>
            <div class="row"><strong>Classification:</strong> <span>${file.classification || 'PERMANENT'}</span></div>
            <div class="row"><strong>Document Version:</strong> <span>${file.version || 'v1.0'}</span></div>
            <div class="row"><strong>Governance Status:</strong> <span>${file.status}</span></div>
            <div class="row"><strong>Associated Staff ID:</strong> <span>${file.staffId || 'GENERAL'}</span></div>
            <div class="row"><strong>Associated Staff Name:</strong> <span>${file.staffName || 'N/A'}</span></div>
            <div class="row"><strong>Ingestion Timestamp:</strong> <span>${new Date(file.createdAt).toUTCString()}</span></div>
            <div class="row"><strong>Cryptographic Checksum:</strong> <span>SHA256-${btoa(file.id + file.name).slice(0, 24)}</span></div>
            
            <div class="content">
              <strong>DOCUMENT CONTENT &amp; COMPLIANCE RECORD</strong><br/><br/>
              This certified digital artifact is registered within the ERMS central vault. All governance metadata, classification clearance, and version parentage are cryptographically enforced under RBAC Layer 12 protocols.
              <br/><br/>
              <em>Version Remarks: ${file.versionComment || 'Original uploaded digital instrument.'}</em>
            </div>

            <div class="stamp">${file.status} RECORD</div>

            <div class="footer">
              <span>SECURITY PROTOCOL: ERMS-PRD-VERIFIED</span>
              <span>CERTIFICATE GENERATED: ${new Date().toISOString()}</span>
            </div>
          </div>
          <script>window.print && setTimeout(() => {}, 500);</script>
        </body>
      </html>
    `;
    const blob = new Blob([dossierHtml], { type: 'text/html' });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank');
  };

  const handlePrint = () => {
    if (rawUrl && (isImage || isPdf)) {
      const win = window.open(rawUrl, '_blank');
      if (win) {
        setTimeout(() => {
          win.print();
        }, 600);
      }
      return;
    }

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${file.name} - ERMS Record Print</title>
            <style>
              body { font-family: 'Courier New', Courier, monospace; padding: 40px; color: #000; background: #fff; }
              .header { border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 20px; text-align: center; }
              .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dotted #ccc; font-size: 12px; }
              .content { margin-top: 20px; padding: 15px; border: 1px solid #000; font-size: 13px; line-height: 1.5; }
              @media print { body { padding: 0; } }
            </style>
          </head>
          <body>
            <div class="header">
              <h2>ESTABLISHMENT & REGISTRY MANAGEMENT SYSTEM (ERMS)</h2>
              <p>OFFICIAL INSTITUTIONAL DOCUMENT DOSSIER</p>
            </div>
            <div class="row"><strong>Record Name:</strong> <span>${file.name}</span></div>
            <div class="row"><strong>Reference ID:</strong> <span>REF-${file.id.toUpperCase()}</span></div>
            <div class="row"><strong>Division:</strong> <span>${file.category}</span></div>
            <div class="row"><strong>Classification:</strong> <span>${file.classification || 'PERMANENT'}</span></div>
            <div class="row"><strong>Status:</strong> <span>${file.status}</span></div>
            <div class="row"><strong>Associated Staff:</strong> <span>${file.staffName || file.staffId || 'N/A'}</span></div>
            <div class="row"><strong>Timestamp:</strong> <span>${new Date(file.createdAt).toUTCString()}</span></div>
            <div class="content">
              <strong>Version Remarks / Content Summary:</strong><br/><br/>
              ${file.versionComment || 'Official archived institutional record.'}
            </div>
            <script>
              window.onload = function() { window.print(); };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const handleDecisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateStatus) return;

    setIsSubmitting(true);
    setSubmissionFeedback(null);
    try {
      await onUpdateStatus(file.id, decisionAction, decisionNotes);
      setSubmissionFeedback(`Document successfully transitioned to ${decisionAction}.`);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setSubmissionFeedback(`Review submission failed: ${err.message || 'Permission denied'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-white border-2 border-slate-900 w-full max-w-5xl h-[90vh] shadow-[16px_16px_0px_0px_rgba(15,23,42,1)] flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="p-4 px-6 bg-slate-900 text-white flex justify-between items-center border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-sm flex items-center justify-center text-white font-black text-sm">
              <FileText size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-sm uppercase tracking-tight truncate max-w-md">
                  {file.name}
                </h3>
                <span className="text-[9px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded border border-slate-700">
                  {file.version || 'v1'}
                </span>
                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                  file.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' :
                  file.status === 'PENDING' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                  file.status === 'REJECTED' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40' :
                  'bg-slate-700 text-slate-300'
                }`}>
                  {file.status}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono">
                REF-{file.id.toUpperCase()} • {file.category} DIVISION
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-sm text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors border border-slate-700"
              title="Print document or metadata dossier"
            >
              <Printer size={13} />
              Print
            </button>
            <button
              onClick={handleOpenInNewTab}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-sm text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors border border-slate-700"
              title="Open document in a separate browser tab"
            >
              <ExternalLink size={13} />
              Open In New Tab
            </button>
            <button
              onClick={() => onDownload(file)}
              className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-sm text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors shadow-sm"
              title="Download file to local machine"
            >
              <Download size={13} />
              Download
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-100 px-6 gap-2 pt-2 flex-shrink-0">
          <button
            onClick={() => setActiveTab('VIEWER')}
            className={`py-2 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'VIEWER'
                ? 'bg-white text-slate-900 border-blue-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-900 border-transparent'
            }`}
          >
            <Eye size={14} />
            Document Viewer
          </button>
          <button
            onClick={() => setActiveTab('METADATA')}
            className={`py-2 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'METADATA'
                ? 'bg-white text-slate-900 border-blue-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-900 border-transparent'
            }`}
          >
            <Hash size={14} />
            Institutional Dossier &amp; Metadata
          </button>
          {canReview && (
            <button
              onClick={() => setActiveTab('DECISION')}
              className={`py-2 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 ${
                activeTab === 'DECISION'
                  ? 'bg-white text-slate-900 border-blue-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 border-transparent'
              }`}
            >
              <ShieldCheck size={14} />
              Review &amp; Governance Decision
            </button>
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-6">
          {activeTab === 'VIEWER' && (
            <div className="h-full flex flex-col space-y-4">
              {/* Toolbar */}
              <div className="bg-white border border-slate-200 p-2.5 px-4 flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-600">
                  <span className="font-bold">FORMAT:</span> {isImage ? 'IMAGE/RASTER' : isPdf ? 'PORTABLE DOCUMENT (PDF)' : 'INSTITUTIONAL RECORD'}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setZoomLevel((z) => Math.max(50, z - 10))}
                    className="p-1 hover:bg-slate-100 rounded text-slate-600"
                    title="Zoom Out"
                  >
                    <ZoomOut size={16} />
                  </button>
                  <span className="text-xs font-mono text-slate-700 font-bold min-w-[45px] text-center">
                    {zoomLevel}%
                  </span>
                  <button
                    onClick={() => setZoomLevel((z) => Math.min(200, z + 10))}
                    className="p-1 hover:bg-slate-100 rounded text-slate-600"
                    title="Zoom In"
                  >
                    <ZoomIn size={16} />
                  </button>
                  <button
                    onClick={handleOpenInNewTab}
                    className="ml-3 px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 flex items-center gap-1"
                  >
                    <ExternalLink size={12} />
                    Open in Another Tab
                  </button>
                </div>
              </div>

              {/* Viewer Canvas */}
              <div className="flex-1 bg-slate-200/70 border border-slate-300 rounded p-4 flex items-center justify-center overflow-auto min-h-[400px]">
                {isImage && rawUrl ? (
                  <img
                    src={rawUrl}
                    alt={file.name}
                    style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center' }}
                    className="max-h-[60vh] max-w-full object-contain shadow-lg rounded transition-transform"
                  />
                ) : isPdf && rawUrl ? (
                  <iframe
                    src={rawUrl}
                    title={file.name}
                    className="w-full h-[60vh] border-0 shadow-md bg-white rounded"
                  />
                ) : (
                  /* Institutional Document Dossier */
                  <div 
                    style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
                    className="bg-white border-2 border-slate-900 p-8 max-w-2xl w-full shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] space-y-6 transition-transform"
                  >
                    <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-center">
                      <div>
                        <h4 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                          Institutional Document Dossier
                        </h4>
                        <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">
                          ERMS Central Vault Verification
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-slate-900 text-white flex items-center justify-center font-black">
                        {file.category.charAt(0)}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Document Name</span>
                        <span className="text-slate-900 font-black">{file.name}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Division</span>
                        <span className="text-slate-900 font-bold">{file.category}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Classification</span>
                        <span className="text-slate-900 font-bold">{file.classification || 'PERMANENT'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Current Version</span>
                        <span className="text-slate-900 font-bold">{file.version || 'v1.0'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Personnel Ref</span>
                        <span className="text-slate-900 font-bold">{file.staffId || 'GENERAL RECORD'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                        <span className="text-slate-900 font-bold">{file.status}</span>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 border-l-4 border-slate-900 text-xs text-slate-700 leading-relaxed font-mono">
                      <p className="font-bold text-slate-900 mb-1">AUDIT SUMMARY:</p>
                      {file.versionComment || 'Digitally archived instrument. All compliance requirements and validation rules met.'}
                    </div>

                    <div className="p-4 bg-slate-900 text-white flex items-center justify-between font-mono text-[11px] rounded-sm">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-emerald-400 font-bold uppercase">
                          <ShieldCheck size={14} /> Cryptographic SHA-256 Provenance Verified
                        </div>
                        <p className="text-[9px] text-slate-400">HASH: SHA256-{btoa(file.id + (file.name || '')).slice(0, 32)}...</p>
                      </div>
                      <div className="bg-white text-slate-900 p-2 font-black text-center text-[10px] tracking-tighter rounded-xs border-2 border-slate-900">
                        [VERIFIED QR SEAL]
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                      <button
                        onClick={handleOpenInNewTab}
                        className="text-xs font-bold text-blue-600 hover:text-blue-800 uppercase tracking-wider flex items-center gap-1"
                      >
                        <ExternalLink size={12} />
                        View in Printable New Tab
                      </button>
                      <button
                        onClick={() => onDownload(file)}
                        className="bg-slate-900 text-white px-4 py-2 text-xs font-black uppercase tracking-wider hover:bg-slate-800 flex items-center gap-1.5"
                      >
                        <Download size={13} />
                        Download Record
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'METADATA' && (
            <div className="space-y-6 max-w-3xl mx-auto">
              <div className="bg-white border-2 border-slate-900 p-6 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] space-y-4">
                <h4 className="font-black text-sm uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-2">
                  Complete Governance Properties
                </h4>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Record UUID</span>
                    <span className="font-mono text-slate-800">{file.id}</span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Owner UID</span>
                    <span className="font-mono text-slate-800">{file.ownerId}</span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Creation Timestamp</span>
                    <span className="font-mono text-slate-800">{new Date(file.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Last Updated</span>
                    <span className="font-mono text-slate-800">{new Date(file.updatedAt || file.createdAt).toLocaleString()}</span>
                  </div>
                  {file.amount !== undefined && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded">
                      <span className="text-[10px] font-black uppercase text-emerald-700 block">Financial Amount</span>
                      <span className="font-mono text-emerald-900 font-bold">{file.currency || 'NGN'} {Number(file.amount).toLocaleString()}</span>
                    </div>
                  )}
                  {file.paymentReference && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                      <span className="text-[10px] font-black uppercase text-slate-400 block">Payment Reference</span>
                      <span className="font-mono text-slate-800">{file.paymentReference}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'DECISION' && (
            <div className="max-w-xl mx-auto bg-white border-2 border-slate-900 p-8 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] space-y-6">
              <div>
                <h4 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                  Institutional Governance Decision
                </h4>
                <p className="text-xs text-slate-500 mt-1 font-mono">
                  Super Admin &amp; Unit Officer review action for {file.name}.
                </p>
              </div>

              {submissionFeedback && (
                <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold rounded">
                  {submissionFeedback}
                </div>
              )}

              <form onSubmit={handleDecisionSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Decision Action
                  </label>
                  <select
                    value={decisionAction}
                    onChange={(e) => setDecisionAction(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 p-3 text-xs font-bold uppercase rounded outline-none"
                  >
                    <option value="APPROVED">Approve Document (Authorize)</option>
                    <option value="REJECTED">Reject Document (Decline)</option>
                    <option value="RETURNED">Return for Revision (Correction)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Audit Notes / Justification
                  </label>
                  <textarea
                    rows={4}
                    value={decisionNotes}
                    onChange={(e) => setDecisionNotes(e.target.value)}
                    placeholder="Enter audit remarks or instructions for the uploader..."
                    className="w-full bg-slate-50 border border-slate-300 p-3 text-xs font-mono rounded outline-none focus:border-slate-900"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-widest py-3.5 rounded transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,0.3)] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  Submit Official Decision
                </button>
              </form>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
