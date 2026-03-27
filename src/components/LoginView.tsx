import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Lock, AlertCircle, Loader2 } from 'lucide-react';
import { login } from '../api';

interface LoginViewProps {
  onLogin: (username: string) => void;
}

export default function LoginView({ onLogin }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    setIsLoading(true);
    setError('');
    try {
      const res = await login(username, password);
      const data = await res.json();
      if (!res.ok) {
        const map: Record<string, string> = {
          INVALID_CREDENTIALS: '用户名或密码错误',
          REQUIRED: '请填写所有字段',
          SERVER_ERROR: '服务器错误，请重试',
        };
        throw new Error(map[data.error] || '登录失败，请重试');
      }
      onLogin(username);
    } catch (err: any) {
      if (err instanceof TypeError) {
        setError('无法连接到服务器，请确认后端是否运行');
      } else {
        setError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      style={{ padding: '8px 16px 16px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}
    >
      <div style={{ marginBottom: 20, textAlign: 'center' }}>
        <div style={{ fontSize: 32, marginBottom: 6 }}>✅</div>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: 'rgba(255,255,255,0.9)', marginBottom: 3 }}>欢迎回来</h2>
        <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>登录以查看你的待办事项</p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {error && (
          <motion.div
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            style={{
              background: 'rgba(255,60,60,0.1)',
              border: '1px solid rgba(255,60,60,0.3)',
              borderRadius: 8,
              padding: '8px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: '#ff6b6b',
              fontSize: 11,
            }}
          >
            <AlertCircle size={13} />
            <span>{error}</span>
          </motion.div>
        )}

        <div style={{ position: 'relative' }}>
          <User size={14} style={{
            position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
            color: 'rgba(255,255,255,0.3)', pointerEvents: 'none',
          }} />
          <input
            type="text"
            placeholder="用户名"
            value={username}
            onChange={e => setUsername(e.target.value)}
            autoComplete="username"
            style={inputStyle}
          />
        </div>

        <div style={{ position: 'relative' }}>
          <Lock size={14} style={{
            position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
            color: 'rgba(255,255,255,0.3)', pointerEvents: 'none',
          }} />
          <input
            type="password"
            placeholder="密码"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="current-password"
            style={inputStyle}
          />
        </div>

        <motion.button
          type="submit"
          disabled={isLoading || !username || !password}
          whileTap={{ scale: 0.97 }}
          style={{
            marginTop: 4,
            padding: '10px',
            borderRadius: 10,
            border: 'none',
            background: isLoading || !username || !password
              ? 'rgba(167,139,250,0.3)'
              : 'linear-gradient(135deg, #a78bfa, #818cf8)',
            color: 'white',
            fontWeight: 600,
            fontSize: 13,
            cursor: isLoading || !username || !password ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            transition: 'all 0.2s',
          }}
        >
          {isLoading ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : null}
          {isLoading ? '登录中...' : '登录'}
        </motion.button>
      </form>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input::placeholder { color: rgba(255,255,255,0.25); }
        input:focus { outline: none; border-color: rgba(167,139,250,0.6) !important; box-shadow: 0 0 0 2px rgba(167,139,250,0.15); }
        input { user-select: text !important; }
      `}</style>
    </motion.div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 10px 9px 30px',
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 10,
  color: 'rgba(255,255,255,0.9)',
  fontSize: 13,
  transition: 'border-color 0.2s, box-shadow 0.2s',
  userSelect: 'text',
};
