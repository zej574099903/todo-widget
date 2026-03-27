import { Minus, X, Pin, PinOff, Settings } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useTheme } from '../ThemeContext';
import { getTasks } from '../storage';
import { getAiKey, setAiKey } from '../ai';

// Only import Tauri API when running inside Tauri
const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

async function getTauriWindow() {
  if (!isTauri) return null;
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  return getCurrentWindow();
}

const handleDragStart = async (e: React.MouseEvent) => {
  // Only drag on left mouse button, not on buttons/interactive elements
  if (e.button !== 0) return;
  const target = e.target as HTMLElement;
  if (target.closest('button')) return;
  const win = await getTauriWindow();
  await win?.startDragging();
};

function ProgressBar() {
  const [pct, setPct] = useState(() => {
    const t = getTasks();
    if (!t.length) return 0;
    return Math.round(t.filter(x => x.completed).length / t.length * 100);
  });

  useEffect(() => {
    const update = () => {
      const t = getTasks();
      setPct(t.length ? Math.round(t.filter(x => x.completed).length / t.length * 100) : 0);
    };
    window.addEventListener('tasks-changed', update);
    return () => window.removeEventListener('tasks-changed', update);
  }, []);

  return (
    <div style={{ height: 2, background: 'var(--wg-border)', position: 'relative', flexShrink: 0 }}>
      <div style={{
        height: '100%',
        width: `${pct}%`,
        background: 'linear-gradient(90deg, var(--wg-accent), var(--wg-accent)88)',
        transition: 'width 0.4s ease',
        borderRadius: '0 2px 2px 0',
      }} />
    </div>
  );
}

