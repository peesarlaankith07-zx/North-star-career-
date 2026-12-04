import React, {useState} from 'react';
import {CheckCircle2, Loader2, Plus, Send, Sparkles, X} from 'lucide-react';
import {AgentActionProposal, StudentProfile} from '../types/career';
import {queryCareerAgent} from '../services/aiClient';

interface CareerAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  profile: StudentProfile;
  initialPrompt?: string;
  onAppendAgentMessages: (
    userMsg: string,
    reply: string,
    proposals?: AgentActionProposal[]
  ) => void;
  onApplyProposal: (messageId: string, proposal: AgentActionProposal) => void;
}

const QUICK_PROMPTS = [
  'I feel overwhelmed. What are my top 3 priorities this week?',
  'Which starter project should I build next for my target career?',
  'Am I ready to participate in a hackathon? What should I prepare?',
];

export const CareerAgentDrawer: React.FC<CareerAgentDrawerProps> = ({
  isOpen,
  onClose,
  profile,
  initialPrompt,
  onAppendAgentMessages,
  onApplyProposal,
}) => {
  const [input, setInput] = useState(initialPrompt || '');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
    }
  }, [initialPrompt]);

  if (!isOpen) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;
    setError(null);
    setIsSending(true);
    setInput('');
    try {
      const res = await queryCareerAgent({
        profile,
        message: trimmed,
        mode: 'chat',
      });
      onAppendAgentMessages(trimmed, res.reply, res.proposedActions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Career Agent.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35">
      <aside className="w-full max-w-lg bg-white h-full border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-600">Personal Career Agent</p>
            <h2 className="text-base font-semibold text-slate-900">
              Northstar Companion for {profile.name.split(' ')[0]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Career Agent"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Context Banner */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
          Connected to: {profile.educationLabel} · Goal: {profile.targetCareer}
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {profile.agentHistory.map((msg) => (
            <div key={msg.id} className="space-y-2.5">
              <div
                className={`p-4 rounded-xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white ml-8'
                    : 'bg-slate-50 border border-slate-200 text-slate-800 mr-4'
                }`}
              >
                <p className="text-xs opacity-70 mb-1">
                  {msg.role === 'user' ? profile.name : 'Northstar Agent'} · {msg.timestamp}
                </p>
                <p className="whitespace-pre-line">{msg.content}</p>
              </div>

              {msg.proposals && msg.proposals.length > 0 && (
                <div className="mr-4 space-y-2">
                  <p className="text-xs font-medium text-slate-500">
                    Suggested OS Actions (you are in control)
                  </p>
                  {msg.proposals.map((prop) => (
                    <div
                      key={prop.id}
                      className="p-3 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">{prop.label}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{prop.detail}</p>
                      </div>
                      <button
                        type="button"
                        disabled={prop.applied}
                        onClick={() => onApplyProposal(msg.id, prop)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
                          prop.applied
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {prop.applied ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Applied
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            Apply
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isSending && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mr-4 flex items-center gap-2 text-xs text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              Reviewing your roadmap, skills, and deadlines...
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {error}
            </div>
          )}
        </div>

        {/* Quick Prompts + Input */}
        <div className="p-4 border-t border-slate-200 space-y-3 bg-white">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={isSending}
                onClick={() => sendMessage(qp)}
                className="text-left px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
              >
                {qp}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Northstar anything about your career path..."
              className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSending ? <Sparkles className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Send
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
};
