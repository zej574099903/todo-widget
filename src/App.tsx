import { ThemeProvider, useTheme } from './ThemeContext';
import TitleBar from './components/TitleBar';
import TasksView from './components/TasksView';

function AppInner() {
  const { theme } = useTheme();
  return (
    <div style={{
      ...(theme.vars as React.CSSProperties),
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--wg-bg)',
      backdropFilter: 'blur(32px)',
      WebkitBackdropFilter: 'blur(32px)',
      borderRadius: 16,
      border: '1px solid var(--wg-border)',
      boxShadow: 'var(--wg-shadow), 0 0 0 0.5px rgba(255,255,255,0.04)',
      overflow: 'hidden',
      transition: 'background 0.3s, border-color 0.3s',
    }}>
      <TitleBar />
      <TasksView />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}
