import React, { useEffect, useState } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Legend 
} from 'recharts';
import { BarChart3, TrendingUp, CheckCircle, Sparkles, AlertCircle } from 'lucide-react';

interface AnalyticsViewProps {
  tasksCount: number;
}

export default function AnalyticsView({ tasksCount }: AnalyticsViewProps) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/analytics/productivity');
        const analyticsData = await res.json();
        setData(analyticsData);
      } catch (err) {
        console.error("Error loading analytics data", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAnalytics();
  }, [tasksCount]);

  if (isLoading || !data) {
    return (
      <div className="p-6 space-y-6 max-w-7xl mx-auto animate-pulse">
        <div className="h-6 w-1/4 bg-gray-700 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-24 bg-gray-700 rounded-xl" />
          <div className="h-24 bg-gray-700 rounded-xl" />
          <div className="h-24 bg-gray-700 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-white">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-5">
        <div>
          <h3 className="font-sans font-bold text-lg text-white flex items-center space-x-2">
            <BarChart3 className="w-5.5 h-5.5 text-[#06B6D4]" />
            <span>Productivity Labs Insights</span>
          </h3>
          <p className="font-sans text-xs text-[#94A3B8] mt-1">
            Examine cognitive performance rates, completion trends, and context-aware insights computed by Gemini.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Productivity Score card */}
        <div className="rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-5 flex items-center justify-between shadow-lg">
          <div>
            <span className="font-mono text-[9px] uppercase tracking-widest text-[#94A3B8]">Productivity Score</span>
            <h4 className="font-mono font-bold text-xl text-[#06B6D4] mt-1.5">{data.productivityScore}/100</h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#06B6D4]/10 flex items-center justify-center text-[#06B6D4]">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Completion Rate card */}
        <div className="rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-5 flex items-center justify-between shadow-lg">
          <div>
            <span className="font-mono text-[9px] uppercase tracking-widest text-[#94A3B8]">Completion Rate</span>
            <h4 className="font-mono font-bold text-xl text-[#10B981] mt-1.5">{data.completionRate}%</h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#10B981]/10 flex items-center justify-center text-[#10B981]">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Tasks completed */}
        <div className="rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-5 flex items-center justify-between shadow-lg">
          <div>
            <span className="font-mono text-[9px] uppercase tracking-widest text-[#94A3B8]">Total Completed</span>
            <h4 className="font-mono font-bold text-xl text-white mt-1.5">{data.completedCount} Tasks</h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#7C3AED]/20 to-[#A855F7]/20 flex items-center justify-center text-[#A855F7]">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Imminent overdue alarms */}
        <div className="rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-5 flex items-center justify-between shadow-lg">
          <div>
            <span className="font-mono text-[9px] uppercase tracking-widest text-[#EF4444]">Overdue Alarms</span>
            <h4 className="font-mono font-bold text-xl text-[#EF4444] mt-1.5">{data.overdueCount} Alerts</h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EF4444]/10 flex items-center justify-center text-[#EF4444]">
            <AlertCircle className="w-5 h-5 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Completion History Line Chart */}
        <div className="rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-5 shadow-2xl">
          <h4 className="font-sans font-bold text-sm text-white mb-4">Weekly Task Completion Rate</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.dailyHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111118', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  labelStyle={{ color: '#F1F5F9', fontWeight: 'bold' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="completed" 
                  stroke="#06B6D4" 
                  strokeWidth={2.5} 
                  activeDot={{ r: 6 }} 
                  name="Completed"
                />
                <Line 
                  type="monotone" 
                  dataKey="tasks" 
                  stroke="#7C3AED" 
                  strokeWidth={1.5} 
                  strokeDasharray="4 4" 
                  name="Allocated Tasks"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Categories Bar Chart */}
        <div className="rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-5 shadow-2xl">
          <h4 className="font-sans font-bold text-sm text-white mb-4">Completion Stats by Category</h4>
          <div className="h-64 w-full">
            {data.categoryData && data.categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categoryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="category" stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111118', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                    labelStyle={{ color: '#F1F5F9', fontWeight: 'bold' }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Bar dataKey="total" fill="#7C3AED" radius={[4, 4, 0, 0]} name="Allocated" />
                  <Bar dataKey="completed" fill="#10B981" radius={[4, 4, 0, 0]} name="Completed" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-xs text-[#94A3B8] pt-24">Create task records across different categories to compare stats.</p>
            )}
          </div>
        </div>
      </div>

      {/* AI Insights Card */}
      <div className="rounded-2xl bg-[#111118] border border-[rgba(255,255,255,0.08)] p-6 shadow-2xl space-y-4">
        <h4 className="font-sans font-bold text-sm text-white flex items-center space-x-2">
          <Sparkles className="w-5 h-5 text-[#06B6D4]" />
          <span>Gemini Performance Synthesis</span>
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.insights.map((insight: string, idx: number) => (
            <div 
              key={idx} 
              className="p-4 rounded-xl bg-[#0A0A0F]/60 border border-[rgba(255,255,255,0.03)] font-sans text-xs leading-relaxed text-[#94A3B8]"
            >
              <div className="w-6 h-6 rounded bg-[#06B6D4]/10 flex items-center justify-center text-[#06B6D4] font-bold text-[10px] mb-3">
                0{idx + 1}
              </div>
              <p>{insight}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
