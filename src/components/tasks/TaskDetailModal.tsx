import React, { useState, useEffect } from 'react';
import { Task, Subtask } from '../../types';
import { 
  X, 
  Calendar, 
  Sparkles, 
  Clock, 
  CheckCircle, 
  Plus, 
  AlertTriangle, 
  Zap,
  Tag
} from 'lucide-react';

interface TaskDetailModalProps {
  task: Task | null;
  onClose: () => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, id: string, isCompleted: boolean) => void;
  onGenerateBreakdown: (taskId: string) => Promise<void>;
  onUpdateTask?: (id: string, updates: Partial<Task>) => Promise<Task>;
  isAIWorking: boolean;
}

export default function TaskDetailModal({
  task,
  onClose,
  onAddSubtask,
  onToggleSubtask,
  onGenerateBreakdown,
  onUpdateTask,
  isAIWorking
}: TaskDetailModalProps) {
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  
  const [schedDate, setSchedDate] = useState('');
  const [schedTime, setSchedTime] = useState('');

  useEffect(() => {
    if (task) {
      if (task.scheduledStart) {
        const d = new Date(task.scheduledStart);
        const pad = (n: number) => n.toString().padStart(2, '0');
        setSchedDate(d.toISOString().split('T')[0]);
        setSchedTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
      } else {
        setSchedDate(new Date().toISOString().split('T')[0]);
        setSchedTime('09:00');
      }
    }
  }, [task?.id, task?.scheduledStart]);

  if (!task) return null;

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSubtaskTitle.trim()) {
      onAddSubtask(task.id, newSubtaskTitle.trim());
      setNewSubtaskTitle('');
    }
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (schedDate && schedTime && onUpdateTask && task) {
      const [year, month, day] = schedDate.split('-').map(Number);
      const [hours, minutes] = schedTime.split(':').map(Number);
      const start = new Date(year, month - 1, day, hours, minutes, 0, 0);
      const end = new Date(start.getTime() + (task.estimatedMinutes || 60) * 60 * 1000);
      onUpdateTask(task.id, {
        scheduledStart: start.toISOString(),
        scheduledEnd: end.toISOString()
      });
    }
  };

  const handleUnschedule = () => {
    if (onUpdateTask && task) {
      onUpdateTask(task.id, {
        scheduledStart: null as any,
        scheduledEnd: null as any
      });
    }
  };

  const formattedDeadline = task.deadline 
    ? new Date(task.deadline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
    : 'No deadline specified';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay backdrop */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose}></div>

      {/* Sheet Container */}
      <div className="relative w-full max-w-2xl rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.1)] shadow-2xl p-6 overflow-hidden flex flex-col max-h-[90vh] z-10 animate-fade-in text-white">
        
        {/* Decorative corner glow */}
        <div className="absolute -top-12 -right-12 w-40 h-40 bg-[#7C3AED]/10 rounded-full blur-2xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-[rgba(255,255,255,0.06)] pb-4 mb-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1.5">
              <span className="font-mono text-[10px] bg-[#7C3AED]/20 text-[#A855F7] border border-[#7C3AED]/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                {task.category || 'personal'}
              </span>
              <span className="font-mono text-[10px] bg-[#0A0A0F] text-[#94A3B8] border border-[rgba(255,255,255,0.06)] px-2 py-0.5 rounded-full">
                {task.priority} Priority
              </span>
            </div>
            <h3 className="font-sans font-bold text-base text-white pr-6">{task.title}</h3>
            {task.description && (
              <p className="font-sans text-xs text-[#94A3B8] mt-2 leading-relaxed">{task.description}</p>
            )}
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1A1A24] text-[#94A3B8] hover:text-white border border-[rgba(255,255,255,0.06)] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-6">
          
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 rounded-xl bg-[#0A0A0F]/60 border border-[rgba(255,255,255,0.04)] font-sans text-xs">
            <div className="flex items-center space-x-2.5 text-[#94A3B8]">
              <Calendar className="w-4 h-4 text-[#06B6D4]" />
              <div>
                <p className="font-mono text-[9px] uppercase text-gray-500">Deadline Target</p>
                <p className="text-white font-medium mt-0.5">{formattedDeadline}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2.5 text-[#94A3B8]">
              <Clock className="w-4 h-4 text-[#7C3AED]" />
              <div>
                <p className="font-mono text-[9px] uppercase text-gray-500">Duration Allocation</p>
                <p className="text-white font-medium mt-0.5">{task.estimatedMinutes || 30} minutes focus</p>
              </div>
            </div>
          </div>

          {/* Manual Scheduling Section */}
          <div className="p-4.5 rounded-xl border border-[rgba(124,58,237,0.15)] bg-gradient-to-br from-[#111118] to-[#0A0A0F] shadow-inner relative overflow-hidden">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center space-x-2">
                <Calendar className="w-4.5 h-4.5 text-[#7C3AED]" />
                <h4 className="font-sans font-bold text-xs text-white">Study Block Timeblock Lock</h4>
              </div>
              {task.scheduledStart && (
                <button
                  type="button"
                  onClick={handleUnschedule}
                  className="px-2.5 py-1 rounded bg-[#EF4444]/10 hover:bg-[#EF4444]/25 text-[#EF4444] border border-[#EF4444]/20 text-[10px] font-mono font-semibold transition-all duration-200 cursor-pointer"
                >
                  Unschedule
                </button>
              )}
            </div>

            {task.scheduledStart ? (
              <div className="p-3 rounded-lg bg-[#10B981]/10 border border-[#10B981]/20 flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs font-sans">
                <div className="space-y-0.5">
                  <p className="text-[#94A3B8] font-mono text-[9px] uppercase">LOCKED INTO TIMELINE:</p>
                  <p className="text-white font-semibold">
                    {new Date(task.scheduledStart).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    {' - '}
                    {task.scheduledEnd ? new Date(task.scheduledEnd).toLocaleTimeString([], { timeStyle: 'short' }) : ''}
                  </p>
                </div>
                <span className="mt-2 sm:mt-0 font-mono text-[9px] uppercase text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/30 px-2.5 py-1 rounded-full inline-block text-center font-bold">
                  ● Scheduled Active
                </span>
              </div>
            ) : (
              <form onSubmit={handleScheduleSubmit} className="space-y-3">
                <p className="text-[11px] text-[#94A3B8] font-sans">
                  Schedule this specific study assignment into a dedicated time block so that it locks in place and updates your daily AI sync.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[#94A3B8] text-[10px] uppercase font-mono mb-1">Target Date</label>
                    <input 
                      type="date"
                      required
                      value={schedDate}
                      onChange={(e) => setSchedDate(e.target.value)}
                      className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#7C3AED]/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[#94A3B8] text-[10px] uppercase font-mono mb-1">Start Time</label>
                    <input 
                      type="time"
                      required
                      value={schedTime}
                      onChange={(e) => setSchedTime(e.target.value)}
                      className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#7C3AED]/60"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={!schedDate || !schedTime}
                      className="w-full py-2 rounded-lg bg-[#7C3AED] hover:bg-[#7C3AED]/85 text-xs font-semibold text-white transition-all border border-[#7C3AED]/20 shadow-lg shadow-[#7C3AED]/25 disabled:opacity-40 cursor-pointer"
                    >
                      Lock Schedule Block
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* AI Task breakdown controller */}
          <div className="p-4.5 rounded-xl border border-[rgba(6,182,212,0.15)] bg-gradient-to-br from-[#111118] to-[#0A0A0F] shadow-inner relative overflow-hidden">
            {/* Absolute vector details */}
            <div className="absolute top-2 right-2 w-16 h-16 bg-[#06B6D4]/5 rounded-full blur-xl" />

            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4.5 h-4.5 text-[#06B6D4] animate-pulse" />
                <h4 className="font-sans font-bold text-xs text-white">Gemini Breakdown Planner</h4>
              </div>
              <button
                onClick={() => onGenerateBreakdown(task.id)}
                disabled={isAIWorking}
                className="px-3.5 py-1.5 rounded-lg bg-[#06B6D4] hover:bg-[#06B6D4]/80 text-[10px] font-mono font-bold text-[#0A0A0F] tracking-wide shadow-lg shadow-[#06B6D4]/20 disabled:opacity-40 transition-all duration-200"
              >
                {isAIWorking ? 'Planning...' : 'Generate Steps'}
              </button>
            </div>

            {task.aiBreakdown ? (
              <div className="space-y-4 font-sans text-xs">
                {/* Safe Start block */}
                <div className="p-3 rounded-lg bg-[#7C3AED]/10 border border-[#7C3AED]/20 flex items-center justify-between">
                  <span className="text-[#94A3B8] font-medium flex items-center space-x-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#A855F7]" />
                    <span>LATEST SAFE LAUNCH TIME:</span>
                  </span>
                  <span className="font-mono text-white font-bold bg-[#1A1A24] px-2 py-0.5 rounded border border-[rgba(255,255,255,0.06)]">
                    {new Date(task.aiBreakdown.startBy).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </div>

                {/* Coaching Tips */}
                {task.aiBreakdown.tips && task.aiBreakdown.tips.length > 0 && (
                  <div className="space-y-1 bg-[#0A0A0F]/60 p-3 rounded-lg border border-[rgba(255,255,255,0.03)]">
                    <p className="font-mono text-[10px] text-[#06B6D4] uppercase tracking-wider font-semibold">COACH TIPS FOR SUCCESS:</p>
                    <ul className="list-disc pl-4 space-y-1 text-[#94A3B8] text-[11px] leading-relaxed">
                      {task.aiBreakdown.tips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-[#94A3B8] font-sans leading-relaxed">
                Unlock structured step-by-step phases, timing limits, and a computed safe study roadmap generated by Gemini.
              </p>
            )}
          </div>

          {/* Subtasks checklist segment */}
          <div className="space-y-3">
            <h4 className="font-sans font-bold text-xs text-white">Interactive Steps Checklist</h4>
            
            {task.subtasks.length === 0 ? (
              <p className="font-sans text-xs text-[#94A3B8] py-2">No steps listed. Generate an AI breakdown or add a step manually below.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {task.subtasks.sort((a,b) => a.order - b.order).map((sub) => (
                  <label 
                    key={sub.id}
                    className={`flex items-center space-x-3 p-2.5 rounded-lg border transition-all cursor-pointer ${
                      sub.isCompleted 
                        ? 'bg-[#0A0A0F]/50 border-[rgba(255,255,255,0.02)] opacity-60' 
                        : 'bg-[#1A1A24] border-[rgba(255,255,255,0.05)] hover:border-[#7C3AED]/20'
                    }`}
                  >
                    <input 
                      type="checkbox"
                      checked={sub.isCompleted}
                      onChange={(e) => onToggleSubtask(task.id, sub.id, e.target.checked)}
                      className="rounded border-[rgba(255,255,255,0.2)] bg-[#0A0A0F] text-[#7C3AED] focus:ring-[#7C3AED] h-4 w-4"
                    />
                    <span className={`font-sans text-xs ${sub.isCompleted ? 'line-through text-[#94A3B8]' : 'text-white'}`}>
                      {sub.title}
                    </span>
                  </label>
                ))}
              </div>
            )}

            {/* Quick manual subtask input */}
            <form onSubmit={handleAddSub} className="flex items-center space-x-2 mt-2">
              <input 
                type="text"
                placeholder="Enter custom checklist step..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                className="flex-1 rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7C3AED]/60 placeholder-[#475569]"
              />
              <button 
                type="submit"
                className="p-2 rounded-lg bg-[#7C3AED] hover:bg-[#7C3AED]/80 text-white transition-colors border border-[#7C3AED]/20 shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-[rgba(255,255,255,0.06)] pt-4 mt-4 flex justify-between items-center text-xs font-mono text-[#94A3B8]">
          <span>LMT SYSTEM ID: {task.id}</span>
          <button 
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#1A1A24] to-[#111118] hover:text-white border border-[rgba(255,255,255,0.08)] transition-all"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}
