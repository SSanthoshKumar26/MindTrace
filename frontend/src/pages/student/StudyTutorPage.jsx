import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { studentApi } from '@/services/roleApi';
import { Button, Badge, inputClass } from '@/components/ui/Primitives';
import { StructuredText } from '@/components/common/StructuredText';
import { Bot, Send, Sparkles, Lightbulb, Check, BookOpen, Plus, Mic, MicOff, ChevronDown } from 'lucide-react';

const modes = [
  { id: 'explain', label: 'Teach concept', icon: BookOpen },
  { id: 'hint', label: 'Give me a hint', icon: Lightbulb },
  { id: 'solve', label: 'Solve step by step', icon: Sparkles },
  { id: 'check', label: 'Check my work', icon: Check },
];

export function StudyTutorPage() {
  const queryClient = useQueryClient();
  const mistakes = useAppStore((state) => state.mistakes);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [mode, setMode] = useState('explain');
  const [language, setLanguage] = useState('English');
  const [mistakeId, setMistakeId] = useState('');
  const [conversationId, setConversationId] = useState('');
  const [opening, setOpening] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef(null);
  const conversations = useQuery({ queryKey: ['student-tutor-conversations'], queryFn: studentApi.tutorConversations });
  const tutor = useMutation({
    mutationFn: (body) => studentApi.askTutor(body),
    onSuccess: (result) => {
      setConversationId(result.conversationId);
      setMessages(result.messages || []);
      queryClient.invalidateQueries({ queryKey: ['student-tutor-conversations'] });
    },
    onError: (error, variables) => {
      setMessages((current) => current.at(-1)?.role === 'user' && current.at(-1)?.content === variables.message ? current.slice(0, -1) : current);
      setDraft(variables.message);
    },
  });

  useEffect(() => () => recognitionRef.current?.stop(), []);

  const openConversation = async (id) => {
    recognitionRef.current?.stop();
    setListening(false);
    setVoiceError('');
    if (!id) { setConversationId(''); setMessages([]); setDraft(''); setMistakeId(''); tutor.reset(); return; }
    setOpening(true); tutor.reset();
    try {
      const thread = await studentApi.tutorConversation(id);
      setConversationId(thread._id);
      setMessages(thread.messages || []);
      setMode(thread.mode || 'explain');
      setLanguage(thread.explanationLanguage || 'English');
      setMistakeId(thread.mistakeId || '');
      setDraft('');
    } catch (error) {
      tutor.reset();
      setDraft(`Could not open conversation: ${error.message}`);
    } finally { setOpening(false); }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError('Voice typing is not supported in this browser. You can still type your question.');
      return;
    }
    setVoiceError('');
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = language === 'Hinglish' ? 'hi-IN' : 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    const startingText = draft.trimEnd();
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0].transcript).join(' ').trim();
      setDraft([startingText, transcript].filter(Boolean).join(' '));
    };
    recognition.onerror = (event) => {
      setListening(false);
      setVoiceError(event.error === 'not-allowed' ? 'Microphone access is blocked. Allow microphone access in your browser to use voice typing.' : 'Voice typing stopped. Try again or type your question.');
    };
    recognition.onend = () => setListening(false);
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setVoiceError('Voice typing could not start. Try again or type your question.');
    }
  };

  const submit = (event) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || tutor.isPending) return;
    recognitionRef.current?.stop();
    setListening(false);
    setVoiceError('');
    setMessages((current) => [...current, { role: 'user', content: message }]);
    setDraft('');
    tutor.mutate({ message, mode, explanationLanguage: language, ...(conversationId ? { conversationId } : {}), ...(mistakeId ? { mistakeId } : {}) });
  };

  return <div className="study-coach-page mx-auto">
    <header className="study-coach-heading">
      <div className="study-coach-heading-content">
        <h1 className="sr-only">Ask your Study Coach</h1>
        <div className="study-coach-live"><span />Available to help</div>
      </div>
    </header>

    <div className="study-coach-session-bar">
      <label><span className="study-coach-kicker">CONVERSATION</span><select className="study-coach-session-select" value={conversationId} onChange={(event) => openConversation(event.target.value)} disabled={opening}><option value="">New conversation</option>{conversations.data?.map((thread) => <option key={thread._id} value={thread._id}>{thread.title} · {thread.messageCount} messages</option>)}</select></label>
      <Button size="sm" onClick={() => openConversation('')}><Plus size={15} />New doubt</Button>
    </div>

    <div className="study-coach-layout">
      <section className="study-coach-chat" aria-label="Study Coach conversation">
        <div className="study-coach-chat-head"><div className="study-coach-avatar"><Bot size={19} /></div><div className="min-w-0"><span className="study-coach-kicker">YOUR STUDY PARTNER</span><h2>{conversationId ? 'Saved conversation' : 'New conversation'}</h2></div><span className="study-coach-secure">Private study space</span></div>
        <div className="study-coach-modes" role="group" aria-label="Choose coaching style">{modes.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)} className={mode === id ? 'active' : ''}><Icon size={15} /><span>{label}</span></button>)}</div>
        <details className="study-coach-options"><summary><span>Language & question context</span><ChevronDown size={15} /></summary><div className="study-coach-option-fields"><label>Explanation language<select className={inputClass} value={language} onChange={(event) => setLanguage(event.target.value)}><option>English</option><option>Hinglish</option></select></label><label>Use a saved mistake as context<select className={inputClass} value={mistakeId} onChange={(event) => setMistakeId(event.target.value)}><option value="">No saved question</option>{mistakes.map((mistake) => <option key={mistake.id} value={mistake.id}>{mistake.subject} · {mistake.topic}</option>)}</select></label></div></details>

        <div className="study-coach-messages" aria-live="polite">
          {opening && <p role="status" className="text-sm text-ink-muted">Opening saved conversation…</p>}
          {!messages.length && !opening && <div className="study-coach-empty"><div className="study-coach-orbit" aria-hidden="true"><motion.span animate={{ rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}><i /></motion.span><div><Bot size={27} /></div></div><h3>What are you working through?</h3><p>Ask a question, share your working, or start with a hint.</p><div className="study-coach-suggestions"><button type="button" onClick={() => setDraft('Can you explain this concept in a simple way?')}>Explain a concept</button><button type="button" onClick={() => { setMode('hint'); setDraft('Give me one hint to get started.'); }}>Give me a hint</button><button type="button" onClick={() => { setMode('check'); setDraft('Can you check my working? '); }}>Check my work</button></div></div>}
          {messages.map((message, index) => <div key={message._id || `${message.role}-${index}`} className={`study-coach-message ${message.role === 'user' ? 'from-user' : 'from-coach'}`}><div className="study-coach-message-label">{message.role === 'user' ? 'You' : <><Bot size={13} /> Study Coach</>}</div>{message.role === 'user' ? <div className="whitespace-pre-wrap">{message.content}</div> : <StructuredText className="study-coach-structured">{message.content}</StructuredText>}</div>)}
          {tutor.isPending && <div className="study-coach-thinking" role="status"><span><i /><i /><i /></span>Working through the steps</div>}
          {tutor.isError && <p role="alert" className="text-sm text-status-error">{tutor.error.message} Your question is back in the composer so you can retry.</p>}
        </div>

        <form onSubmit={submit} className="study-coach-composer">
          {voiceError && <p role="status" className="study-coach-voice-note">{voiceError}</p>}
          <div className="study-coach-compose-row"><textarea className={`${inputClass} min-h-[52px] min-w-0 flex-1 resize-y`} rows={2} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} maxLength={6000} placeholder={mode === 'check' ? 'Paste your working or answer to check…' : 'Ask your doubt or follow-up…'} aria-label="Your message to the Study Coach" /><Button type="button" variant={listening ? 'danger' : 'outline'} size="md" className={listening ? 'study-coach-mic listening' : 'study-coach-mic'} onClick={toggleVoiceInput} aria-label={listening ? 'Stop voice typing' : 'Start voice typing'} aria-pressed={listening} title={listening ? 'Stop voice typing' : 'Voice type'}>{listening ? <MicOff size={17} /> : <Mic size={17} />}</Button><Button type="submit" disabled={!draft.trim() || tutor.isPending || opening}><Send size={16} />Ask</Button></div>
          <div className="study-coach-compose-foot"><span>{listening ? 'Listening… speak your question' : 'Enter to send · voice typing uses your browser microphone'}</span><span>{draft.length}/6000</span></div>
        </form>
      </section>
    </div>
  </div>;
}
