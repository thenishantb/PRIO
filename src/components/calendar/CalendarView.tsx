import React, { useEffect, useState } from 'react';
import { Task, TimeBlock } from '../../types';
import { Calendar as CalendarIcon, Clock, Sparkles, AlertCircle, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useAppStore } from '../../store/taskStore';

interface CalendarViewProps {
  tasks: Task[];
  onGenerateDailySchedule: () => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => Promise<Task>;
  isAIWorking: boolean;
}

export default function CalendarView({
  tasks,
  onGenerateDailySchedule,
  onUpdateTask,
  isAIWorking
}: CalendarViewProps) {
  const { user } = useAppStore();
  const [selectedDay, setSelectedDay] = useState<'today' | 'tomorrow'>('today');
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load calendar events
  useEffect(() => {
    const fetchEvents = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/calendar/events');
        const data = await res.json();
        setEvents(data.events || []);
      } catch (err) {
        console.error("Error loading calendar events", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchEvents();
  }, [tasks]);

  // Map working hours for display
  const hours = Array.from({ length: 11 }, (_, i) => i + 8); // 8 AM to 6 PM

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-white">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-5 gap-4">
        <div>
          <h3 className="font-sans font-bold text-lg text-white flex items-center space-x-2">
            <CalendarIcon className="w-5.5 h-5.5 text-[#06B6D4]" />
            <span>Timeblocked Calendar</span>
          </h3>
          <p className="font-sans text-xs text-[#94A3B8] mt-1">
            Analyze your study blocks, tasks, and Google Calendar overlaid meetings. Generate optimized, AI-filled time slots.
          </p>
        </div>

        <div className="flex items-center space-x-3.5">
          {/* Day selection */}
          <div className="inline-flex rounded-xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-1">
            <button
              onClick={() => setSelectedDay('today')}
              className={`px-4 py-2 rounded-lg text-xs font-sans font-semibold transition-all cursor-pointer ${
                selectedDay === 'today' 
                  ? 'bg-[#7C3AED] text-white shadow-md' 
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setSelectedDay('tomorrow')}
              className={`px-4 py-2 rounded-lg text-xs font-sans font-semibold transition-all cursor-pointer ${
                selectedDay === 'tomorrow' 
                  ? 'bg-[#7C3AED] text-white shadow-md' 
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Tomorrow
            </button>
          </div>

          <button
            onClick={onGenerateDailySchedule}
            disabled={isAIWorking}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white text-xs font-sans font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-[#7C3AED]/20 disabled:opacity-45 cursor-pointer"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAIWorking ? 'animate-spin' : ''}`} />
            <span>AI Fill Slots</span>
          </button>
        </div>
      </div>

      {/* Grid Layout: Calendar Day sheet on left, details and overlay feeds on right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Time blocked sheet */}
        <div className="lg:col-span-2 rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.04)] pb-3">
            <h4 className="font-sans font-bold text-sm text-white capitalize">
              Schedule Sheet: {selectedDay}
            </h4>
            <span className="font-mono text-[10px] text-[#06B6D4] tracking-widest uppercase bg-[#06B6D4]/15 px-2 py-0.5 rounded border border-[#06B6D4]/20">
              Active Sync Online
            </span>
          </div>

          {isLoading ? (
            <div className="h-96 flex items-center justify-center">
              <span className="font-sans text-xs text-[#94A3B8] animate-pulse">Syncing calendar records...</span>
            </div>
          ) : (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              {hours.map((hr) => {
                const hourStr = hr < 10 ? `0${hr}:00` : `${hr}:00`;
                
                // Match events for this hour block and selected day
                const hourEvents = events.filter((e) => {
                  try {
                    const eventDate = new Date(e.start);
                    const eventHour = eventDate.getHours();
                    if (eventHour !== hr) return false;

                    const targetDate = new Date();
                    if (selectedDay === 'tomorrow') {
                      targetDate.setDate(targetDate.getDate() + 1);
                    }
                    return eventDate.getDate() === targetDate.getDate() &&
                           eventDate.getMonth() === targetDate.getMonth() &&
                           eventDate.getFullYear() === targetDate.getFullYear();
                  } catch (err) {
                    return false;
                  }
                });

                return (
                  <div key={hr} className="flex items-start space-x-4 group font-sans text-xs">
                    {/* Time Indicator */}
                    <div className="w-12 font-mono text-[10px] text-[#94A3B8] pt-1.5 shrink-0 text-right select-none">
                      {hourStr}
                    </div>

                    {/* Hour Row Lane */}
                    <div className="flex-1 min-h-[3.5rem] border-t border-[rgba(255,255,255,0.04)] pt-2.5 flex flex-col gap-2 relative">
                      {hourEvents.length === 0 ? (
                        <div className="text-[11px] text-[#475569] leading-tight select-none pt-1">
                          Available Timeblock Space
                        </div>
                      ) : (
                        hourEvents.map((evt) => {
                          const isGoogle = evt.type === 'google_calendar';
                          return (
                            <div 
                              key={evt.id} 
                              className={`p-3 rounded-xl border transition-all ${
                                isGoogle 
                                  ? 'bg-[#4285F4]/10 border-[#4285F4]/30 text-[#4285F4] shadow-md shadow-[#4285F4]/5' 
                                  : 'bg-[#7C3AED]/15 border-[#7C3AED]/30 text-white hover:border-[#7C3AED]/60'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-sans font-bold text-xs">{evt.title}</span>
                                <span className="font-mono text-[9px] uppercase opacity-75 bg-black/40 px-1.5 py-0.5 rounded border border-[rgba(255,255,255,0.06)]">
                                  {isGoogle ? 'Google Cal' : 'Task Due'}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Sync feeds info and AI Tips */}
        <div className="space-y-6">
          {/* Unscheduled Tasks Panel */}
          <div className="rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.04)] pb-3">
              <h4 className="font-sans font-bold text-sm text-white">Unscheduled Study Queue</h4>
              <span className="font-mono text-[9px] bg-[#7C3AED]/15 text-[#C084FC] px-2 py-0.5 rounded border border-[#7C3AED]/20 font-bold">
                {tasks.filter(t => !t.scheduledStart && t.status !== 'COMPLETED').length} PENDING
              </span>
            </div>

            {tasks.filter(t => !t.scheduledStart && t.status !== 'COMPLETED').length === 0 ? (
              <p className="font-sans text-xs text-[#475569] text-center py-6">
                All study records have been locked into your timeblocks!
              </p>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {tasks
                  .filter(t => !t.scheduledStart && t.status !== 'COMPLETED')
                  .map(t => (
                    <UnscheduledTaskCard 
                      key={t.id} 
                      task={t} 
                      onUpdateTask={onUpdateTask} 
                      selectedDay={selectedDay}
                    />
                  ))}
              </div>
            )}
          </div>

          {/* Active Overlay info */}
          <div className="rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 shadow-2xl">
            <h4 className="font-sans font-bold text-sm text-white mb-4">Calendar Integrations</h4>
            
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.04)]">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-lg bg-[#4285F4]/10 border border-[#4285F4]/20 flex items-center justify-center text-[#4285F4]">
                    <span>G</span>
                  </div>
                  <div>
                    <h5 className="font-sans font-bold text-xs text-white">Google Calendar Sync</h5>
                    <p className="font-sans text-[10px] text-[#94A3B8] mt-0.5 truncate max-w-[170px]" title={user?.email || 'nishantbommathiofficial@gmail.com'}>
                      Connected: {user?.email || 'nishantbommathiofficial@gmail.com'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-[rgba(255,255,255,0.04)] pt-2.5 mt-3 text-[10px] font-mono text-[#94A3B8]">
                  <span>AUTO-SYNC EVERY 30M</span>
                  <span className="text-[#10B981] font-semibold">● ACTIVE</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.04)] font-sans text-xs space-y-2.5">
                <h5 className="font-sans font-semibold text-white">Timeblock Legend</h5>
                <div className="flex items-center space-x-2">
                  <span className="w-3 h-3 rounded bg-[#7C3AED]/20 border border-[#7C3AED]/30 shrink-0"></span>
                  <span className="text-[#94A3B8]">Task Deadline Focus Block</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-3 h-3 rounded bg-[#4285F4]/20 border border-[#4285F4]/30 shrink-0"></span>
                  <span className="text-[#94A3B8]">Google Calendar Event</span>
                </div>
              </div>
            </div>
          </div>

          {/* AI calendar assistant tip card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#111118] to-[#1A1A24] border border-[rgba(255,255,255,0.08)] p-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-2 right-2 w-16 h-16 bg-[#06B6D4]/5 rounded-full blur-xl" />
            <div className="flex items-center space-x-2 mb-3.5">
              <Sparkles className="w-4 h-4 text-[#06B6D4]" />
              <h4 className="font-sans font-bold text-xs text-white">Coach Calendar Tip</h4>
            </div>
            <p className="font-sans text-xs text-[#94A3B8] leading-relaxed">
              Your Google 'Operations Review' meeting tomorrow overlaps with your ideal Machine Learning sequence study slot. Click <strong className="text-white">"AI Fill Slots"</strong> to let Gemini recalculate your morning study lanes and automatically push task reminders safely.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}

interface UnscheduledTaskCardProps {
  key?: string | number;
  task: Task;
  onUpdateTask: (id: string, updates: Partial<Task>) => Promise<Task>;
  selectedDay: 'today' | 'tomorrow';
}

function UnscheduledTaskCard({ 
  task, 
  onUpdateTask,
  selectedDay 
}: UnscheduledTaskCardProps) {
  const [isScheduling, setIsScheduling] = useState(false);
  const [schedDate, setSchedDate] = useState(() => {
    const target = new Date();
    if (selectedDay === 'tomorrow') {
      target.setDate(target.getDate() + 1);
    }
    return target.toISOString().split('T')[0];
  });
  const [schedTime, setSchedTime] = useState('10:00');

  useEffect(() => {
    const target = new Date();
    if (selectedDay === 'tomorrow') {
      target.setDate(target.getDate() + 1);
    }
    setSchedDate(target.toISOString().split('T')[0]);
  }, [selectedDay]);

  const handleLock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (schedDate && schedTime) {
      const [year, month, day] = schedDate.split('-').map(Number);
      const [hours, minutes] = schedTime.split(':').map(Number);
      const start = new Date(year, month - 1, day, hours, minutes, 0, 0);
      const end = new Date(start.getTime() + (task.estimatedMinutes || 60) * 60 * 1000);
      
      await onUpdateTask(task.id, {
        scheduledStart: start.toISOString(),
        scheduledEnd: end.toISOString()
      });
      setIsScheduling(false);
    }
  };

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'CRITICAL': return 'border-red-500/30 text-red-400 bg-red-500/10';
      case 'HIGH': return 'border-orange-500/30 text-orange-400 bg-orange-500/10';
      case 'MEDIUM': return 'border-cyan-500/30 text-cyan-400 bg-cyan-500/10';
      default: return 'border-slate-500/30 text-slate-400 bg-slate-500/10';
    }
  };

  return (
    <div className="p-3 rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.04)] hover:border-[rgba(124,58,237,0.3)] transition-all font-sans text-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <h5 className="font-sans font-bold text-white text-[11px] leading-tight">{task.title}</h5>
          <div className="flex flex-wrap gap-1 items-center mt-1">
            <span className={`text-[8px] uppercase font-mono px-1.5 py-0.5 rounded border ${getPriorityColor(task.priority)}`}>
              {task.priority}
            </span>
            <span className="text-[9px] text-[#94A3B8] font-mono">
              ⏱ {task.estimatedMinutes || 45}m focus
            </span>
          </div>
        </div>
        
        <button
          onClick={() => setIsScheduling(!isScheduling)}
          className={`p-1.5 rounded-lg border transition-all shrink-0 cursor-pointer ${
            isScheduling 
              ? 'bg-[#EF4444]/15 border-[#EF4444]/30 text-[#EF4444]' 
              : 'bg-[#7C3AED]/15 border-[#7C3AED]/30 text-white hover:bg-[#7C3AED]/25'
          }`}
          title="Schedule Timeblock"
        >
          <Clock className="w-3.5 h-3.5" />
        </button>
      </div>

      {isScheduling && (
        <form onSubmit={handleLock} className="mt-3 pt-3 border-t border-[rgba(255,255,255,0.04)] space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[8px] text-[#94A3B8] uppercase font-mono mb-1">Target Date</label>
              <input 
                type="date"
                required
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="w-full rounded-md bg-[#050508] border border-[rgba(255,255,255,0.08)] px-2 py-1 text-[10px] text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[8px] text-[#94A3B8] uppercase font-mono mb-1">Start Time</label>
              <input 
                type="time"
                required
                value={schedTime}
                onChange={(e) => setSchedTime(e.target.value)}
                className="w-full rounded-md bg-[#050508] border border-[rgba(255,255,255,0.08)] px-2 py-1 text-[10px] text-white focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-1.5 rounded-md bg-[#7C3AED] hover:bg-[#7C3AED]/90 text-[10px] font-semibold text-white border border-[#7C3AED]/20 cursor-pointer transition-all"
          >
            Lock Into Calendar
          </button>
        </form>
      )}
    </div>
  );
}
