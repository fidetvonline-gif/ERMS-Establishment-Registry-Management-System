import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  KeyRound, 
  X, 
  Eye, 
  EyeOff, 
  Copy, 
  Check, 
  Mail, 
  ShieldAlert, 
  Loader2, 
  Sparkles, 
  Database, 
  CheckCircle2 
} from 'lucide-react';
import { ERMSUser } from '../hooks/useERMS';

interface AdminPasswordResetModalProps {
  targetUser: ERMSUser | null;
  onClose: () => void;
  onResetPassword: (targetEmail: string, newPassword?: string) => Promise<{ success: boolean; method: 'DIRECT' | 'EMAIL'; message: string }>;
}

export const AdminPasswordResetModal: React.FC<AdminPasswordResetModalProps> = ({
  targetUser,
  onClose,
  onResetPassword
}) => {
  if (!targetUser) return null;

  const [activeMode, setActiveMode] = useState<'DIRECT' | 'EMAIL'>('DIRECT');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{ success: boolean; method: 'DIRECT' | 'EMAIL'; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSqlHelp, setShowSqlHelp] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let rand = '';
    for (let i = 0; i < 6; i++) {
      rand += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const generated = `Erms#${rand}!`;
    setNewPassword(generated);
    setShowPassword(true);
  };

  const handleCopyPassword = () => {
    if (!newPassword) return;
    navigator.clipboard.writeText(newPassword);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleCopySql = () => {
    const sql = `-- Admin Direct Password Reset RPC
CREATE OR REPLACE FUNCTION public.admin_reset_user_password(target_email TEXT, new_password TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, extensions AS $$
DECLARE caller_role TEXT; target_uid UUID;
BEGIN
  SELECT role INTO caller_role FROM public.profiles WHERE uid = auth.uid() AND is_active = true;
  IF caller_role != 'SUPER_ADMIN' AND NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE uid = auth.uid() AND LOWER(email) IN ('fidetvonline@gmail.com', 'fidelissibe@gmail.com')
  ) THEN
    RAISE EXCEPTION 'Access Denied: Only Super Administrators can reset user passwords.';
  END IF;
  IF LENGTH(new_password) < 6 THEN RAISE EXCEPTION 'Password must be at least 6 characters.'; END IF;
  SELECT id INTO target_uid FROM auth.users WHERE LOWER(email) = LOWER(target_email);
  IF target_uid IS NULL THEN RAISE EXCEPTION 'User not found in auth records.'; END IF;
  UPDATE auth.users SET encrypted_password = crypt(new_password, gen_salt('bf')), updated_at = NOW() WHERE id = target_uid;
  RETURN TRUE;
END;
$$;
GRANT EXECUTE ON FUNCTION public.admin_reset_user_password(TEXT, TEXT) TO authenticated;`;
    navigator.clipboard.writeText(sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (activeMode === 'DIRECT' && (!newPassword || newPassword.trim().length < 6)) {
      setError('Password must be at least 6 characters in length.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onResetPassword(
        targetUser.email,
        activeMode === 'DIRECT' ? newPassword.trim() : undefined
      );
      setResult(res);
    } catch (err: any) {
      setError(err.message || 'Failed to execute password reset.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white border-2 border-slate-900 w-full max-w-lg shadow-[12px_12px_0px_0px_rgba(15,23,42,1)] overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded-sm flex items-center justify-center text-slate-950">
              <KeyRound size={22} />
            </div>
            <div>
              <h3 className="font-black text-lg tracking-tight uppercase">Reset Personnel Password</h3>
              <p className="text-[10px] text-slate-400 font-mono uppercase tracking-widest">
                Authentication Security Override
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* User Badge */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
          <div>
            <span className="font-bold text-slate-900 text-sm block">{targetUser.displayName}</span>
            <span className="text-slate-500 font-mono text-[11px]">{targetUser.email}</span>
          </div>
          <div className="text-right">
            <span className="inline-block bg-slate-200 text-slate-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-sm">
              {targetUser.role}
            </span>
            <span className="block text-[9px] text-slate-400 font-mono uppercase mt-0.5">
              {targetUser.department || targetUser.teamId || 'ALL UNITS'}
            </span>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-100/70 p-1 gap-1">
          <button
            type="button"
            onClick={() => {
              setActiveMode('DIRECT');
              setResult(null);
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 rounded-sm ${
              activeMode === 'DIRECT'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <KeyRound size={14} />
            Direct Password Override
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveMode('EMAIL');
              setResult(null);
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 rounded-sm ${
              activeMode === 'EMAIL'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Mail size={14} />
            Email Recovery Link
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-sm flex items-start gap-2">
              <ShieldAlert size={16} className="flex-shrink-0 mt-0.5" />
              <div>{error}</div>
            </div>
          )}

          {result && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs rounded-sm space-y-2">
              <div className="flex items-center gap-2 font-black uppercase tracking-wider">
                <CheckCircle2 size={16} className="text-emerald-600" />
                {result.method === 'DIRECT' ? 'Password Direct Update Applied' : 'Recovery Link Dispatched'}
              </div>
              <p className="font-medium text-[11px] leading-relaxed">{result.message}</p>
              {result.method === 'DIRECT' && newPassword && (
                <div className="p-2.5 bg-white border border-emerald-200 rounded font-mono text-xs flex items-center justify-between mt-2">
                  <span>
                    New Password: <strong className="text-slate-900 font-bold">{newPassword}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPassword}
                    className="text-[10px] uppercase font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 bg-emerald-100/60 px-2 py-1 rounded"
                  >
                    {isCopied ? <Check size={12} /> : <Copy size={12} />}
                    {isCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>
          )}

          {activeMode === 'DIRECT' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Assign a temporary or permanent password directly to <strong className="text-slate-900">{targetUser.displayName}</strong>. 
                The user will be able to log in immediately with this credential.
              </p>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex justify-between items-center">
                  <span>New Access Token / Password</span>
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="text-[10px] font-black uppercase text-blue-600 hover:text-blue-800 flex items-center gap-1 normal-case"
                  >
                    <Sparkles size={12} /> Generate Secure
                  </button>
                </label>

                <div className="relative flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter at least 6 characters..."
                    required
                    minLength={6}
                    className="w-full bg-slate-50 border border-slate-300 p-3 pr-20 text-xs font-mono outline-none focus:border-slate-900 focus:bg-white transition-all"
                  />
                  <div className="absolute right-2 flex items-center gap-1">
                    {newPassword && (
                      <button
                        type="button"
                        onClick={handleCopyPassword}
                        title="Copy Password"
                        className="p-1.5 text-slate-400 hover:text-slate-700 transition-colors"
                      >
                        {isCopied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      title={showPassword ? 'Hide Password' : 'Show Password'}
                      className="p-1.5 text-slate-400 hover:text-slate-700 transition-colors"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeMode === 'EMAIL' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Dispatch an official Supabase password reset link to{' '}
                <span className="font-bold text-slate-900 font-mono">{targetUser.email}</span>.
              </p>
              <div className="bg-slate-50 p-3.5 border border-slate-200 text-xs text-slate-600 font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">CHANNEL:</span>
                  <span className="font-bold text-slate-800">EMAIL MAGIC LINK</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">TARGET:</span>
                  <span className="font-bold text-slate-800">{targetUser.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">EXPIRATION:</span>
                  <span className="font-bold text-slate-800">24 HOURS</span>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider py-3 rounded-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (activeMode === 'DIRECT' && newPassword.length < 6)}
              className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider py-3 rounded-sm transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,0.3)] disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Processing...
                </>
              ) : activeMode === 'DIRECT' ? (
                'Apply New Password'
              ) : (
                'Send Recovery Link'
              )}
            </button>
          </div>

          {/* Collapsible Direct RPC setup notice */}
          <div className="pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowSqlHelp(!showSqlHelp)}
              className="text-[10px] font-black uppercase text-slate-500 hover:text-slate-800 tracking-wider flex items-center gap-1.5"
            >
              <Database size={12} />
              {showSqlHelp ? 'Hide Database Setup Tip' : 'Database Setup Tip for Instant Direct Resets'}
            </button>

            {showSqlHelp && (
              <div className="mt-2.5 p-3 bg-slate-900 text-slate-200 text-[10px] font-mono rounded space-y-2">
                <p className="text-slate-300">
                  Direct overrides use the Supabase SQL RPC <code className="text-amber-400">admin_reset_user_password</code>. If this has not yet been executed in your Supabase SQL Editor, run it once:
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="bg-slate-800 hover:bg-slate-700 text-amber-300 px-2 py-1 rounded text-[9px] font-bold uppercase tracking-wider flex items-center gap-1"
                  >
                    {copiedSql ? <Check size={11} /> : <Copy size={11} />}
                    {copiedSql ? 'Copied SQL' : 'Copy Migration SQL'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
};
