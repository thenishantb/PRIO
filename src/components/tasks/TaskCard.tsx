import React, { useEffect, useState } from 'react';
import { Task } from '../../types';
import { Clock, CheckSquare, AlertTriangle, Play, CheckCircle2, ChevronRight, Zap, Trash2 } from 'lucide-react';

interface TaskCardProps {
  key?: string | number;
  task: Task;
  onSelect: (task: Task) => void | any;
  onComplete: (id: string) => void | any;
  onDelete?: (id: string) => void | any;
}

export default function TaskCard({ task, onSelect, onComplete, onDelete }: TaskCardProps) {
  const [timeLeft, setTimeLeft] = useState('');

  // Calculate live deadline countdown
  useEffect(() => {
    if (task.status === 'COMPLETED') {
      setTimeLeft('Completed');
      return;
    }

    if (!task.deadline) {
      setTimeLeft('No deadline set');
      return;
    }

    const updateCountdown = () => {
      const now = new Date().getTime();
      const deadline = new Date(task.deadline!).getTime();
      const diff = deadline - now;

      if (diff <= 0) {
        setTimeLeft('Overdue');
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        setTimeLeft(`${days}d ${hours}h left`);
      } else if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m left`);
      } else {
        setTimeLeft(`${minutes}m left`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60000); // update every minute
    return () => clearInterval(interval);
  }, [task.deadline, task.status]);

  // Priority color styles
  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return 'bg-[#EF4444]/15 border-[#EF4444]/30 text-[#EF4444]';
      case 'HIGH': return 'bg-[#F59E0B]/15 border-[#F59E0B]/30 text-[#F59E0B]';
      case 'MEDIUM': return 'bg-[#7C3AED]/15 border-[#7C3AED]/30 text-[#A855F7]';
      default: return 'bg-[#94A3B8]/10 border-transparent text-[#94A3B8]';
    }
  };

  // Subtask progress calculation
  const completedSubs = task.subtasks.filter(s => s.isCompleted).length;
  const totalSubs = task.subtasks.length;
  const progressPercent = totalSubs > 0 ? Math.round((completedSubs / totalSubs) * 100) : 0;

  // AI Risk assessment styling
  const riskScore = task.aiRiskScore || 0;
  const getRiskColor = (score: number) => {
    if (score > 0.7) return 'bg-[#EF4444]'; // High Risk Red
    if (score > 0.4) return 'bg-[#F59E0B]'; // Medium Risk Amber
    return 'bg-[#10B981]'; // Safe Green
  };

  const getRiskText = (score: number) => {
    if (score > 0.7) return 'CRITICAL RISK';
    if (score > 0.4) return 'MEDIUM RISK';
    return 'SAFE LIMIT';
  };

  return (
    <div className="group rounded-xl bg-[#111118] border border-[rgba(255,255,255,0.08)] hover:border-[#7C3AED]/40 transition-all duration-300 p-4.5 relative overflow-hidden flex flex-col justify-between shadow-lg h-full">
      {/* Accent glow on hover */}
      <div className="absolute top-0 right-0 w-16 h-16 bg-[#7C3AED]/5 rounded-full blur-xl group-hover:bg-[#7C3AED]/10 transition-colors" />

      <div>
        {/* Card Header Info */}
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-[9px] uppercase tracking-widest text-[#94A3B8] px-1.5 py-0.5 rounded bg-[#0A0A0F] border border-[rgba(255,255,255,0.04)]">
            {task.category || 'personal'}
          </span>
          <span className={`font-mono text-[9px] font-bold px-2 py-0.5 rounded border ${getPriorityStyle(task.priority)}`}>
            {task.priority}
          </span>
        </div>

        {/* Title and Description */}
        <div className="cursor-pointer" onClick={() => onSelect(task)}>
          <h4 className={`font-sans font-bold text-xs text-white leading-snug group-hover:text-[#06B6D4] transition-colors ${task.status === 'COMPLETED' ? 'line-through opacity-40' : ''}`}>
            {task.title}
          </h4>
          {task.description && (
            <p className="font-sans text-[11px] text-[#94A3B8] mt-1.5 line-clamp-2 leading-relaxed">
              {task.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-3 pt-3 border-t border-[rgba(255,255,255,0.04)]">
        {/* Countdown and checklist */}
        <div className="flex items-center justify-between text-[11px] text-[#94A3B8] font-sans">
          <span className="flex items-center space-x-1 font-mono text-[10px] text-white">
            <Clock className="w-3.5 h-3.5 text-[#06B6D4]" />
            <span className={timeLeft === 'Overdue' ? 'text-[#EF4444] font-bold animate-pulse' : ''}>
              {timeLeft}
            </span>
          </span>

          {totalSubs > 0 && (
            <span className="flex items-center space-x-1 text-[10px] font-mono">
              <CheckSquare className="w-3.5 h-3.5 text-[#10B981]" />
              <span>{completedSubs}/{totalSubs} steps</span>
            </span>
          )}
        </div>

        {/* Subtask progress bar */}
        {totalSubs > 0 && (
          <div className="w-full h-1 bg-[#0A0A0F] rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#10B981] to-[#06B6D4] rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        {/* AI Risk Indicator */}
        {task.status !== 'COMPLETED' && task.deadline && (
          <div className="p-2 rounded-lg bg-[#0A0A0F]/60 border border-[rgba(255,255,255,0.03)]">
            <div className="flex items-center justify-between text-[9px] font-mono mb-1">
              <span className="text-[#94A3B8]">AI DEADLINE BUFFER RATIO:</span>
              <span className={`font-semibold ${riskScore > 0.7 ? 'text-[#EF4444]' : riskScore > 0.4 ? 'text-[#F59E0B]' : 'text-[#10B981]'}`}>
                {getRiskText(riskScore)} ({Math.round(riskScore * 100)}%)
              </span>
            </div>
            <div className="w-full h-1 bg-[#1A1A24] rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${getRiskColor(riskScore)}`}
                style={{ width: `${riskScore * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Action button row */}
        <div className="flex items-center justify-between pt-1">
          <button 
            onClick={() => onSelect(task)}
            className="text-[11px] font-sans text-[#94A3B8] hover:text-white transition-colors flex items-center"
          >
            <span>Explore Details</span>
            <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
          </button>

          {task.status !== 'COMPLETED' ? (
            <button
              onClick={() => onComplete(task.id)}
              className="px-2.5 py-1 rounded bg-[#10B981]/10 hover:bg-[#10B981]/25 text-[#10B981] border border-[#10B981]/20 text-[10px] font-mono font-semibold transition-all duration-200"
            >
              Mark Complete
            </button>
          ) : (
            onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(task.id);
                }}
                className="px-2.5 py-1 rounded bg-[#EF4444]/10 hover:bg-[#EF4444]/25 text-[#EF4444] border border-[#EF4444]/20 text-[10px] font-mono font-semibold transition-all duration-200 flex items-center space-x-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
