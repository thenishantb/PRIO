import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Mic, 
  MicOff, 
  Sparkles, 
  CornerDownLeft, 
  HelpCircle, 
  Compass, 
  CheckSquare, 
  AlertTriangle,
  Flame,
  Bot
} from 'lucide-react';
import { Message } from '../../types';
import { useAppStore } from '../../store/taskStore';

interface AIAssistantPanelProps {
  messages: Message[];
  onSendMessage: (msg: string) => Promise<any>;
  isLoading: boolean;
  onRunAction: (type: string, arg?: any) => void;
}

export default function AIAssistantPanel({
  messages,
  onSendMessage,
  isLoading,
  onRunAction
}: AIAssistantPanelProps) {
  const { user } = useAppStore();
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordFeedback, setRecordFeedback] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Quick Action templates
  const starterChips = [
    { label: "What should I focus on right now?", prompt: "What should I focus on right now based on my deadlines?" },
    { label: "Prioritize my day", prompt: "Please re-prioritize all my pending tasks and advise which ones are critical." },
    { label: "What are my upcoming risks?", prompt: "Analyze my tasks and highlight which ones are at high risk of being missed." },
    { label: "Create task: Pay electricity bill", prompt: "Create a task: Pay electricity bill before Thursday 10pm." }
  ];

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() && !isLoading) {
      onSendMessage(inputText.trim());
      setInputText('');
    }
  };

  const handleChipClick = (promptText: string) => {
    if (!isLoading) {
      onSendMessage(promptText);
    }
  };

  // Web Speech API Voice Recognition
  const handleVoiceToggle = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      alert("Web Speech API is not supported in this browser. Please use a modern browser like Chrome.");
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onstart = () => {
      setIsRecording(true);
      setRecordFeedback("Listening carefully to your transcript...");
    };

    rec.onresult = async (event: any) => {
      const transcript = event.results[0][0].transcript;
      setIsRecording(false);
      if (transcript.trim()) {
        setInputText(transcript);
        // Process transcript directly or let user edit
        setRecordFeedback(`Heard: "${transcript}"`);
      }
    };

    rec.onerror = (e: any) => {
      console.error("Speech Recognition error:", e);
      setIsRecording(false);
      setRecordFeedback("Speech failed or timed out. Please retry.");
    };

    rec.onend = () => {
      setIsRecording(false);
    };

    rec.start();
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#0A0A0F]">
      
      {/* Sidebar Quick Action Triggers (Desktop only) */}
      <div className="hidden lg:flex lg:flex-col lg:w-80 bg-[#111118] border-r border-[rgba(255,255,255,0.08)] p-6 shrink-0 justify-between">
        <div className="space-y-6">
          <div className="flex items-center space-x-2.5">
            <Bot className="w-5 h-5 text-[#06B6D4]" />
            <h3 className="font-sans font-bold text-sm text-white">Coach Workspace</h3>
          </div>

          <p className="font-sans text-xs text-[#94A3B8] leading-relaxed">
            Interact with your assistant to dynamically change schedules, log completions, or extract complex checklists from voice files.
          </p>

          <div className="space-y-3.5 pt-4">
            <h4 className="font-mono text-[9px] uppercase tracking-widest text-[#94A3B8]">Quick Action Scripts</h4>
            {starterChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleChipClick(chip.prompt)}
                className="w-full text-left p-3 rounded-xl bg-[#0A0A0F]/50 hover:bg-[#1A1A24] border border-[rgba(255,255,255,0.04)] hover:border-[#06B6D4]/30 text-xs text-white leading-snug transition-all duration-250 font-sans cursor-pointer flex items-center justify-between group"
              >
                <span>{chip.label}</span>
                <span className="text-[#06B6D4] opacity-0 group-hover:opacity-100 transition-opacity">⚡</span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.04)] text-[10px] font-mono text-[#94A3B8] flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-[#06B6D4] animate-ping" />
          <span>Active Context: Task Planning</span>
        </div>
      </div>

      {/* Primary Conversational Workspace */}
      <div className="flex-1 flex flex-col justify-between overflow-hidden">
        
        {/* Chat Feed */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          
          {/* Welcome Message if empty */}
          {messages.length === 0 && (
            <div className="max-w-md mx-auto text-center py-12 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#06B6D4]/10 border border-[#06B6D4]/20 flex items-center justify-center mx-auto text-[#06B6D4]">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <h4 className="font-sans font-bold text-white text-base">Proactive Assistant Activated</h4>
              <p className="font-sans text-xs text-[#94A3B8] leading-relaxed">
                {user?.name || 'Nishant'}, I am ready. Try typing a prompt, executing a prioritization action from the side rail, or clicking the mic to speak a new task naturally.
              </p>
            </div>
          )}

          {/* Render Messages */}
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div 
                key={idx} 
                className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex items-start space-x-3.5 max-w-[85%] ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
                  
                  {/* Avatar Icons */}
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                    isUser 
                      ? 'bg-[#7C3AED]/20 border-[#7C3AED]/30 text-[#A855F7]' 
                      : 'bg-[#06B6D4]/20 border-[#06B6D4]/30 text-[#06B6D4]'
                  }`}>
                    {isUser ? <Flame className="w-4 h-4" /> : <Bot className="w-4 h-4 animate-bounce-slow" />}
                  </div>

                  {/* Bubble Content */}
                  <div className={`p-4 rounded-2xl border font-sans text-xs leading-relaxed ${
                    isUser 
                      ? 'bg-[#1A1A24] border-[rgba(124,58,237,0.2)] text-white' 
                      : 'bg-[#111118] border-[rgba(255,255,255,0.06)] text-white'
                  }`}>
                    <p className="whitespace-pre-line">{msg.content}</p>
                    <span className="block text-[9px] font-mono text-gray-500 mt-2 text-right">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Loading bubble */}
          {isLoading && (
            <div className="flex justify-start">
              <div className="flex items-start space-x-3.5 max-w-[85%] animate-pulse">
                <div className="w-8 h-8 rounded-lg bg-[#06B6D4]/10 border border-[#06B6D4]/10 flex items-center justify-center text-[#06B6D4]">
                  <Bot className="w-4 h-4 animate-spin-slow" />
                </div>
                <div className="p-4 rounded-2xl bg-[#111118]/60 border border-[rgba(255,255,255,0.03)] flex items-center space-x-2">
                  <span className="w-1.5 h-1.5 bg-[#06B6D4] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 bg-[#06B6D4] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 bg-[#06B6D4] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input box section */}
        <div className="p-6 border-t border-[rgba(255,255,255,0.08)] bg-[#111118]/40 space-y-3">
          
          {/* Waveform and Feedback banner when active */}
          {isRecording && (
            <div className="p-3 rounded-xl bg-[#06B6D4]/10 border border-[#06B6D4]/20 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EF4444] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#EF4444]"></span>
                </span>
                <span className="font-sans text-xs text-[#06B6D4] font-medium">{recordFeedback}</span>
              </div>
              
              {/* Visual audio waveform */}
              <div className="flex items-end space-x-1 h-4 select-none">
                <span className="w-0.5 bg-[#06B6D4] rounded-full animate-[pulse_0.4s_infinite_alternate]" style={{ height: '30%' }} />
                <span className="w-0.5 bg-[#06B6D4] rounded-full animate-[pulse_0.6s_infinite_alternate]" style={{ height: '70%' }} />
                <span className="w-0.5 bg-[#06B6D4] rounded-full animate-[pulse_0.3s_infinite_alternate]" style={{ height: '90%' }} />
                <span className="w-0.5 bg-[#06B6D4] rounded-full animate-[pulse_0.5s_infinite_alternate]" style={{ height: '40%' }} />
              </div>
            </div>
          )}

          {recordFeedback && !isRecording && (
            <div className="text-[11px] font-sans text-[#94A3B8] italic pl-2">
              💡 {recordFeedback}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex items-center space-x-3">
            {/* Native Mic button */}
            <button
              type="button"
              onClick={handleVoiceToggle}
              className={`p-3.5 rounded-xl border transition-all duration-200 shrink-0 cursor-pointer ${
                isRecording 
                  ? 'bg-[#EF4444]/20 border-[#EF4444] text-[#EF4444] shadow-lg shadow-[#EF4444]/10' 
                  : 'bg-[#0A0A0F] border-[rgba(255,255,255,0.08)] text-[#94A3B8] hover:text-white hover:border-[#06B6D4]/40'
              }`}
              title="Voice Input (Speech-to-text)"
            >
              {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* Input area */}
            <div className="flex-1 relative flex items-center">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isRecording ? "Listening to voice input..." : "Converse with your Chief-of-Staff assistant..."}
                disabled={isLoading || isRecording}
                className="w-full rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-4 py-3.5 pr-12 text-xs text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/80 transition-all font-sans"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isLoading}
                className="absolute right-2 p-2 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white hover:opacity-90 transition-opacity disabled:opacity-45 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Quick micro advice */}
          <div className="flex items-center justify-between text-[10px] font-mono text-[#475569] px-2 pt-1.5 select-none">
            <span>PRESS ENTER TO SEND MESSAGE</span>
            <span>GEMINI COMPANION ACTIVE</span>
          </div>
        </div>

      </div>
    </div>
  );
}
