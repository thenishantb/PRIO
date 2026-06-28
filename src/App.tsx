import React, { useEffect, useState } from 'react';
import Sidebar from './components/layout/Sidebar';
import TopBar from './components/layout/TopBar';
import UrgencyHeatmap from './components/dashboard/UrgencyHeatmap';
import MorningBriefingCard from './components/dashboard/MorningBriefingCard';
import AIScheduleView from './components/dashboard/AIScheduleView';
import TaskCard from './components/tasks/TaskCard';
import TaskDetailModal from './components/tasks/TaskDetailModal';
import AIAssistantPanel from './components/ai/AIAssistantPanel';
import CalendarView from './components/calendar/CalendarView';
import HabitsView from './components/habits/HabitsView';
import AnalyticsView from './components/analytics/AnalyticsView';
import AuthView from './components/auth/AuthView';

import { useAppStore } from './store/taskStore';
import { Task, MorningBriefing, DailySchedule, Message } from './types';
import { Sparkles, Plus, Search, Filter, Kanban, List, CheckCircle } from 'lucide-react';

export default function App() {
  const {
    tasks,
    habits,
    habitLogs,
    notifications,
    user,
    isLoading,
    error,
    fetchInitialData,
    createTask,
    updateTask,
    completeTask,
    deleteTask,
    addSubtask,
    toggleSubtask,
    createHabit,
    deleteHabit,
    logHabit,
    markNotificationRead,
    prioritizeTasks,
    generateSchedule,
    generateBreakdown,
    getMorningBriefing,
    runRiskAssessment,
    sendChatMessage
  } = useAppStore();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getSyncButtonText = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Run Morning Sync';
    if (hour < 17) return 'Run Afternoon Sync';
    return 'Run Evening Sync';
  };

  const [currentView, setCurrentView] = useState('dashboard');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Task View controls
  const [taskLayout, setTaskLayout] = useState<'kanban' | 'list'>('kanban');
  const [taskCategoryFilter, setTaskCategoryFilter] = useState('all');
  const [taskSearchQuery, setTaskSearchQuery] = useState('');

  // Add Task Modal Form
  const [showAddTask, setShowAddTask] = useState(false);
  const [addTaskTitle, setAddTaskTitle] = useState('');
  const [addTaskDesc, setAddTaskDesc] = useState('');
  const [addTaskCategory, setAddTaskCategory] = useState('academic');
  const [addTaskPriority, setAddTaskPriority] = useState('MEDIUM');
  const [addTaskDeadline, setAddTaskDeadline] = useState('');
  const [addTaskEstMinutes, setAddTaskEstMinutes] = useState(45);

  // AI states
  const [isAIWorking, setIsAIWorking] = useState(false);
  const [morningBrief, setMorningBrief] = useState<MorningBriefing | null>(null);
  const [dailySched, setDailySched] = useState<DailySchedule | null>(null);
  const [chatFeed, setChatFeed] = useState<Message[]>([]);

  // Initial load
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Set up seed conversation greeting on first launch
  useEffect(() => {
    if (chatFeed.length === 0 && user) {
      setChatFeed([
        {
          role: 'model',
          content: `Hello ${user.name}! I am your PRIO active companion. I've finished scanning your upcoming assignments, exam preps, and daily syncs. Click one of the quick commands or tell me what we are planning today.`,
          timestamp: new Date().toISOString()
        }
      ]);
    }
  }, [chatFeed, user]);

  // Triggering actions
  const handleAIAction = async (actionType: string) => {
    setIsAIWorking(true);
    try {
      if (actionType === 'prioritize') {
        await prioritizeTasks();
      } else if (actionType === 'risk') {
        await runRiskAssessment();
      } else if (actionType === 'briefing') {
        const brief = await getMorningBriefing();
        setMorningBrief(brief);
      } else if (actionType === 'schedule') {
        const sched = await generateSchedule();
        setDailySched(sched);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAIWorking(false);
    }
  };

  // Submit AI conversational text
  const handleSendChat = async (messageText: string) => {
    // Append user message immediately
    const userMsg: Message = {
      role: 'user',
      content: messageText,
      timestamp: new Date().toISOString()
    };
    setChatFeed((prev) => [...prev, userMsg]);
    setIsAIWorking(true);

    try {
      const response = await sendChatMessage(messageText);
      const assistantMsg: Message = {
        role: 'model',
        content: response.message || response.reply || "I'm sorry, I couldn't generate a response at the moment.",
        timestamp: new Date().toISOString()
      };
      setChatFeed((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAIWorking(false);
    }
  };

  // Submit new task creation manually
  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addTaskTitle.trim()) {
      await createTask({
        title: addTaskTitle.trim(),
        description: addTaskDesc.trim(),
        category: addTaskCategory,
        priority: addTaskPriority as any,
        deadline: addTaskDeadline ? new Date(addTaskDeadline).toISOString() : undefined,
        estimatedMinutes: Number(addTaskEstMinutes)
      });
      setAddTaskTitle('');
      setAddTaskDesc('');
      setAddTaskDeadline('');
      setShowAddTask(false);
      // Run risk assessment auto to compute risk for new task
      handleAIAction('risk');
    }
  };

  // Filter tasks based on view search and category selection
  const getFilteredTasks = () => {
    return tasks.filter((t) => {
      let matchesCategory = false;
      if (taskCategoryFilter === 'all') {
        matchesCategory = true;
      } else {
        const catLower = (t.category || '').toLowerCase();
        const tagsLower = (t.tags || []).map(tag => tag.toLowerCase());
        
        if (taskCategoryFilter === 'academic') {
          matchesCategory = 
            catLower === 'academic' || 
            catLower === 'assignment' || 
            catLower === 'exam' || 
            catLower === 'study' ||
            tagsLower.includes('academic') ||
            tagsLower.includes('exam') ||
            tagsLower.includes('assignment') ||
            tagsLower.includes('study') ||
            tagsLower.includes('school');
        } else if (taskCategoryFilter === 'work') {
          matchesCategory = 
            catLower === 'work' || 
            catLower === 'meeting' || 
            catLower === 'project' || 
            catLower === 'job' || 
            catLower === 'sync' || 
            catLower === 'operations' ||
            tagsLower.includes('work') ||
            tagsLower.includes('meeting') ||
            tagsLower.includes('project') ||
            tagsLower.includes('job') ||
            tagsLower.includes('sync') ||
            tagsLower.includes('operations');
        } else if (taskCategoryFilter === 'personal') {
          matchesCategory = 
            catLower === 'personal' || 
            catLower === 'payment' || 
            catLower === 'bill' || 
            catLower === 'chore' || 
            catLower === 'health' || 
            catLower === 'life' ||
            tagsLower.includes('personal') ||
            tagsLower.includes('payment') ||
            tagsLower.includes('bill') ||
            tagsLower.includes('chore') ||
            tagsLower.includes('health') ||
            tagsLower.includes('life');
        } else {
          matchesCategory = catLower === taskCategoryFilter || tagsLower.includes(taskCategoryFilter);
        }
      }

      const matchesSearch = t.title.toLowerCase().includes(taskSearchQuery.toLowerCase()) || 
                            (t.description && t.description.toLowerCase().includes(taskSearchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  };

  // Compute stats for Sidebar and panels
  const productivityScore = user ? user.productivityScore : 78;

  if (isLoading && !user) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] font-sans text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#7C3AED] to-[#06B6D4] flex items-center justify-center shadow-xl shadow-[#7C3AED]/20 animate-spin mb-4">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <p className="font-mono text-xs text-[#06B6D4] uppercase tracking-widest animate-pulse">Initializing Dynamic Console...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  return (
    <div className="min-h-screen bg-[#0A0A0F] font-sans antialiased text-white flex">
      
      {/* Sidebar navigation panel */}
      <Sidebar 
        currentView={currentView}
        onViewChange={(view) => setCurrentView(view)}
        isMobileOpen={isMobileOpen}
        onMobileToggle={() => setIsMobileOpen(!isMobileOpen)}
        productivityScore={productivityScore}
      />

      {/* Main viewport segment */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        
        {/* Top Header bar */}
        <TopBar 
          viewTitle={currentView}
          onMobileToggle={() => setIsMobileOpen(!isMobileOpen)}
          notifications={notifications}
          onMarkRead={markNotificationRead}
          onRunRiskAssessment={() => handleAIAction('risk')}
          isAIWorking={isAIWorking}
        />

        {/* Dynamic Panels */}
        <main className="flex-1 overflow-y-auto">
          
          {/* DASHBOARD VIEW */}
          {currentView === 'dashboard' && (
            <div className="p-6 space-y-6 max-w-7xl mx-auto">
              
              {/* Dynamic Header Coaching Welcome block */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-4.5 gap-4">
                <div>
                  <h2 className="font-sans font-bold text-xl text-white tracking-tight">
                    {getGreeting()}, {user?.name || 'Nishant'}.
                  </h2>
                  <p className="font-sans text-xs text-[#94A3B8] mt-1">
                    Your focus is locked. You have <span className="text-[#06B6D4] font-semibold">{tasks.filter(t => t.status !== 'COMPLETED').length} active orbits</span> on your task queue today.
                  </p>
                </div>

                <div className="flex space-x-3">
                  <button 
                    onClick={() => handleAIAction('briefing')}
                    disabled={isAIWorking}
                    className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#7C3AED]/20 hover:bg-[#7C3AED]/35 text-[#06B6D4] text-xs font-mono font-semibold border border-[#7C3AED]/30 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{getSyncButtonText()}</span>
                  </button>

                  <button 
                    onClick={() => handleAIAction('schedule')}
                    disabled={isAIWorking}
                    className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#06B6D4] hover:opacity-95 text-black text-xs font-sans font-semibold shadow-lg shadow-[#06B6D4]/25 transition-all cursor-pointer"
                  >
                    <span>Orchestrate My Day</span>
                  </button>
                </div>
              </div>

              {/* Cognitive Urgency Heatmap signature block */}
              <UrgencyHeatmap 
                tasks={tasks}
                onSelectTask={(task) => setSelectedTask(task)}
              />

              {/* Dashboard split row: Briefing & AISchedule */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <MorningBriefingCard 
                  briefing={morningBrief}
                  onRefresh={() => handleAIAction('briefing')}
                  isLoading={isAIWorking}
                />

                <AIScheduleView 
                  schedule={dailySched}
                  onGenerate={() => handleAIAction('schedule')}
                  isLoading={isAIWorking}
                />
              </div>

            </div>
          )}

          {/* TASKS QUEUE VIEW */}
          {currentView === 'tasks' && (
            <div className="p-6 space-y-6 max-w-7xl mx-auto">
              
              {/* Header and Controller Row */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-5 gap-4">
                <div>
                  <h3 className="font-sans font-bold text-lg text-white">Active Tasks Queue</h3>
                  <p className="font-sans text-xs text-[#94A3B8] mt-1">Manage deadlines, trigger subtask breakdowns, and prioritize with Gemini.</p>
                </div>

                <div className="flex items-center space-x-3.5">
                  <button
                    onClick={() => handleAIAction('prioritize')}
                    disabled={isAIWorking}
                    className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border border-[#06B6D4]/30 bg-[#06B6D4]/5 text-[#06B6D4] hover:bg-[#06B6D4]/15 text-xs font-semibold font-sans transition-all duration-200 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Prioritize</span>
                  </button>

                  <button 
                    onClick={() => setShowAddTask(true)}
                    className="flex items-center space-x-1 px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#7C3AED]/80 text-white text-xs font-semibold shadow-lg shadow-[#7C3AED]/25 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Task</span>
                  </button>
                </div>
              </div>

              {/* Filters / layouts toolbar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#111118] border border-[rgba(255,255,255,0.06)]">
                
                {/* Search & Category filter */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto font-sans text-xs">
                  <div className="relative flex items-center">
                    <Search className="w-4 h-4 text-gray-500 absolute left-3" />
                    <input 
                      type="text" 
                      placeholder="Search queue..." 
                      value={taskSearchQuery}
                      onChange={(e) => setTaskSearchQuery(e.target.value)}
                      className="rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2 pl-9 text-xs text-white focus:outline-none focus:border-[#7C3AED]/60 w-full sm:w-48"
                    />
                  </div>

                  <select
                    value={taskCategoryFilter}
                    onChange={(e) => setTaskCategoryFilter(e.target.value)}
                    className="rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7C3AED]/60"
                  >
                    <option value="all">All Categories</option>
                    <option value="academic">Academic</option>
                    <option value="work">Work</option>
                    <option value="personal">Personal</option>
                  </select>
                </div>

                {/* Grid Layout Toggles */}
                <div className="flex items-center space-x-2 bg-[#0A0A0F] rounded-lg p-1 border border-[rgba(255,255,255,0.06)]">
                  <button 
                    onClick={() => setTaskLayout('kanban')}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${taskLayout === 'kanban' ? 'bg-[#7C3AED] text-white' : 'text-[#94A3B8] hover:text-white'}`}
                    title="Kanban columns"
                  >
                    <Kanban className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => setTaskLayout('list')}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${taskLayout === 'list' ? 'bg-[#7C3AED] text-white' : 'text-[#94A3B8] hover:text-white'}`}
                    title="Simple list grid"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Tasks rendering layout */}
              {getFilteredTasks().length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center border border-dashed border-[rgba(255,255,255,0.08)] rounded-2xl bg-[#111118]/40 p-6 text-center">
                  <CheckCircle className="w-8 h-8 text-[#10B981] opacity-40 mb-3 animate-bounce" />
                  <p className="font-sans text-sm text-[#94A3B8]">Clear horizon! No matching active tasks found in your queue.</p>
                </div>
              ) : taskLayout === 'kanban' ? (
                /* Kanban View layout mapping */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Column 1: Pending */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-2">
                      <span className="font-sans font-bold text-xs text-white">READY TO LAUNCH</span>
                      <span className="font-mono text-[10px] bg-[#1A1A24] text-[#94A3B8] px-2 py-0.5 rounded">
                        {getFilteredTasks().filter(t => t.status === 'PENDING').length}
                      </span>
                    </div>
                    <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
                      {getFilteredTasks().filter(t => t.status === 'PENDING').map(task => (
                        <TaskCard 
                          key={task.id} 
                          task={task} 
                          onSelect={(t) => setSelectedTask(t)} 
                          onComplete={completeTask} 
                          onDelete={deleteTask}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Column 2: In Progress */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-2">
                      <span className="font-sans font-bold text-xs text-[#06B6D4]">ACTIVE FOCUS</span>
                      <span className="font-mono text-[10px] bg-[#1A1A24] text-[#06B6D4] px-2 py-0.5 rounded">
                        {getFilteredTasks().filter(t => t.status === 'IN_PROGRESS').length}
                      </span>
                    </div>
                    <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
                      {getFilteredTasks().filter(t => t.status === 'IN_PROGRESS').map(task => (
                        <TaskCard 
                          key={task.id} 
                          task={task} 
                          onSelect={(t) => setSelectedTask(t)} 
                          onComplete={completeTask} 
                          onDelete={deleteTask}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Column 3: Completed */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-2">
                      <span className="font-sans font-bold text-xs text-[#10B981]">COMPLETED INSIGHTS</span>
                      <span className="font-mono text-[10px] bg-[#1A1A24] text-[#10B981] px-2 py-0.5 rounded">
                        {getFilteredTasks().filter(t => t.status === 'COMPLETED').length}
                      </span>
                    </div>
                    <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
                      {getFilteredTasks().filter(t => t.status === 'COMPLETED').map(task => (
                        <TaskCard 
                          key={task.id} 
                          task={task} 
                          onSelect={(t) => setSelectedTask(t)} 
                          onComplete={completeTask} 
                          onDelete={deleteTask}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* Simple Grid List Layout */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {getFilteredTasks().map((task) => (
                    <TaskCard 
                      key={task.id} 
                      task={task} 
                      onSelect={(t) => setSelectedTask(t)} 
                      onComplete={completeTask} 
                      onDelete={deleteTask}
                    />
                  ))}
                </div>
              )}

            </div>
          )}

          {/* AI INTERACTIVE COMPANION VIEW */}
          {currentView === 'ai' && (
            <AIAssistantPanel 
              messages={chatFeed}
              onSendMessage={handleSendChat}
              isLoading={isAIWorking}
              onRunAction={handleAIAction}
            />
          )}

          {/* TIMEBLOCK CALENDAR VIEW */}
          {currentView === 'calendar' && (
            <CalendarView 
              tasks={tasks}
              onGenerateDailySchedule={() => handleAIAction('schedule')}
              onUpdateTask={updateTask}
              isAIWorking={isAIWorking}
            />
          )}

          {/* HABITS TRACKER VIEW */}
          {currentView === 'habits' && (
            <HabitsView 
              habits={habits}
              logs={habitLogs}
              onCreateHabit={createHabit}
              onDeleteHabit={deleteHabit}
              onLogHabit={logHabit}
            />
          )}

          {/* PRODUCTIVITY LABS VIEW */}
          {currentView === 'analytics' && (
            <AnalyticsView tasksCount={tasks.length} />
          )}

        </main>
      </div>

      {/* MODAL: TASK EXPLORE DETAIL (SHEET) */}
      {selectedTask && (() => {
        const activeSelectedTask = tasks.find(t => t.id === selectedTask.id) || selectedTask;
        return (
          <TaskDetailModal 
            task={activeSelectedTask}
            onClose={() => setSelectedTask(null)}
            onAddSubtask={addSubtask}
            onToggleSubtask={toggleSubtask}
            onGenerateBreakdown={async (taskId) => {
              setIsAIWorking(true);
              try {
                await generateBreakdown(taskId);
              } catch (err) {
                console.error("Failed to generate breakdown:", err);
              } finally {
                setIsAIWorking(false);
              }
            }}
            onUpdateTask={updateTask}
            isAIWorking={isAIWorking}
          />
        );
      })()}

      {/* MODAL: QUICK ADD TASK FORM */}
      {showAddTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setShowAddTask(false)}></div>
          
          <form 
            onSubmit={handleCreateTaskSubmit} 
            className="relative w-full max-w-md rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.15)] p-6 space-y-4 z-10 text-white animate-fade-in"
          >
            <h4 className="font-sans font-bold text-sm text-white">Add Task Queue Record</h4>
            
            <div className="space-y-3 font-sans text-xs">
              <div>
                <label className="block text-[#94A3B8] mb-1">Task Title</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Study machine learning sequences..."
                  value={addTaskTitle}
                  onChange={(e) => setAddTaskTitle(e.target.value)}
                  className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2.5 text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60"
                />
              </div>

              <div>
                <label className="block text-[#94A3B8] mb-1">Description</label>
                <textarea 
                  placeholder="Focus details for study milestones..."
                  value={addTaskDesc}
                  onChange={(e) => setAddTaskDesc(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2.5 text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#94A3B8] mb-1">Category</label>
                  <select
                    value={addTaskCategory}
                    onChange={(e) => setAddTaskCategory(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2.5 text-white focus:outline-none focus:border-[#7C3AED]/60"
                  >
                    <option value="academic">Academic</option>
                    <option value="work">Work</option>
                    <option value="personal">Personal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#94A3B8] mb-1">Priority</label>
                  <select
                    value={addTaskPriority}
                    onChange={(e) => setAddTaskPriority(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2.5 text-white focus:outline-none focus:border-[#7C3AED]/60"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#94A3B8] mb-1">Deadline Date</label>
                  <input 
                    type="datetime-local" 
                    value={addTaskDeadline}
                    onChange={(e) => setAddTaskDeadline(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2 text-white focus:outline-none focus:border-[#7C3AED]/60"
                  />
                </div>

                <div>
                  <label className="block text-[#94A3B8] mb-1">Focus Minutes</label>
                  <input 
                    type="number" 
                    value={addTaskEstMinutes}
                    onChange={(e) => setAddTaskEstMinutes(Number(e.target.value))}
                    className="w-full rounded-lg bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-2 text-white focus:outline-none focus:border-[#7C3AED]/60"
                  />
                </div>
              </div>
            </div>

            <div className="flex space-x-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowAddTask(false)}
                className="flex-1 py-2 rounded-lg bg-[#0A0A0F] hover:bg-[#1A1A24] border border-[rgba(255,255,255,0.08)] text-xs text-[#94A3B8] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#7C3AED]/80 text-xs font-semibold text-white transition-colors border border-[#7C3AED]/20 shadow-lg shadow-[#7C3AED]/25"
              >
                Add to Queue
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
