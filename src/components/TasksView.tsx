import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Trash2, XCircle, GripVertical, Download, Search, X as XIcon, RefreshCw } from 'lucide-react';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import * as XLSX from 'xlsx';
import {
  getTasks, addTask, toggleTask, deleteTask, clearCompleted, updateTaskTitle, updateTaskAI, reorderTasks,
  getStreak, updateStreak,
} from '../storage';
import type { Task } from '../storage';
import { analyzeTask, getAiKey } from '../ai';

const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
async function invokeTauri(cmd: string, args?: Record<string, unknown>) {
  if (!isTauri) return;
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke(cmd, args);
}

const PRIORITY_COLOR: Record<string, string> = {
  high: '#f87171',
  medium: '#fb923c',
  low: '#4ade80',
  none: 'transparent',
};

const PRIORITY_LABEL: Record<string, string> = {
  high: '高',
  medium: '中',
  low: '低',
  none: '',
};

function parseDueDate(text: string): { cleaned: string; dueDate?: number } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const shortcuts: [RegExp, number][] = [
    [/\/(今天?|today)/i, 0],
    [/\/(明天?|tomorrow)/i, 1],
    [/\/(后天)/i, 2],
    [/\/(\d+)[天d]/, -1],
  ];
  for (const [re, offset] of shortcuts) {
    const m = text.match(re);
    if (m) {
      const days = offset === -1 ? parseInt(m[1]) : offset;
      const d = new Date(today.getTime() + days * 86400000);
      return { cleaned: text.replace(m[0], '').trim(), dueDate: d.getTime() };
    }
  }
  return { cleaned: text };
}

function formatDue(ts: number): { label: string; overdue: boolean; today: boolean } {
  const todayStart = new Date(); todayStart.setHours(0,0,0,0);
  const tomorrowStart = new Date(todayStart.getTime() + 86400000);
  if (ts < todayStart.getTime()) return { label: '已逾期', overdue: true, today: false };
  if (ts < tomorrowStart.getTime()) return { label: '今天', overdue: false, today: true };
  const days = Math.ceil((ts - todayStart.getTime()) / 86400000);
  if (days === 1) return { label: '明天', overdue: false, today: false };
  if (days <= 7) return { label: `${days}天后`, overdue: false, today: false };
  const d = new Date(ts);
  return { label: `${d.getMonth()+1}/${d.getDate()}`, overdue: false, today: false };
}