export default function TitleBar() {
  const [pinned, setPinned] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKeyState] = useState(() => getAiKey());
  const [saved, setSaved] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const { themeId, themes, setThemeId } = useTheme();

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setShowSettings(false);
      }
    };
    if (showSettings) document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [showSettings]);

  const handleSaveKey = () => {
    setAiKey(apiKey.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const handleMinimize = async () => {
    const win = await getTauriWindow();
    await win?.minimize();
  };

  const handleClose = async () => {
    const win = await getTauriWindow();
    await win?.close();
  };

  const handleTogglePin = async () => {
    const win = await getTauriWindow();
    const next = !pinned;
    await win?.setAlwaysOnTop(next);
    setPinned(next);
  };

  return (
    <>
    <div
      data-tauri-drag-region
      onMouseDown={handleDragStart}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 12px 8px',
        background: 'transparent',
        cursor: 'grab',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{
          width: 7, height: 7, borderRadius: '50%',
          background: 'var(--wg-accent)',
          boxShadow: '0 0 5px var(--wg-accent)',
        }} />
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--wg-text-dim)', letterSpacing: 0.5 }}>
          TODO
        </span>
        {/* Theme switcher */}
        <div style={{ display: 'flex', gap: 4, marginLeft: 4, alignItems: 'center' }}>
          {/* Auto button */}
          <button
            onClick={() => setThemeId('auto')}
            title="跟随系统"
            style={{
              fontSize: 9, fontWeight: 700, lineHeight: 1,
              padding: '1px 4px', borderRadius: 4, border: 'none', cursor: 'pointer',
              background: themeId === 'auto' ? 'var(--wg-accent-bg)' : 'transparent',
              color: themeId === 'auto' ? 'var(--wg-accent)' : 'var(--wg-text-muted)',
              outline: themeId === 'auto' ? '1px solid var(--wg-accent-border)' : 'none',
              transition: 'all 0.2s',
            }}
          >A</button>
          {themes.map(t => (
            <button
              key={t.id}
              onClick={() => setThemeId(t.id)}
              title={t.name}
              style={{
                width: 10, height: 10, borderRadius: '50%', border: 'none', padding: 0,
                background: t.dot, cursor: 'pointer',
                outline: themeId === t.id ? `2px solid ${t.dot}` : 'none',
                outlineOffset: 1.5,
                opacity: themeId === t.id ? 1 : 0.45,
                transition: 'opacity 0.2s, outline 0.2s',
                flexShrink: 0,
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
              onMouseLeave={e => (e.currentTarget.style.opacity = themeId === t.id ? '1' : '0.45')}
            />
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 4, position: 'relative' }} ref={settingsRef}>
        <button
          onClick={() => setShowSettings(s => !s)}
          title="AI 设置"
          style={{ background:'none', border:'none', color: getAiKey() ? 'var(--wg-accent)' : 'var(--wg-text-muted)', cursor:'pointer', padding:3, borderRadius:4, display:'flex', alignItems:'center', transition:'color 0.2s' }}
        >
          <Settings size={12} />
        </button>

        {/* API Key settings popover */}
        {showSettings && (
          <div style={{
            position: 'absolute', top: 22, right: 0, zIndex: 200,
            background: 'var(--wg-bg)', border: '1px solid var(--wg-border)',
            borderRadius: 10, padding: '10px 12px', width: 240,
            boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
          }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--wg-text-dim)', marginBottom: 6, letterSpacing: 0.5 }}>DEEPSEEK API KEY</div>
            <input
              value={apiKey}
              onChange={e => setApiKeyState(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSaveKey(); }}
              placeholder="sk-..."
              type="password"
              style={{
                width: '100%', padding: '6px 8px', fontSize: 11,
                background: 'var(--wg-input)', color: 'var(--wg-text)',
                border: '1px solid var(--wg-accent-border)', borderRadius: 6,
                outline: 'none', boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <button
                onClick={handleSaveKey}
                style={{
                  flex: 1, padding: '5px 0', fontSize: 11, fontWeight: 600,
                  background: saved ? 'rgba(74,222,128,0.2)' : 'var(--wg-accent)',
                  color: saved ? '#4ade80' : 'white', border: 'none', borderRadius: 6, cursor: 'pointer',
                }}
              >
                {saved ? '✓ 已保存' : '保存'}
              </button>
              {apiKey && (
                <button
                  onClick={() => { setApiKeyState(''); setAiKey(''); }}
                  style={{ padding: '5px 8px', fontSize: 11, background: 'rgba(248,113,113,0.12)', color: '#f87171', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                >
                  清除
                </button>
              )}
            </div>
            <div style={{ fontSize: 9, color: 'var(--wg-text-muted)', marginTop: 6, lineHeight: 1.4 }}>
              配置后添加任务时自动识别优先级、分类和执行建议
            </div>
          </div>
        )}

        <button onClick={handleTogglePin} title={pinned ? '取消置顶' : '置顶'}
          style={{ background:'none', border:'none', color: pinned ? 'var(--wg-accent)' : 'var(--wg-text-muted)', cursor:'pointer', padding:3, borderRadius:4, display:'flex', alignItems:'center', transition:'color 0.2s' }}
        >
          {pinned ? <Pin size={12} /> : <PinOff size={12} />}
        </button>
        <button onClick={handleMinimize}
          style={{ background:'none', border:'none', color:'var(--wg-text-muted)', cursor:'pointer', padding:3, borderRadius:4, display:'flex', alignItems:'center', transition:'color 0.2s' }}
          onMouseEnter={e=>(e.currentTarget.style.color='rgba(255,200,0,0.8)')}
          onMouseLeave={e=>(e.currentTarget.style.color='var(--wg-text-muted)')}
        >
          <Minus size={12} />
        </button>
        <button onClick={handleClose}
          style={{ background:'none', border:'none', color:'var(--wg-text-muted)', cursor:'pointer', padding:3, borderRadius:4, display:'flex', alignItems:'center', transition:'color 0.2s' }}
          onMouseEnter={e=>(e.currentTarget.style.color='rgba(255,80,80,0.9)')}
          onMouseLeave={e=>(e.currentTarget.style.color='var(--wg-text-muted)')}
        >
          <X size={12} />
        </button>
      </div>
    </div>
    <ProgressBar />
    </>
  );
}
