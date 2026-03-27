import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Lock, X, Loader2 } from 'lucide-react';
import { login } from '../api';

interface CredentialsModalProps {
  open: boolean;
  onSuccess: (username: string) => void;
  onClose?: () => void;
  isFirstTime?: boolean;
}

export default function CredentialsModal({ open, onSuccess, onClose, isFirstTime }: CredentialsModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!username.trim() || !password.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await login(username.trim(), password);
      if (!res.ok) {
        const data = await res.json();
        const map: Record<string, string> = {
          INVALID_CREDENTIALS: '用户名或密码错误',
          REQUIRED: '请填写所有字段',
        };
        setError(map[data.error] || '登录失败');
        return;
      }
      localStorage.setItem('widget_username', username.trim());
      localStorage.setItem('widget_password', password);
      onSuccess(username.trim());
    } catch {
      setError('无法连接到服务器');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(10, 9, 18, 0.85)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 16,
            padding: 20,
          }}
        >
          <motion.div
            initial={{ scale: 0.95, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 8 }}
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 14,
              padding: '20px 18px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.9)', margin: 0 }}>
                  {isFirstTime ? '首次设置' : '账号设置'}
                </p>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', margin: 0 }}>
                  凭据将保存在本地，自动登录
                </p>
              </div>
              {!isFirstTime && onClose && (
                <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', padding: 2 }}>
                  <X size={14} />
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <div style={{ position: 'relative' }}>
                <User size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  placeholder="用户名"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSave()}
                  style={inputStyle}
                />
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)', pointerEvents: 'none' }} />
                <input
                  type="password"
                  placeholder="密码"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSave()}
                  style={inputStyle}
                />
              </div>

              {error && (
                <p style={{ fontSize: 11, color: '#f87171', margin: 0, paddingLeft: 2 }}>{error}</p>
              )}

              <button
                onClick={handleSave}
                disabled={loading || !username || !password}
                style={{
                  marginTop: 2,
                  padding: '9px',
                  borderRadius: 9,
                  border: 'none',
                  background: username && password ? 'linear-gradient(135deg, #a78bfa, #818cf8)' : 'rgba(255,255,255,0.08)',
                  color: 'white',
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: username && password ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                {loading && <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />}
                {loading ? '验证中...' : '保存并连接'}
              </button>
            </div>
          </motion.div>
          <style>{`
            @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
            input::placeholder { color: rgba(255,255,255,0.2); }
            input:focus { outline: none; border-color: rgba(167,139,250,0.5) !important; }
            input { user-select: text !important; }
          `}</style>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px 8px 28px',
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 9,
  color: 'rgba(255,255,255,0.9)',
  fontSize: 12,
  transition: 'border-color 0.2s',
  userSelect: 'text',
};