export default function TasksView() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');
  const [showInput, setShowInput] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [streak, setStreak] = useState(() => getStreak());
  const inputRef = useRef<HTMLInputElement>(null);
  const editRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // NLP + due date + repeat parsing
  const getParsed = (text: string) => {
    let title = text;
    let priority: Task['priority'] = 'none';
    let category = '';
    let repeat: Task['repeat'] = undefined;
    const tagMatch = text.match(/#(\S+)/);
    if (tagMatch) { category = tagMatch[1]; title = title.replace(tagMatch[0], ''); }
    if (text.includes('!!')) { priority = 'high'; title = title.replace('!!', ''); }
    else if (text.includes('!')) { priority = 'medium'; title = title.replace('!', ''); }
    if (text.includes('/\u6bcf\u5929')) { repeat = 'daily'; title = title.replace('/\u6bcf\u5929', ''); }
    else if (text.includes('/\u6bcf\u5468')) { repeat = 'weekly'; title = title.replace('/\u6bcf\u5468', ''); }
    const { cleaned, dueDate } = parseDueDate(title);
    return { title: cleaned.trim().replace(/\s+/g, ' '), priority, category, dueDate, repeat };
  };
  const parsed = getParsed(newTitle);

  useEffect(() => { setTasks(getTasks()); }, []);
  useEffect(() => { if (showInput) inputRef.current?.focus(); }, [showInput]);
  useEffect(() => { if (editingId) editRef.current?.focus(); }, [editingId]);
  useEffect(() => { if (showSearch) searchRef.current?.focus(); }, [showSearch]);

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    const task = addTask(parsed.title || newTitle.trim(), parsed.priority, parsed.category, parsed.dueDate, parsed.repeat);
    setTasks(prev => [task, ...prev]);
    setNewTitle('');
    setShowInput(false);

    // AI analysis in background (only if key is set and user didn't manually set priority/category)
    if (getAiKey() && parsed.priority === 'none' && !parsed.category) {
      setAnalyzingIds(prev => new Set(prev).add(task.id));
      analyzeTask(task.title).then(result => {
        if (result) {
          setTasks(updateTaskAI(task.id, result.priority, result.category, result.advice));
        }
        setAnalyzingIds(prev => { const s = new Set(prev); s.delete(task.id); return s; });
      });
    }
  };

  const handleEditStart = (task: Task) => {
    setEditingId(task.id);
    setEditingText(task.title);
  };

  const handleEditSave = () => {
    if (!editingId) return;
    if (editingText.trim()) setTasks(updateTaskTitle(editingId, editingText.trim()));
    setEditingId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleAdd();
    if (e.key === 'Escape') { setShowInput(false); setNewTitle(''); }
  };

  const handleToggle = (id: string) => {
    const task = tasks.find(t => t.id === id);
    const wasCompleted = task?.completed;
    const newTasks = toggleTask(id);
    if (!wasCompleted) {
      // Update streak when completing any task
      setStreak(updateStreak());
      // Auto-create next occurrence for recurring tasks
      if (task?.repeat) {
        const interval = task.repeat === 'daily' ? 86400000 : 7 * 86400000;
        const baseDue = task.dueDate && task.dueDate > Date.now() ? task.dueDate : Date.now();
        const next = addTask(task.title, task.priority, task.category, baseDue + interval, task.repeat);
        setTasks([next, ...newTasks]);
        return;
      }
    }
    setTasks(newTasks);
  };

  const handleDelete = (id: string) => setTasks(deleteTask(id));

  const handleClearDone = () => setTasks(clearCompleted());

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setTasks(prev => {
      const oldIdx = prev.findIndex(t => t.id === active.id);
      const newIdx = prev.findIndex(t => t.id === over.id);
      const reordered = arrayMove(prev, oldIdx, newIdx);
      reorderTasks(reordered);
      return reordered;
    });
  };

  const handleExport = () => {
    const PRIORITY_ZH: Record<string, string> = { high: '高', medium: '中', low: '低', none: '-' };
    const data = tasks.map((t, i) => ({
      '序号': i + 1,
      '标题': t.title,
      '优先级': PRIORITY_ZH[t.priority] ?? '-',
      '分类': t.category || '-',
      '截止日期': t.dueDate ? new Date(t.dueDate).toLocaleDateString('zh-CN') : '-',
      '状态': t.completed ? '✓ 已完成' : '待完成',
      'AI建议': t.aiAdvice || '-',
      '创建时间': new Date(t.createdAt).toLocaleString('zh-CN'),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [{ wch: 5 }, { wch: 32 }, { wch: 8 }, { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 40 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '任务列表');
    const date = new Date().toLocaleDateString('zh-CN').replace(/\//g, '-');
    XLSX.writeFile(wb, `TODO_${date}.xlsx`);
  };

  const filtered = tasks.filter(t => {
    if (filter === 'active' && t.completed) return false;
    if (filter === 'done' && !t.completed) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
    }
    return true;
  });

  const activeCount = tasks.filter(t => !t.completed).length;
  const doneCount = tasks.filter(t => t.completed).length;

  // Update macOS Dock badge whenever active count changes
  useEffect(() => {
    invokeTauri('set_dock_badge', { count: activeCount });
  }, [activeCount]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '0 12px 12px' }}
    >
      {/* Stats row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--wg-text)', lineHeight: 1 }}>{activeCount}</span>
          <span style={{ fontSize: 11, color: 'var(--wg-text-dim)' }}>项待完成</span>
          {streak.count >= 2 && (
            <span style={{ fontSize: 11, color: '#fb923c', display: 'flex', alignItems: 'center', gap: 2, marginLeft: 4 }} title={`连续 ${streak.count} 天完成任务`}>
              🔥 {streak.count}天
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {doneCount > 0 && (
            <button onClick={handleClearDone} style={{ background: 'none', border: 'none', color: 'var(--wg-text-muted)', fontSize: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}
              onMouseEnter={e => (e.currentTarget.style.color = 'rgba(248,113,113,0.7)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--wg-text-muted)')}
            >
              <XCircle size={10} /> 清除已完成
            </button>
          )}
          <button onClick={() => { setShowSearch(s => !s); if (showSearch) setSearchQuery(''); }} title="搜索" style={{ background: 'none', border: 'none', color: showSearch ? 'var(--wg-accent)' : 'var(--wg-text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '2px 4px', borderRadius: 4, transition: 'color 0.2s' }}>
            <Search size={11} />
          </button>
          {tasks.length > 0 && (
            <button onClick={handleExport} title="导出 Excel" style={{ background: 'none', border: 'none', color: 'var(--wg-text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, padding: '2px 4px', borderRadius: 4 }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--wg-accent)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--wg-text-muted)')}
            >
              <Download size={11} /> 导出
            </button>
          )}
        </div>
      </div>

      {/* Search bar */}
      {showSearch && (
        <div style={{ position: 'relative', marginBottom: 8 }}>
          <Search size={11} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--wg-text-muted)', pointerEvents: 'none' }} />
          <input
            ref={searchRef}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            onKeyDown={e => { if (e.key === 'Escape') { setShowSearch(false); setSearchQuery(''); } }}
            placeholder="搜索任务或分类…"
            style={{
              width: '100%', padding: '6px 28px 6px 26px', fontSize: 12,
              background: 'var(--wg-input)', color: 'var(--wg-text)',
              border: '1px solid var(--wg-accent-border)', borderRadius: 8,
              outline: 'none', boxSizing: 'border-box',
            }}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--wg-text-muted)', cursor: 'pointer', display: 'flex', padding: 2 }}>
              <XIcon size={11} />
            </button>
          )}
        </div>
      )}

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
        {(['all', 'active', 'done'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '4px 10px', borderRadius: 20, border: 'none',
              background: filter === f ? 'var(--wg-accent-bg)' : 'var(--wg-card)',
              color: filter === f ? 'var(--wg-accent)' : 'var(--wg-text-dim)',
              fontSize: 11, fontWeight: filter === f ? 600 : 400,
              cursor: 'pointer', transition: 'all 0.2s',
            }}
          >
            {{ all: '全部', active: '待完成', done: '已完成' }[f]}
          </button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--wg-text-muted)', alignSelf: 'center' }}>
          {filtered.length}/{tasks.length}
        </span>
      </div>

      {/* Add input */}
      <AnimatePresence>
        {showInput && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden', marginBottom: 8 }}
          >
            <div style={{ position: 'relative', display: 'flex', gap: 6 }}>
              <input
                ref={inputRef}
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="任务 #标签 ! !! /今 /3天 /每天 /每周"
                style={{
                  flex: 1, padding: '8px 10px',
                  background: 'var(--wg-input)',
                  border: '1px solid var(--wg-accent-border)',
                  borderRadius: 9, color: 'var(--wg-text)',
                  fontSize: 12, outline: 'none',
                  boxShadow: '0 0 0 2px var(--wg-accent-bg)',
                  userSelect: 'text',
                }}
              />
              <button
                onClick={handleAdd}
                disabled={!newTitle.trim()}
                style={{
                  padding: '8px 10px',
                  background: newTitle.trim() ? 'var(--wg-accent)' : 'var(--wg-card)',
                  border: 'none', borderRadius: 9, color: 'white',
                  cursor: newTitle.trim() ? 'pointer' : 'not-allowed',
                  display: 'flex', alignItems: 'center',
                }}
              >
                <Plus size={14} />
              </button>
            </div>
            {(parsed.priority !== 'none' || parsed.category || parsed.dueDate) && (
              <div style={{ display: 'flex', gap: 4, marginTop: 5, paddingLeft: 2, flexWrap: 'wrap' }}>
                {parsed.priority !== 'none' && (
                  <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 10, background: `${PRIORITY_COLOR[parsed.priority]}22`, color: PRIORITY_COLOR[parsed.priority], border: `1px solid ${PRIORITY_COLOR[parsed.priority]}44` }}>
                    {PRIORITY_LABEL[parsed.priority]}优先级
                  </span>
                )}
                {parsed.category && (
                  <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 10, background: 'var(--wg-tag-bg)', color: 'var(--wg-tag-text)', border: '1px solid var(--wg-accent-border)' }}>
                    #{parsed.category}
                  </span>
                )}
                {parsed.dueDate && (
                  <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 10, background: 'rgba(251,191,36,0.12)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.3)' }}>
                    📅 {formatDue(parsed.dueDate).label}
                  </span>
                )}
                {parsed.repeat && (
                  <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 10, background: 'rgba(74,222,128,0.1)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.25)', display: 'flex', alignItems: 'center', gap: 3 }}>
                    🔄 {parsed.repeat === 'daily' ? '每天重复' : '每周重复'}
                  </span>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add button */}
      {!showInput && (
        <button
          onClick={() => setShowInput(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '7px 10px', marginBottom: 8,
            background: 'var(--wg-accent-bg)',
            border: '1px dashed var(--wg-accent-border)',
            borderRadius: 9, color: 'var(--wg-accent)',
            cursor: 'pointer', fontSize: 12, fontWeight: 500,
            transition: 'all 0.2s', width: '100%',
          }}
        >
          <Plus size={13} /> 添加任务
        </button>
      )}

      {/* Task list */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
        {filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ textAlign: 'center', padding: '30px 0', color: 'var(--wg-text-muted)', fontSize: 12 }}
          >
            <div style={{ fontSize: 28, marginBottom: 8 }}>{filter === 'done' ? '🎉' : '✨'}</div>
            {filter === 'done' ? '暂无已完成任务' : filter === 'active' ? '全部搞定！' : '点击上方按钮添加第一个任务'}
          </motion.div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={filtered.map(t => t.id)} strategy={verticalListSortingStrategy}>
              <AnimatePresence initial={false}>
                {filtered.map(task => (
                  <SortableTaskItem
                    key={task.id}
                    task={task}
                    isEditing={editingId === task.id}
                    isAnalyzing={analyzingIds.has(task.id)}
                    editingText={editingText}
                    editRef={editRef}
                    onEditStart={handleEditStart}
                    onEditChange={setEditingText}
                    onEditSave={handleEditSave}
                    onToggle={handleToggle}
                    onDelete={handleDelete}
                  />
                ))}
              </AnimatePresence>
            </SortableContext>
          </DndContext>
        )}
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes checkPop { 0%{transform:scale(1)} 40%{transform:scale(1.4)} 100%{transform:scale(1)} }
        @keyframes burst0 { 0%{transform:translate(-50%,-50%) scale(1);opacity:1} 100%{transform:translate(calc(-50% + 14px),calc(-50% - 14px)) scale(0);opacity:0} }
        @keyframes burst1 { 0%{transform:translate(-50%,-50%) scale(1);opacity:1} 100%{transform:translate(calc(-50% + 16px),calc(-50% + 6px)) scale(0);opacity:0} }
        @keyframes burst2 { 0%{transform:translate(-50%,-50%) scale(1);opacity:1} 100%{transform:translate(calc(-50% - 14px),calc(-50% + 14px)) scale(0);opacity:0} }
        @keyframes burst3 { 0%{transform:translate(-50%,-50%) scale(1);opacity:1} 100%{transform:translate(calc(-50% - 16px),calc(-50% - 6px)) scale(0);opacity:0} }
        @keyframes burst4 { 0%{transform:translate(-50%,-50%) scale(1);opacity:1} 100%{transform:translate(calc(-50% + 4px),calc(-50% - 18px)) scale(0);opacity:0} }
        input::placeholder { color: var(--wg-text-muted); }
        input:focus { outline: none; }
        input { user-select: text !important; }
      `}</style>
    </motion.div>
  );
}

type TaskItemProps = {
  task: Task;
  isEditing: boolean;
  isAnalyzing: boolean;
  editingText: string;
  editRef: React.RefObject<HTMLInputElement | null>;
  onEditStart: (t: Task) => void;
  onEditChange: (v: string) => void;
  onEditSave: () => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  dragHandleListeners?: Record<string, unknown>;
};

function SortableTaskItem(props: Omit<TaskItemProps, 'dragHandleListeners'>) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.task.id });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 999 : undefined,
      }}
      {...attributes}
    >
      <TaskItem {...props} dragHandleListeners={listeners} />
    </div>
  );
}

function TaskItem({
  task, isEditing, isAnalyzing, editingText, editRef,
  onEditStart, onEditChange, onEditSave,
  onToggle, onDelete, dragHandleListeners,
}: TaskItemProps) {
  const [hovered, setHovered] = useState(false);
  const [burst, setBurst] = useState(false);
  const prevCompleted = useRef(task.completed);
  const priorityColor = PRIORITY_COLOR[task.priority] || PRIORITY_COLOR.none;
  const hasPriority = task.priority && task.priority !== 'none';
  const hasCategory = task.category && task.category !== '';
  const due = task.dueDate ? formatDue(task.dueDate) : null;

  useEffect(() => {
    if (!prevCompleted.current && task.completed) {
      setBurst(true);
      setTimeout(() => setBurst(false), 700);
    }
    prevCompleted.current = task.completed;
  }, [task.completed]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.18 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '7px 8px',
        background: hovered ? 'var(--wg-card-hover)' : 'var(--wg-card)',
        borderRadius: 9,
        border: `1px solid ${due?.overdue && !task.completed ? 'rgba(248,113,113,0.25)' : 'var(--wg-border)'}`,
        transition: 'background 0.15s',
        cursor: 'default',
      }}
    >
      {/* Drag handle */}
      <div
        {...(dragHandleListeners as React.HTMLAttributes<HTMLDivElement>)}
        style={{
          color: hovered ? 'var(--wg-text-muted)' : 'transparent',
          cursor: 'grab', display: 'flex', alignItems: 'center',
          flexShrink: 0, transition: 'color 0.15s', touchAction: 'none',
        }}
      >
        <GripVertical size={12} />
      </div>

      {/* Priority indicator */}
      <div style={{
        width: 3, height: 28, borderRadius: 2,
        background: hasPriority ? priorityColor : 'var(--wg-border)',
        flexShrink: 0,
      }} />

      {/* Checkbox + burst */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <button onClick={() => onToggle(task.id)} style={{
          width: 18, height: 18, borderRadius: 5,
          border: task.completed ? '2px solid var(--wg-accent)' : '2px solid var(--wg-text-muted)',
          background: task.completed ? 'var(--wg-accent)' : 'transparent',
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: burst ? 'checkPop 0.3s ease' : 'none',
          transition: 'background 0.15s, border-color 0.15s',
        }}>
          {task.completed && <Check size={10} strokeWidth={3} color="white" />}
        </button>
        {burst && ['#a78bfa','#fb923c','#4ade80','#f472b6','#60a5fa'].map((c, i) => (
          <span key={i} style={{
            position: 'absolute', top: '50%', left: '50%',
            width: 5, height: 5, borderRadius: '50%', background: c,
            animation: `burst${i} 0.6s ease-out forwards`,
            pointerEvents: 'none',
          }} />
        ))}
      </div>

      {/* Title + meta */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {isEditing ? (
          <input
            ref={editRef}
            value={editingText}
            onChange={e => onEditChange(e.target.value)}
            onBlur={onEditSave}
            onKeyDown={e => { if (e.key === 'Enter') onEditSave(); if (e.key === 'Escape') onEditSave(); }}
            style={{
              width: '100%', fontSize: 12, fontWeight: 500,
              background: 'var(--wg-input)', color: 'var(--wg-text)',
              border: '1px solid var(--wg-accent-border)', borderRadius: 5,
              padding: '1px 5px', outline: 'none',
            }}
          />
        ) : (
          <div
            onDoubleClick={() => onEditStart(task)}
            title="双击修改"
            style={{
              fontSize: 12, fontWeight: 500,
              color: task.completed ? 'var(--wg-done-text)' : 'var(--wg-text)',
              textDecoration: task.completed ? 'line-through' : 'none',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              transition: 'color 0.15s', cursor: 'text',
            }}
          >
            {task.title}
          </div>
        )}
        <div style={{ display: 'flex', gap: 4, marginTop: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          {isAnalyzing ? (
            <span style={{ fontSize: 10, color: 'var(--wg-text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
              <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', border: '1.5px solid var(--wg-accent)', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite' }} />
              AI 分析中…
            </span>
          ) : (
            <>
              {hasCategory && (
                <span style={{ fontSize: 10, color: 'var(--wg-tag-text)', background: 'var(--wg-tag-bg)', padding: '0px 5px', borderRadius: 8 }}>
                  #{task.category}
                </span>
              )}
              {task.aiAdvice && !task.completed && (
                <span style={{ fontSize: 10, color: 'var(--wg-text-muted)', fontStyle: 'italic' }} title={task.aiAdvice}>
                  💡 {task.aiAdvice.length > 20 ? task.aiAdvice.slice(0, 20) + '…' : task.aiAdvice}
                </span>
              )}
              {due && !task.completed && (
                <span style={{
                  fontSize: 10, padding: '0px 5px', borderRadius: 8,
                  color: due.overdue ? '#f87171' : due.today ? '#fbbf24' : 'var(--wg-text-muted)',
                  background: due.overdue ? 'rgba(248,113,113,0.1)' : due.today ? 'rgba(251,191,36,0.1)' : 'transparent',
                }}>
                  {due.overdue ? '⚠️' : '📅'} {due.label}
                </span>
              )}
              {task.repeat && (
                <span style={{ fontSize: 10, color: '#4ade80', display: 'flex', alignItems: 'center', gap: 2 }} title={task.repeat === 'daily' ? '每天重复' : '每周重复'}>
                  <RefreshCw size={9} /> {task.repeat === 'daily' ? '每天' : '每周'}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Delete */}
      <button onClick={() => onDelete(task.id)} style={{
        background: 'none', border: 'none',
        color: hovered ? 'rgba(248,113,113,0.7)' : 'transparent',
        cursor: 'pointer', padding: 2, borderRadius: 4,
        display: 'flex', transition: 'color 0.15s', flexShrink: 0,
      }}>
        <Trash2 size={12} />
      </button>
    </motion.div>
  );
}
