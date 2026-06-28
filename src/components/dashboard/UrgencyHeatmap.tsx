import React from 'react';
import { Task, Priority } from '../../types';
import { Sparkles, Calendar, AlertTriangle } from 'lucide-react';

interface UrgencyHeatmapProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
}

export default function UrgencyHeatmap({ tasks, onSelectTask }: UrgencyHeatmapProps) {
  // Filter pending tasks
  const pendingTasks = tasks.filter(t => t.status !== 'COMPLETED' && t.status !== 'CANCELLED');

  // Map tasks to circular coordinates within an SVG container
  const generateOrbs = () => {
    return pendingTasks.map((task, i) => {
      // Calculate subtask progress percentage
      const totalSubs = task.subtasks?.length || 0;
      const completedSubs = task.subtasks?.filter(s => s.isCompleted).length || 0;
      const progressPercent = totalSubs > 0 ? Math.round((completedSubs / totalSubs) * 100) : 0;
      const progressFraction = totalSubs > 0 ? completedSubs / totalSubs : 0;

      // Calculate urgency based on deadline or priority
      let urgency: 'critical' | 'warn' | 'safe' = 'safe';
      
      // Dynamic risk score decreases in real-time as subtasks are completed!
      let score = task.aiRiskScore || 0.1;
      if (totalSubs > 0) {
        score = score * (1 - progressFraction);
      }

      if (task.priority === 'CRITICAL' || score > 0.7) {
        urgency = 'critical';
      } else if (task.priority === 'HIGH' || score > 0.4) {
        urgency = 'warn';
      }

      // Proportional sizes
      let radius = 24;
      let pulseColor = 'rgba(6, 182, 212, 0.4)'; // Safe Cyan/violet
      let glowColor = 'rgba(124, 58, 237, 0.4)';

      if (urgency === 'critical') {
        radius = 38;
        pulseColor = 'rgba(239, 68, 68, 0.7)';
        glowColor = 'rgba(239, 68, 68, 0.5)';
      } else if (urgency === 'warn') {
        radius = 30;
        pulseColor = 'rgba(245, 158, 11, 0.6)';
        glowColor = 'rgba(245, 158, 11, 0.4)';
      }

      // Generate coordinates around a circular cluster layout
      const angle = (i * 2 * Math.PI) / Math.max(1, pendingTasks.length) + (i % 2 === 0 ? 0.2 : -0.2);
      const distance = 120 + (i % 3) * 35; // Distribute outwards
      const cx = 350 + Math.cos(angle) * distance;
      const cy = 200 + Math.sin(angle) * distance;

      return {
        task,
        cx,
        cy,
        radius,
        pulseColor,
        glowColor,
        urgency,
        score,
        progressPercent,
        hasSubtasks: totalSubs > 0
      };
    });
  };

  const orbs = generateOrbs();

  return (
    <div className="w-full rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 relative overflow-hidden shadow-2xl">
      <div className="absolute top-4 right-4 flex items-center space-x-4">
        <span className="flex items-center space-x-1.5 text-xs font-mono text-[#F1F5F9]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-pulse"></span>
          <span>Critical</span>
        </span>
        <span className="flex items-center space-x-1.5 text-xs font-mono text-[#F1F5F9]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] animate-pulse"></span>
          <span>High Risk</span>
        </span>
        <span className="flex items-center space-x-1.5 text-xs font-mono text-[#F1F5F9]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED]"></span>
          <span>Normal</span>
        </span>
      </div>

      <div className="mb-4">
        <h3 className="font-sans font-bold text-base text-white flex items-center space-x-2">
          <Sparkles className="w-5 h-5 text-[#06B6D4]" />
          <span>Cognitive Urgency Heatmap</span>
        </h3>
        <p className="font-sans text-xs text-[#94A3B8] mt-1">
          Each orb represents an active task. Pulsing intensity and size are computed by Gemini based on deadline proximity and complexity scores.
        </p>
      </div>

      {pendingTasks.length === 0 ? (
        <div className="h-80 flex flex-col items-center justify-center border-2 border-dashed border-[rgba(255,255,255,0.06)] rounded-xl bg-[#0A0A0F]/50 p-6">
          <Sparkles className="w-8 h-8 text-[#06B6D4] opacity-40 animate-bounce mb-3" />
          <p className="font-sans text-sm text-[#94A3B8] text-center">Your cognitive canvas is clear! Add tasks to see them gather orbit.</p>
        </div>
      ) : (
        <div className="relative w-full overflow-x-auto select-none">
          <div className="min-w-[700px] h-[400px] mx-auto bg-[#0A0A0F] rounded-xl relative overflow-hidden border border-[rgba(255,255,255,0.04)]">
            {/* Background grid accents */}
            <div className="absolute inset-0 opacity-10 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:30px_30px]" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border border-[rgba(6,182,212,0.1)] animate-[spin_40s_linear_infinite]" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border border-dashed border-[rgba(255,255,255,0.03)] animate-[spin_60s_linear_infinite]" />

            {/* Central Anchor Orb (Cognitive Core) */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center pointer-events-none z-10 bg-[#111118]/80 px-4 py-2 rounded-full border border-[rgba(255,255,255,0.08)] backdrop-blur-md">
              <span className="font-mono text-[9px] text-[#06B6D4] tracking-widest uppercase">Focus Center</span>
              <span className="font-sans font-bold text-xs text-white mt-0.5">{pendingTasks.length} Active Orbits</span>
            </div>

            <svg className="w-full h-full relative z-0">
              <defs>
                {/* Critical Glow */}
                <radialGradient id="glow-critical" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#EF4444" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                </radialGradient>
                {/* Warning Glow */}
                <radialGradient id="glow-warn" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                </radialGradient>
                {/* Safe Glow */}
                <radialGradient id="glow-safe" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Connecting Lines */}
              {orbs.map((orb, idx) => (
                <line
                  key={`line-${idx}`}
                  x1="350"
                  y1="200"
                  x2={orb.cx}
                  y2={orb.cy}
                  stroke="rgba(255,255,255,0.04)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              ))}

              {/* Orbs Render */}
              {orbs.map((orb, idx) => {
                const isCritical = orb.urgency === 'critical';
                const pulseDuration = isCritical ? '1.5s' : orb.urgency === 'warn' ? '2.5s' : '4s';

                return (
                  <g
                    key={`orb-${idx}`}
                    className="cursor-pointer group"
                    onClick={() => onSelectTask(orb.task)}
                  >
                    {/* Glowing outer circle */}
                    <circle
                      cx={orb.cx}
                      cy={orb.cy}
                      r={orb.radius * 1.6}
                      fill={`url(#glow-${orb.urgency})`}
                      className="opacity-40"
                    />

                    {/* Animated Pulsing Orbit Ring */}
                    <circle
                      cx={orb.cx}
                      cy={orb.cy}
                      r={orb.radius * 1.3}
                      fill="none"
                      stroke={orb.pulseColor}
                      strokeWidth="1.5"
                    >
                      <animate
                        attributeName="r"
                        values={`${orb.radius * 0.9};${orb.radius * 1.5};${orb.radius * 0.9}`}
                        dur={pulseDuration}
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0.3;0.9;0.3"
                        dur={pulseDuration}
                        repeatCount="indefinite"
                      />
                    </circle>

                    {/* Core Solid Circle */}
                    <circle
                      cx={orb.cx}
                      cy={orb.cy}
                      r={orb.radius}
                      fill={isCritical ? '#EF4444' : orb.urgency === 'warn' ? '#F59E0B' : '#7C3AED'}
                      className="transition-transform duration-300 group-hover:scale-110 shadow-lg"
                    />

                    {/* Title Text centered in SVG */}
                    <text
                      x={orb.cx}
                      y={orb.cy + (orb.radius + 15)}
                      textAnchor="middle"
                      fill="#F1F5F9"
                      className="font-sans text-[11px] font-medium opacity-80 group-hover:opacity-100 transition-all filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
                    >
                      {orb.task.title.length > 18 ? `${orb.task.title.substring(0, 16)}...` : orb.task.title}
                    </text>

                    {/* Tiny category label */}
                    <text
                      x={orb.cx}
                      y={orb.cy + (orb.radius + 26)}
                      textAnchor="middle"
                      fill="#94A3B8"
                      className="font-mono text-[9px] opacity-60 uppercase tracking-wider"
                    >
                      {orb.task.category}
                    </text>

                    {/* Real-time Cognitive Risk Score badge */}
                    <text
                      x={orb.cx}
                      y={orb.cy + (orb.radius + 37)}
                      textAnchor="middle"
                      fill={orb.urgency === 'critical' ? '#F87171' : orb.urgency === 'warn' ? '#FBBF24' : '#A78BFA'}
                      className="font-mono text-[9px] font-bold tracking-wider opacity-90"
                    >
                      RISK: {Math.round(orb.score * 100)}%
                    </text>

                    {/* Inside text for Completion Progress Percentage */}
                    <text
                      x={orb.cx}
                      y={orb.cy + 4}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      className="font-mono text-[10px] font-bold"
                    >
                      {orb.progressPercent}%
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
