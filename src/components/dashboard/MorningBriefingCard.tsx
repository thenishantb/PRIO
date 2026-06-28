import React from 'react';
import { MorningBriefing } from '../../types';
import { Sparkles, Calendar, Zap, AlertTriangle, Coffee } from 'lucide-react';

interface MorningBriefingCardProps {
  briefing: MorningBriefing | null;
  onRefresh: () => void;
  isLoading: boolean;
}

export default function MorningBriefingCard({ briefing, onRefresh, isLoading }: MorningBriefingCardProps) {
  if (isLoading) {
    return (
      <div className="w-full rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 relative overflow-hidden animate-pulse">
        <div className="h-6 w-1/3 bg-gray-700 rounded mb-4" />
        <div className="space-y-3">
          <div className="h-4 bg-gray-700 rounded w-full" />
          <div className="h-4 bg-gray-700 rounded w-5/6" />
          <div className="h-4 bg-gray-700 rounded w-4/5" />
        </div>
      </div>
    );
  }

  if (!briefing) {
    return (
      <div className="w-full rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 text-center">
        <Coffee className="w-8 h-8 text-[#06B6D4] mx-auto opacity-50 mb-3" />
        <h4 className="font-sans font-semibold text-white text-sm">Prepare Your Morning Briefing</h4>
        <p className="font-sans text-xs text-[#94A3B8] mt-1 mb-4">Let Gemini orchestrate your schedules and analyze deadline indicators for the day.</p>
        <button 
          onClick={onRefresh}
          className="px-4 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#7C3AED]/80 text-xs font-semibold text-white transition-colors"
        >
          Generate Briefing
        </button>
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl bg-gradient-to-br from-[#111118] to-[#1A1A24] border border-[rgba(255,255,255,0.08)] p-6 relative overflow-hidden shadow-2xl">
      {/* Absolute visual highlights */}
      <div className="absolute -top-12 -right-12 w-32 h-32 bg-[#7C3AED]/10 rounded-full blur-2xl" />
      <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-[#06B6D4]/10 rounded-full blur-2xl" />

      <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-4 mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-[#06B6D4]/15 flex items-center justify-center text-[#06B6D4]">
            <Sparkles className="w-4 h-4 animate-spin-slow" />
          </div>
          <div>
            <h4 className="font-sans font-bold text-sm text-white">Daily Coaching Briefing</h4>
            <p className="font-mono text-[9px] text-[#06B6D4] uppercase tracking-wider">Powered by Gemini AI</p>
          </div>
        </div>
        <button 
          onClick={onRefresh}
          className="font-sans text-xs text-[#94A3B8] hover:text-white transition-colors"
        >
          Re-evaluate
        </button>
      </div>

      <div className="space-y-4">
        {/* Personalized Coach Greeting */}
        <div>
          <p className="font-sans text-xs text-[#94A3B8] leading-relaxed italic">
            "{briefing.greeting}"
          </p>
        </div>

        {/* Motivational Coaching block */}
        <div className="p-3.5 rounded-xl bg-[#0A0A0F]/60 border border-[rgba(255,255,255,0.04)]">
          <p className="font-sans font-medium text-[11px] text-[#F1F5F9]">
            🎯 Coach Focus Tip: <span className="text-[#06B6D4]">{briefing.motivationalNote}</span>
          </p>
        </div>

        {/* Urgent Alerts / Danger warning */}
        {briefing.urgentAlert && (
          <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 flex items-start space-x-3">
            <AlertTriangle className="w-4.5 h-4.5 text-[#EF4444] shrink-0 mt-0.5" />
            <div>
              <h5 className="font-sans font-bold text-xs text-[#EF4444]">Urgent At-Risk Deadline</h5>
              <p className="font-sans text-[11px] text-[#EF4444]/90 mt-0.5 leading-relaxed">{briefifingText(briefing.urgentAlert)}</p>
            </div>
          </div>
        )}

        {/* Top 3 Priorities list */}
        <div>
          <h5 className="font-sans font-semibold text-xs text-white mb-2 flex items-center space-x-1.5">
            <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Top Three Strategic Actions</span>
          </h5>
          <ul className="space-y-2">
            {briefing.topThreePriorities.map((item, idx) => (
              <li key={idx} className="flex items-start space-x-2 font-sans text-xs text-[#94A3B8]">
                <span className="w-4 h-4 rounded-full bg-[#1A1A24] border border-[rgba(255,255,255,0.08)] flex items-center justify-center font-mono text-[9px] text-white mt-0.5 shrink-0">
                  {idx + 1}
                </span>
                <span className="leading-tight">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Risk warning blocks */}
        {briefing.riskWarnings && briefing.riskWarnings.length > 0 && (
          <div className="border-t border-[rgba(255,255,255,0.06)] pt-3">
            <h5 className="font-sans font-semibold text-[11px] text-[#EF4444] mb-1.5">Proactive Risk Mitigation Warnings:</h5>
            <ul className="space-y-1.5">
              {briefing.riskWarnings.map((warning, idx) => (
                <li key={idx} className="font-sans text-[11px] text-[#94A3B8] leading-relaxed flex items-start space-x-1.5">
                  <span className="text-[#EF4444] mt-0.5">•</span>
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Total Focus Time estimate summary */}
        <div className="flex items-center justify-between border-t border-[rgba(255,255,255,0.06)] pt-3 text-[11px] font-mono">
          <span className="text-[#94A3B8]">Total Focus Power Required:</span>
          <span className="text-[#06B6D4] font-semibold">{briefing.estimatedFocusTime}</span>
        </div>
      </div>
    </div>
  );
}

// Helper to sanitize text if null
function briefifingText(val: any) {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object') return JSON.stringify(val);
  return 'Immediate action required.';
}
