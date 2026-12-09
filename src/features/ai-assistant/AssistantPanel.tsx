import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { useVoiceEngine } from '@/features/voice/useVoiceEngine';
import { AIOrb } from '@/components/system/AIOrb';
import { Button } from '@/components/ui/Button';
import { dataService } from '@/services/dataService';
import type { StructuredAssistantAction } from '@/types/database';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  action?: StructuredAssistantAction | null;
  executed?: boolean;
}

export function AssistantPanel({ embedded = false }: { embedded?: boolean }) {
  const { session, userId, isDemo } = useAuth();
  const { profileQuery, tasksQuery, goalsQuery, notesQuery, examQuery, invalidateAll } =
    useSystemQueries();

  const mode = useSystemStore((s) => s.mode);
  const assistantOpen = useSystemStore((s) => s.assistantOpen);
  const setAssistantOpen = useSystemStore((s) => s.setAssistantOpen);
  const toggleAssistant = useSystemStore((s) => s.toggleAssistant);
  const orbState = useSystemStore((s) => s.orbState);
  const setOrbState = useSystemStore((s) => s.setOrbState);
  const ttsEnabled = useSystemStore((s) => s.ttsEnabled);
  const setTtsEnabled = useSystemStore((s) => s.setTtsEnabled);
  const pushNotification = useSystemStore((s) => s.pushNotification);

  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const buildContextSummary = () => {
    const tasks = tasksQuery.data || [];
    const goals = goalsQuery.data || [];
    const notes = notesQuery.data || [];
    const exam = examQuery.data;
    return JSON.stringify({
      pendingTasks: tasks
        .filter((t) => t.status !== 'completed' && t.status !== 'archived')
        .slice(0, 10)
        .map((t) => ({ id: t.id, title: t.title, priority: t.priority, due_at: t.due_at })),
      activeGoals: goals
        .filter((g) => g.status === 'active')
        .slice(0, 5)
        .map((g) => ({ id: g.id, title: g.title, progress: g.progress })),
      savedNotes: notes.slice(0, 5).map((n) => ({ title: n.title, category: n.category })),
      examProfile: exam?.examProfile
        ? {
            first_exam_date: exam.examProfile.first_exam_date,
            subjects: exam.subjects.map((s) => s.name),
            upcomingSessions: exam.studySessions
              .filter((s) => s.status === 'planned' || s.status === 'missed')
              .slice(0, 6)
              .map((s) => ({ id: s.id, title: s.title, status: s.status, start: s.scheduled_start })),
          }
        : null,
    });
  };

  const executeAction = async (msgId: string, action: StructuredAssistantAction) => {
    if (!userId || action.type === 'none') return;
    try {
      if (isDemo) {
        // Execute locally in Demo Mode
        if (action.type === 'create_task' && action.params.title) {
          await dataService.createTask(
            userId,
            {
              title: String(action.params.title),
              priority: (action.params.priority as 'critical' | 'high' | 'normal' | 'low') || 'normal',
            },
            true
          );
        } else if (action.type === 'complete_task' && action.params.id) {
          await dataService.updateTask(
            userId,
            String(action.params.id),
            { status: 'completed', completed_at: new Date().toISOString() },
            true
          );
        } else if (action.type === 'save_note' && action.params.title) {
          await dataService.createNote(
            userId,
            {
              title: String(action.params.title),
              content: String(action.params.content || ''),
              category: String(action.params.category || 'General'),
            },
            true
          );
        } else if (action.type === 'create_reminder' && action.params.title && action.params.scheduled_at) {
          await dataService.createReminder(
            userId,
            {
              title: String(action.params.title),
              scheduled_at: String(action.params.scheduled_at),
              timezone: profileQuery.data?.timezone || 'UTC',
            },
            true
          );
        } else if (action.type === 'create_goal' && action.params.title) {
          await dataService.createGoal(
            userId,
            { title: String(action.params.title) },
            true
          );
        }
      } else if (session?.access_token) {
        const res = await fetch('/api/ai/execute', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ type: action.type, params: action.params }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Action execution failed');
      }
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, executed: true } : m)));
      invalidateAll();
      pushNotification({
        kind: 'ai_response',
        title: 'System Action Executed',
        message: action.summary,
      });
    } catch (err) {
      pushNotification({
        kind: 'error',
        title: 'Action Failed',
        message: err instanceof Error ? err.message : 'Unable to execute action.',
      });
    }
  };

  const sendMessageText = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setOrbState('thinking');

    try {
      if (isDemo || !session?.access_token) {
        // Honest Demo Mode message — never pretends live Gemini API ran without a key
        const demoReply =
          'Demo Mode active: Live Gemini AI requires a signed-in Supabase session and server-side GEMINI_API_KEY. You can still test all productivity, goal, calendar, and Exam Mode features directly.';
        const assistantMsg: ChatItem = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: demoReply,
          action: null,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        setOrbState('idle');
        setLoading(false);
        return;
      }

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          message: trimmed,
          mode,
          timezone: profileQuery.data?.timezone || 'UTC',
          aiStyle: profileQuery.data?.ai_style || 'balanced',
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          contextSummary: buildContextSummary(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI service returned an error.');
      }

      const assistantMsg: ChatItem = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        action: data.action?.type !== 'none' ? data.action : null,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (assistantMsg.action && !assistantMsg.action.requiresConfirmation) {
        await executeAction(assistantMsg.id, assistantMsg.action);
      }

      if (ttsEnabled) {
        speak(data.reply);
      } else {
        setOrbState('idle');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Companion.';
      setError(msg);
      setOrbState('idle');
    } finally {
      setLoading(false);
    }
  };

  const {
    sttSupported,
    ttsSupported,
    isListening,
    isSpeaking,
    transcript,
    voiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useVoiceEngine((finalText) => {
    setInput(finalText);
    void sendMessageText(finalText);
  });

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const panelBody = (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#9B72FF]/20 px-4 py-3">
        <div className="flex items-center gap-3">
          <AIOrb state={orbState} size="sm" />
          <div>
            <p className="font-display text-xs tracking-wider text-[#F5F3FF]">
              SYSTEM COMPANION
            </p>
            <p className="text-[11px] text-[#A5A0B8]">
              {isListening
                ? 'Listening...'
                : loading
                ? 'Processing...'
                : isSpeaking
                ? 'Speaking...'
                : mode === 'exam'
                ? 'Exam Mode Context'
                : 'Upgrade Mode Context'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {ttsSupported && (
            <button
              type="button"
              aria-label={ttsEnabled ? 'Mute voice output' : 'Enable voice output'}
              onClick={() => {
                if (isSpeaking) stopSpeaking();
                setTtsEnabled(!ttsEnabled);
              }}
              className="rounded-lg p-1.5 text-[#A5A0B8] hover:bg-[#1B1930] hover:text-[#F5F3FF] cursor-pointer"
            >
              {ttsEnabled ? <Volume2 className="h-4 w-4 text-[#35D9F5]" /> : <VolumeX className="h-4 w-4" />}
            </button>
          )}
          <button
            type="button"
            aria-label="Clear conversation"
            onClick={() => setMessages([])}
            className="rounded-lg p-1.5 text-[#A5A0B8] hover:bg-[#1B1930] hover:text-[#F5F3FF] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {!embedded && (
            <button
              type="button"
              aria-label="Close assistant panel"
              onClick={() => setAssistantOpen(false)}
              className="rounded-lg p-1.5 text-[#A5A0B8] hover:bg-[#1B1930] hover:text-[#F5F3FF] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="rounded-xl border border-[#9B72FF]/15 bg-[#141426]/60 p-4 text-xs text-[#A5A0B8] space-y-2">
            <p className="font-display text-[11px] text-[#35D9F5] uppercase tracking-wider">
              Ready for input
            </p>
            <p>
              Ask me to create a quest, set a reminder, summarize today&apos;s priorities, or adjust your Exam Mode study plan.
            </p>
            <p className="text-[11px] text-[#716B86]">
              Privacy: Only your non-sensitive task/study summary is sent when you submit a message.
            </p>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#9B72FF]/20 border border-[#9B72FF]/40 text-[#F5F3FF]'
                  : 'bg-[#141426] border border-white/10 text-[#F5F3FF]'
              }`}
            >
              {m.content}
            </div>
            {m.action && (
              <div className="mt-2 max-w-[88%] rounded-xl border border-[#35D9F5]/30 bg-[#1B1930] p-3 text-xs">
                <p className="font-data text-[#35D9F5] uppercase tracking-wider">
                  Action: {m.action.type.replace(/_/g, ' ')}
                </p>
                <p className="text-[#A5A0B8] mt-1">{m.action.summary}</p>
                {m.executed ? (
                  <p className="mt-2 inline-flex items-center gap-1 text-[#34D399]">
                    <Check className="h-3.5 w-3.5" /> Applied
                  </p>
                ) : (
                  <Button
                    size="sm"
                    variant="cyan"
                    className="mt-2"
                    onClick={() => executeAction(m.id, m.action!)}
                  >
                    Confirm &amp; Execute
                  </Button>
                )}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="text-xs text-[#35D9F5] font-data animate-pulse">
            SYSTEM // Analyzing request...
          </div>
        )}

        {(error || voiceError) && (
          <div className="rounded-xl border border-[#F87171]/40 bg-[#F87171]/10 p-3 text-xs text-[#F87171]">
            {error || voiceError}
          </div>
        )}

        {isListening && transcript && (
          <div className="rounded-xl border border-[#F05BCB]/40 bg-[#F05BCB]/10 p-2.5 text-xs text-[#F5F3FF]">
            Live transcript: {transcript}
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessageText(input);
        }}
        className="border-t border-[#9B72FF]/20 p-3 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={isListening ? stopListening : startListening}
          disabled={!sttSupported}
          aria-label={isListening ? 'Stop voice input' : 'Start push-to-talk voice input'}
          title={sttSupported ? 'Push-to-talk voice command' : 'Speech recognition unavailable in this browser'}
          className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center border transition-colors cursor-pointer disabled:opacity-40 ${
            isListening
              ? 'border-[#F05BCB] bg-[#F05BCB]/20 text-[#F05BCB]'
              : 'border-[#9B72FF]/30 bg-[#141426] text-[#A5A0B8] hover:text-[#F5F3FF]'
          }`}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Issue a command or ask SYSTEM..."
          aria-label="Message AI Companion"
          className="h-10 flex-1 rounded-xl border border-[#9B72FF]/25 bg-[#090914]/90 px-3 text-sm text-[#F5F3FF] placeholder:text-[#716B86] focus:border-[#35D9F5] focus:outline-none"
        />

        <Button type="submit" size="icon" disabled={!input.trim() || loading} aria-label="Send message">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );

  if (embedded) {
    return <div className="system-panel rounded-2xl h-[calc(100vh-12rem)] min-h-[460px]">{panelBody}</div>;
  }

  return (
    <>
      {/* Floating Orb Trigger */}
      <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40">
        <AIOrb state={orbState} size="md" onClick={toggleAssistant} label="Open AI Companion" />
      </div>

      {/* Expandable Assistant Drawer */}
      <AnimatePresence>
        {assistantOpen && (
          <motion.aside
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            aria-label="AI Companion Panel"
            className="fixed bottom-36 right-4 lg:bottom-24 lg:right-6 z-40 w-[calc(100%-2rem)] max-w-md h-[520px] max-h-[70vh] rounded-2xl system-panel-elevated overflow-hidden"
          >
            {panelBody}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
