import React from 'react';
import { DailySchedule, TimeBlock } from '../../types';
import { Clock, Coffee, BookOpen, Heart, Sparkles, Smile } from 'lucide-react';

interface AIScheduleViewProps {
  schedule: DailySchedule | null;
  onGenerate: () => void;
  isLoading: boolean;
}

export default function AIScheduleView({ schedule, onGenerate, isLoading }: AIScheduleViewProps) {
  if (isLoading) {
    return (
      <div className="w-full rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 relative overflow-hidden animate-pulse">
        <div className="h-6 w-1/4 bg-gray-700 rounded mb-4" />
        <div className="space-y-4">
          <div className="h-10 bg-gray-700 rounded" />
          <div className="h-10 bg-gray-700 rounded" />
          <div className="h-10 bg-gray-700 rounded" />
        </div>
      </div>
    );
  }

  if (!schedule || !schedule.schedule || schedule.schedule.length === 0) {
    return (
      <div className="w-full rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 text-center">
        <Clock className="w-8 h-8 text-[#06B6D4] mx-auto opacity-50 mb-3" />
        <h4 className="font-sans font-semibold text-white text-sm">Design Today's Smart Schedule</h4>
        <p className="font-sans text-xs text-[#94A3B8] mt-1 mb-4">Let Gemini orchestrate a time-blocked day based on working hours and task dependencies.</p>
        <button 
          onClick={onGenerate}
          className="px-4 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#7C3AED]/80 text-xs font-semibold text-white transition-colors"
        >
          Generate Day Blocks
        </button>
      </div>
    );
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'task': return <BookOpen className="w-4 h-4 text-[#7C3AED]" />;
      case 'habit': return <Heart className="w-4 h-4 text-[#06B6D4]" />;
      case 'break': return <Coffee className="w-4 h-4 text-[#F59E0B]" />;
      default: return <Smile className="w-4 h-4 text-[#3B82F6]" />;
    }
  };

  const getTypeStyle = (type: string) => {
    switch (type) {
      case 'task': return 'bg-[#7C3AED]/10 border-[#7C3AED]/30 text-white';
      case 'habit': return 'bg-[#06B6D4]/10 border-[#06B6D4]/30 text-[#06B6D4]';
      case 'break': return 'bg-[#F59E0B]/10 border-[#F59E0B]/30 text-[#F59E0B]';
      default: return 'bg-[#1A1A24] border-[rgba(255,255,255,0.08)] text-white';
    }
  };

  return (
    <div className="w-full rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 relative overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-4 mb-4">
        <div className="flex items-center space-x-3">
          <Clock className="w-5 h-5 text-[#06B6D4]" />
          <div>
            <h4 className="font-sans font-bold text-sm text-white">Gemini Timeblocked Day</h4>
            <p className="font-mono text-[9px] text-[#94A3B8] uppercase tracking-wider">Automated Daily Sync</p>
          </div>
        </div>
        <button 
          onClick={onGenerate}
          className="font-sans text-xs text-[#06B6D4] hover:text-[#06B6D4]/80 transition-colors"
        >
          Re-schedule
        </button>
      </div>

      <div className="space-y-4">
        {/* Coaching Note */}
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#7C3AED]/10 to-[#06B6D4]/10 border border-[rgba(255,255,255,0.04)] flex items-start space-x-2.5">
          <Sparkles className="w-4 h-4 text-[#06B6D4] shrink-0 mt-0.5 animate-pulse" />
          <p className="font-sans text-xs text-[#94A3B8] leading-relaxed">
            {schedule.coachingMessage}
          </p>
        </div>

        {/* Timeline scroll */}
        <div className="relative pl-6 border-l-2 border-[rgba(255,255,255,0.06)] ml-2.5 space-y-4 max-h-80 overflow-y-auto pr-1">
          {schedule.schedule.map((block, idx) => (
            <div key={idx} className="relative">
              {/* Timeline dot anchor */}
              <span className="absolute -left-9 top-2 w-4.5 h-4.5 rounded-full bg-[#111118] border-2 border-[rgba(255,255,255,0.15)] flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-[#06B6D4]" />
              </span>

              {/* Time block Card */}
              <div className={`p-3.5 rounded-xl border transition-all ${getTypeStyle(block.type)}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-80 flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{block.startTime} - {block.endTime}</span>
                  </span>
                  <span className="flex items-center space-x-1 px-2 py-0.5 rounded bg-black/40 border border-[rgba(255,255,255,0.06)] text-[9px] uppercase tracking-wider font-mono">
                    {getIcon(block.type)}
                    <span className="ml-1 text-[10px]">{block.type}</span>
                  </span>
                </div>

                <h5 className="font-sans font-bold text-xs mt-2 text-white">{block.title}</h5>

                {block.note && (
                  <p className="font-sans text-[11px] text-[#94A3B8] mt-1.5 leading-relaxed bg-[#0A0A0F]/50 p-2 rounded border border-[rgba(255,255,255,0.03)]">
                    💡 {block.note}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
