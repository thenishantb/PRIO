import React from 'react';
import { 
  LayoutDashboard, 
  CheckSquare, 
  MessageSquareCode, 
  Calendar, 
  Heart, 
  BarChart3, 
  Bell, 
  Menu, 
  X,
  Compass,
  LogOut
} from 'lucide-react';
import { useAppStore } from '../../store/taskStore';
import PrioLogo from '../common/PrioLogo';

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
  isMobileOpen: boolean;
  onMobileToggle: () => void;
  productivityScore: number;
}

export default function Sidebar({ 
  currentView, 
  onViewChange, 
  isMobileOpen, 
  onMobileToggle,
  productivityScore
}: SidebarProps) {
  const { user, logout } = useAppStore();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tasks Queue', icon: CheckSquare },
    { id: 'ai', label: 'AI Companion', icon: MessageSquareCode },
    { id: 'calendar', label: 'Timeblock Calendar', icon: Calendar },
    { id: 'habits', label: 'Habit Streaks', icon: Heart },
    { id: 'analytics', label: 'Productivity Labs', icon: BarChart3 },
  ];

  const handleNav = (id: string) => {
    onViewChange(id);
    if (isMobileOpen) {
      onMobileToggle();
    }
  };

  const userName = user?.name || 'Nishant';
  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'NB';

  const navContent = (
    <div className="flex flex-col h-full bg-[#111118] border-r border-[rgba(255,255,255,0.08)] overflow-y-auto scrollbar-thin">
      {/* Brand Header */}
      <div className="flex items-center justify-between p-6 border-b border-[rgba(255,255,255,0.08)] shrink-0">
        <PrioLogo size="md" withSubtitle={true} animate={true} align="left" />
        <button onClick={onMobileToggle} className="lg:hidden text-[#94A3B8] hover:text-white">
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* User Mini Profile */}
      <div className="p-4 mx-4 my-6 rounded-xl bg-gradient-to-b from-[#1A1A24] to-[#111118] border border-[rgba(255,255,255,0.06)] flex flex-col items-center shrink-0">
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#A855F7] p-0.5 shadow-md">
            <div className="w-full h-full rounded-full bg-[#0A0A0F] flex items-center justify-center text-white font-sans font-bold text-lg">
              {initials}
            </div>
          </div>
          <span className="absolute bottom-0 right-0 w-4 h-4 bg-[#10B981] border-2 border-[#111118] rounded-full"></span>
        </div>
        <h4 className="font-sans font-medium text-white text-sm mt-3 text-center truncate w-full px-2" title={userName}>{userName}</h4>
        <p className="font-mono text-[10px] text-[#94A3B8] mt-0.5 truncate w-full text-center px-2" title={user?.email || 'Premium Planner'}>
          {user?.email || 'Premium Planner'}
        </p>

        {/* Productivity Score Indicator */}
        <div className="w-full mt-4">
          <div className="flex justify-between text-[11px] font-mono text-[#94A3B8] mb-1">
            <span>Productivity Labs</span>
            <span className="text-[#06B6D4] font-semibold">{productivityScore}%</span>
          </div>
          <div className="w-full h-1.5 bg-[#0A0A0F] rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] rounded-full transition-all duration-500" 
              style={{ width: `${productivityScore}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="px-4 space-y-1 shrink-0">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-sans text-sm font-medium transition-all duration-200 group ${
                isActive 
                  ? 'bg-gradient-to-r from-[#7C3AED]/20 to-[#06B6D4]/10 text-white border-l-4 border-[#7C3AED]' 
                  : 'text-[#94A3B8] hover:bg-[#1A1A24]/60 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 transition-colors ${
                isActive ? 'text-[#06B6D4]' : 'text-[#94A3B8] group-hover:text-white'
              }`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Flex Spacer to push footer down */}
      <div className="flex-1 min-h-[20px]" />

      {/* System Footer */}
      <div className="p-6 border-t border-[rgba(255,255,255,0.08)] shrink-0 space-y-4">
        <button
          onClick={() => logout()}
          className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl font-sans text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all duration-200 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-[#10B981] animate-ping"></span>
          <p className="font-mono text-[10px] text-[#94A3B8]">SYSTEM STATUS: SECURE</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 z-20">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      <div className={`lg:hidden fixed inset-0 z-40 transition-opacity duration-300 ${
        isMobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}>
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onMobileToggle}></div>
        <div className={`absolute top-0 bottom-0 left-0 w-64 max-w-xs transition-transform duration-300 transform ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
          {navContent}
        </div>
      </div>
    </>
  );
}
