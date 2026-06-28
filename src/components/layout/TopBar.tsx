import React, { useState } from 'react';
import { Bell, ShieldAlert, Sparkles, AlertTriangle, Menu, Check } from 'lucide-react';
import { Notification } from '../../types';

interface TopBarProps {
  viewTitle: string;
  onMobileToggle: () => void;
  notifications: Notification[];
  onMarkRead: (id: string) => void;
  onRunRiskAssessment: () => void;
  isAIWorking: boolean;
}

export default function TopBar({
  viewTitle,
  onMobileToggle,
  notifications,
  onMarkRead,
  onRunRiskAssessment,
  isAIWorking
}: TopBarProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const unread = notifications.filter(n => !n.isRead);

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[rgba(255,255,255,0.08)] bg-[#0A0A0F]/90 px-6 backdrop-blur-md">
      <div className="flex items-center space-x-4">
        {/* Mobile Hamburger */}
        <button 
          onClick={onMobileToggle} 
          className="text-[#94A3B8] hover:text-white lg:hidden focus:outline-none"
        >
          <Menu className="w-6 h-6" />
        </button>
        <h2 className="font-sans font-bold text-lg text-white capitalize tracking-tight">
          {viewTitle === 'ai' ? 'AI Companion Assistant' : viewTitle}
        </h2>
      </div>

      <div className="flex items-center space-x-4">
        {/* Proactive Risk Assessment AI trigger */}
        <button
          onClick={onRunRiskAssessment}
          disabled={isAIWorking}
          className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-[#06B6D4]/30 bg-[#06B6D4]/5 text-xs text-[#06B6D4] hover:bg-[#06B6D4]/15 transition-all duration-200"
        >
          <Sparkles className={`w-3.5 h-3.5 ${isAIWorking ? 'animate-spin' : ''}`} />
          <span>{isAIWorking ? 'Scanning...' : 'AI Risk Assessment'}</span>
        </button>

        {/* Notifications Icon with dropdown */}
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg bg-[#111118] border border-[rgba(255,255,255,0.08)] text-[#94A3B8] hover:text-white transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unread.length > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EF4444] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#EF4444]"></span>
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 rounded-xl bg-[#111118] border border-[rgba(255,255,255,0.1)] shadow-2xl p-4 z-50">
              <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-2 mb-2">
                <h4 className="font-sans font-semibold text-sm text-white">Smart Alerts</h4>
                <span className="font-mono text-[10px] bg-[#7C3AED]/20 text-[#06B6D4] px-1.5 py-0.5 rounded">
                  {unread.length} unread
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2.5 my-2">
                {notifications.length === 0 ? (
                  <p className="text-center text-xs text-[#94A3B8] py-4">No alarms active at the moment.</p>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      className={`p-2.5 rounded-lg border transition-all ${
                        notif.isRead 
                          ? 'bg-[#0A0A0F]/40 border-[rgba(255,255,255,0.03)]' 
                          : 'bg-[#1A1A24] border-[rgba(6,182,212,0.15)] shadow-md shadow-[#06B6D4]/5'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-sans font-medium text-xs text-white">{notif.title}</p>
                          <p className="font-sans text-[11px] text-[#94A3B8] mt-1 leading-relaxed">{notif.body}</p>
                          <span className="font-mono text-[9px] text-[#475569] block mt-1">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {!notif.isRead && (
                          <button 
                            onClick={() => onMarkRead(notif.id)}
                            className="p-1 rounded bg-[#0A0A0F] text-[#10B981] hover:bg-[#10B981]/10"
                            title="Mark read"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-[rgba(255,255,255,0.06)] pt-2 text-center">
                <button 
                  onClick={() => setShowNotifications(false)}
                  className="font-sans text-[11px] text-[#94A3B8] hover:text-white transition-colors"
                >
                  Close panel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
