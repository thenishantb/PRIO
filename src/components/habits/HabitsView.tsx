import React, { useState } from 'react';
import { Habit, HabitLog } from '../../types';
import { Flame, Check, Plus, Trash2, Heart, Award, Sparkles } from 'lucide-react';

interface HabitsViewProps {
  habits: Habit[];
  logs: HabitLog[];
  onCreateHabit: (habit: Partial<Habit>) => Promise<any>;
  onDeleteHabit: (id: string) => void;
  onLogHabit: (id: string, note?: string) => void;
}

export default function HabitsView({
  habits,
  logs,
  onCreateHabit,
  onDeleteHabit,
  onLogHabit
}: HabitsViewProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitDesc, setNewHabitDesc] = useState('');
  const [newHabitColor, setNewHabitColor] = useState('#7C3AED');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newHabitName.trim()) {
      await onCreateHabit({
        name: newHabitName.trim(),
        description: newHabitDesc.trim(),
        color: newHabitColor,
        frequency: 'DAILY',
        targetCount: 1
      });
      setNewHabitName('');
      setNewHabitDesc('');
      setShowAddForm(false);
    }
  };

  // Generate GitHub-style contribution squares for the past 14 days
  const renderContributionGraph = (habitId: string, habitColor: string) => {
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      return d;
    });

    return (
      <div className="flex items-center space-x-1.5 pt-2">
        {days.map((date, idx) => {
          // Check if habit was completed on this date
          const isCompleted = logs.some((l) => {
            const logDate = new Date(l.completedAt);
            return (
              l.habitId === habitId &&
              logDate.getDate() === date.getDate() &&
              logDate.getMonth() === date.getMonth() &&
              logDate.getFullYear() === date.getFullYear()
            );
          });

          return (
            <div
              key={idx}
              className="w-4 h-4 rounded-md transition-all duration-300"
              style={{
                backgroundColor: isCompleted ? habitColor : 'rgba(255, 255, 255, 0.04)',
                border: isCompleted ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.02)',
                boxShadow: isCompleted ? `0 0 8px ${habitColor}50` : 'none'
              }}
              title={`${date.toLocaleDateString()}: ${isCompleted ? 'Completed' : 'Missed'}`}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-white">
      {/* Header Panel */}
      <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-5">
        <div>
          <h3 className="font-sans font-bold text-lg text-white flex items-center space-x-2">
            <Heart className="w-5.5 h-5.5 text-[#06B6D4]" />
            <span>Habit Streak Lab</span>
          </h3>
          <p className="font-sans text-xs text-[#94A3B8] mt-1">
            Build discipline with streak mechanics and GitHub-style visual log trackers. Let AI evaluate your success patterns.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#7C3AED]/80 text-xs font-sans font-semibold transition-all shadow-lg shadow-[#7C3AED]/25 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showAddForm ? 'Close Form' : 'New Habit'}</span>
        </button>
      </div>

      {/* Add Habit Form Panel */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="p-5 rounded-2xl bg-[#111118] border border-[#7C3AED]/30 max-w-lg mx-auto space-y-4 animate-fade-in">
          <h4 className="font-sans font-bold text-sm text-white">Create Daily Habit</h4>
          
          <div className="space-y-3 font-sans text-xs">
            <div>
              <label className="block text-[#94A3B8] mb-1">Habit Title</label>
              <input
                type="text"
                required
                placeholder="e.g., Code for 1 hour, Cold shower..."
                value={newHabitName}
                onChange={(e) => setNewHabitName(e.target.value)}
                className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2.5 text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60"
              />
            </div>

            <div>
              <label className="block text-[#94A3B8] mb-1">Description</label>
              <textarea
                placeholder="e.g., Solves brain fog and aligns morning discipline..."
                value={newHabitDesc}
                onChange={(e) => setNewHabitDesc(e.target.value)}
                rows={2}
                className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2.5 text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60"
              />
            </div>

            <div>
              <label className="block text-[#94A3B8] mb-1">Aesthetic Theme Color</label>
              <div className="flex space-x-2 pt-1.5">
                {['#7C3AED', '#06B6D4', '#10B981', '#F59E0B', '#EF4444'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setNewHabitColor(col)}
                    className="w-7 h-7 rounded-full border-2 transition-transform cursor-pointer"
                    style={{
                      backgroundColor: col,
                      borderColor: newHabitColor === col ? '#FFFFFF' : 'transparent',
                      transform: newHabitColor === col ? 'scale(1.15)' : 'scale(1)'
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#7C3AED] hover:bg-[#7C3AED]/80 text-xs font-semibold text-white transition-colors border border-[#7C3AED]/20 cursor-pointer"
          >
            Saves Discipline Habit
          </button>
        </form>
      )}

      {/* Habits Grid */}
      {habits.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center border border-dashed border-[rgba(255,255,255,0.08)] rounded-2xl bg-[#111118]/60 p-6">
          <Heart className="w-8 h-8 text-[#06B6D4] opacity-40 mb-3 animate-bounce" />
          <p className="font-sans text-sm text-[#94A3B8] text-center">No habits established yet. Start building your morning rules today.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {habits.map((habit) => {
            const hasLoggedToday = logs.some((l) => {
              const logDate = new Date(l.completedAt);
              const today = new Date();
              return (
                l.habitId === habit.id &&
                logDate.getDate() === today.getDate() &&
                logDate.getMonth() === today.getMonth() &&
                logDate.getFullYear() === today.getFullYear()
              );
            });

            return (
              <div 
                key={habit.id}
                className="group rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] hover:border-[#7C3AED]/30 transition-all duration-300 p-5 shadow-xl flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg transition-transform group-hover:scale-105"
                        style={{
                          backgroundColor: `${habit.color}15`,
                          border: `1.5px solid ${habit.color}35`,
                          color: habit.color
                        }}
                      >
                        <Heart className="w-5 h-5 fill-current" />
                      </div>
                      <div>
                        <h4 className="font-sans font-bold text-xs text-white group-hover:text-[#06B6D4] transition-colors">{habit.name}</h4>
                        <p className="font-sans text-[11px] text-[#94A3B8] mt-0.5 line-clamp-1 leading-snug">{habit.description}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => onDeleteHabit(habit.id)}
                      className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-400/5 transition-colors shrink-0"
                      title="Remove habit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Contribution Graph Section */}
                  <div className="py-3 border-t border-[rgba(255,255,255,0.04)]">
                    <p className="font-mono text-[9px] uppercase tracking-widest text-[#94A3B8] mb-1.5">Weekly Consistency (14d)</p>
                    {renderContributionGraph(habit.id, habit.color)}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-[rgba(255,255,255,0.04)] flex items-center justify-between font-sans text-xs">
                  {/* Streak displays */}
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-1 font-mono text-[11px] text-[#F59E0B]">
                      <Flame className="w-4 h-4 animate-pulse fill-current" />
                      <span className="font-bold">{habit.currentStreak}d</span>
                      <span className="text-gray-500 text-[10px]">streak</span>
                    </div>
                    <div className="flex items-center space-x-1 font-mono text-[11px] text-[#06B6D4]">
                      <Award className="w-4 h-4" />
                      <span className="font-bold">{habit.longestStreak}d</span>
                      <span className="text-gray-500 text-[10px]">max</span>
                    </div>
                  </div>

                  {/* One-tap Log */}
                  <button
                    onClick={() => onLogHabit(habit.id)}
                    disabled={hasLoggedToday}
                    className={`px-3 py-1.5 rounded-xl border font-mono font-bold text-[10px] tracking-wider uppercase transition-all duration-200 cursor-pointer ${
                      hasLoggedToday
                        ? 'bg-[#10B981]/15 border-transparent text-[#10B981]'
                        : 'bg-[#0A0A0F] border-[rgba(255,255,255,0.08)] text-[#94A3B8] hover:text-white hover:border-[#06B6D4]/30'
                    }`}
                  >
                    {hasLoggedToday ? (
                      <span className="flex items-center space-x-1">
                        <Check className="w-3 h-3" />
                        <span>Logged</span>
                      </span>
                    ) : (
                      <span>Log Today</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AI habit helper insight card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#111118] to-[#1A1A24] border border-[rgba(255,255,255,0.08)] p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-2 right-2 w-16 h-16 bg-[#7C3AED]/5 rounded-full blur-xl animate-pulse" />
        <div className="flex items-center space-x-2 mb-3">
          <Sparkles className="w-4.5 h-4.5 text-[#06B6D4] animate-spin-slow" />
          <h4 className="font-sans font-bold text-xs text-white">Gemini Habit Synthesis</h4>
        </div>
        <p className="font-sans text-xs text-[#94A3B8] leading-relaxed">
          Consistent diaphragmatic breathing yields a 25% increase in focus time on complex coding problems. Completing it every morning at 9:00 AM before starting sequence training is highly recommended.
        </p>
      </div>
    </div>
  );
}
