import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  HeartHandshake,
  Loader2,
  Mic,
  Plus,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { isSafeHttpUrl, supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import type { AssistantMessage, AssistantSource } from '../types';
import { AppShell } from '../components/AppShell';
import { ImageWithFallback } from '../components/ImageWithFallback';

const QUICK_CHIPS = [
  'Quais são os benefícios dos produtos?',
  'Como melhorar meu sono?',
  'Receitas saudáveis',
];

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler áudio'));
    reader.readAsDataURL(blob);
  });
}

function normalizeSources(raw: unknown): AssistantSource[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      title: typeof item.title === 'string' ? item.title : undefined,
      label: typeof item.label === 'string' ? item.label : undefined,
      category: typeof item.category === 'string' ? item.category : undefined,
      url: typeof item.url === 'string' ? item.url : undefined,
      snippet: typeof item.snippet === 'string' ? item.snippet : undefined,
    }));
}

export const AssistantPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);

  // Audio recording state
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // SpeechSynthesis state
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = useCallback(() => {
    window.setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, []);

  const loadLatestConversation = useCallback(async () => {
    if (!supabase || !user) {
      setLoadingHistory(false);
      return;
    }

    setLoadingHistory(true);
    try {
      const { data: convRows } = await supabase
        .from('conversations')
        .select('id, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (convRows && convRows.length > 0) {
        const activeConvId = convRows[0].id as string;
        setConversationId(activeConvId);

        const { data: msgRows } = await supabase
          .from('messages')
          .select('id, conversation_id, role, content, sources, created_at')
          .eq('conversation_id', activeConvId)
          .order('created_at', { ascending: true });

        if (Array.isArray(msgRows)) {
          setMessages(msgRows as AssistantMessage[]);
        }
      } else {
        setConversationId(null);
        setMessages([]);
      }
    } finally {
      setLoadingHistory(false);
    }
  }, [user]);

  useEffect(() => {
    loadLatestConversation();
  }, [loadLatestConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, sending, scrollToBottom]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const ensureConversation = async (firstPrompt: string): Promise<string | null> => {
    if (conversationId) return conversationId;
    if (!supabase || !user) return null;

    const { data, error } = await supabase
      .from('conversations')
      .insert({
        user_id: user.id,
        title: firstPrompt.slice(0, 80),
      })
      .select('id')
      .single();

    if (!error && data?.id) {
      setConversationId(data.id as string);
      return data.id as string;
    }
    return null;
  };

  const persistMessage = async (
    convId: string | null,
    role: 'user' | 'assistant',
    content: string,
    sources: AssistantSource[] = []
  ): Promise<AssistantMessage> => {
    const localMsg: AssistantMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      conversation_id: convId || 'local',
      role,
      content,
      sources,
      created_at: new Date().toISOString(),
    };

    if (!supabase || !convId) {
      return localMsg;
    }

    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: convId,
        role,
        content,
        sources: sources.length > 0 ? sources : [],
      })
      .select('id, conversation_id, role, content, sources, created_at')
      .single();

    if (!error && data) {
      return data as AssistantMessage;
    }
    return localMsg;
  };

  const handleStartNewConversation = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
    }
    setConversationId(null);
    setMessages([]);
    showToast('Nova conversa iniciada.', 'info');
  };

  const callAssistantBackend = async (
    convId: string | null,
    userText: string,
    historySnapshot: AssistantMessage[]
  ): Promise<{ reply: string; sources: AssistantSource[] }> => {
    // 1. Tenta primeiro a Edge Function 'assistant-chat'
    if (supabase && convId) {
      try {
        const fnRes = await supabase.functions.invoke('assistant-chat', {
          body: { conversation_id: convId, message: userText },
        });
        const fnData = fnRes.data as
          | {
              reply?: string;
              message?: string;
              answer?: string;
              content?: string;
              sources?: unknown;
            }
          | null
          | undefined;
        const edgeReply =
          fnData?.reply || fnData?.message || fnData?.answer || fnData?.content;
        if (!fnRes.error && typeof edgeReply === 'string' && edgeReply.trim()) {
          return {
            reply: edgeReply.trim(),
            sources: normalizeSources(fnData?.sources),
          };
        }
      } catch {
        // Fallback para rota de protótipo no servidor
      }
    }

    // 2. Fallback de protótipo: servidor Express + @google/genai (gemini-2.5-flash)
    const resp = await fetch('/api/assistant-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userText,
        history: historySnapshot.slice(-8).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      }),
    });

    const payload = (await resp.json().catch(() => ({}))) as {
      reply?: string;
      sources?: unknown;
      error?: string;
    };

    if (!resp.ok || !payload.reply) {
      throw new Error(payload.error || 'Não foi possível obter resposta agora.');
    }

    return {
      reply: payload.reply,
      sources: normalizeSources(payload.sources),
    };
  };

  const sendMessageText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setInputText('');

    const historySnapshot = [...messages];
    const optimisticUser: AssistantMessage = {
      id: `temp-u-${Date.now()}`,
      conversation_id: conversationId || 'pending',
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const activeConvId = await ensureConversation(trimmed);
      const savedUser = await persistMessage(activeConvId, 'user', trimmed);
      setMessages((prev) =>
        prev.map((m) => (m.id === optimisticUser.id ? savedUser : m))
      );

      const { reply, sources } = await callAssistantBackend(
        activeConvId,
        trimmed,
        historySnapshot
      );

      const savedAssistant = await persistMessage(
        activeConvId,
        'assistant',
        reply,
        sources
      );
      setMessages((prev) => [...prev, savedAssistant]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível falar com a assistente agora.';
      showToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleAudioBlob = async (blob: Blob, mimeType: string) => {
    if (sending) return;
    setSending(true);
    const historySnapshot = [...messages];

    try {
      const audioBase64 = await blobToBase64(blob);
      const resp = await fetch('/api/assistant-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          audioMimeType: mimeType || 'audio/webm',
          history: historySnapshot.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const payload = (await resp.json().catch(() => ({}))) as {
        transcript?: string;
        reply?: string;
        sources?: unknown;
        error?: string;
      };

      if (!resp.ok || !payload.reply) {
        throw new Error(payload.error || 'Não foi possível processar o áudio.');
      }

      const userTranscript = payload.transcript?.trim() || 'Mensagem de voz';
      const activeConvId = await ensureConversation(userTranscript);
      const savedUser = await persistMessage(activeConvId, 'user', userTranscript);

      // Se a Edge Function existir, podemos consultá-la com o texto transcrito; senão usamos a resposta gerada
      let finalReply = payload.reply;
      let finalSources = normalizeSources(payload.sources);

      if (supabase && activeConvId) {
        try {
          const fnRes = await supabase.functions.invoke('assistant-chat', {
            body: { conversation_id: activeConvId, message: userTranscript },
          });
          const fnData = fnRes.data as
            | { reply?: string; message?: string; content?: string; sources?: unknown }
            | null
            | undefined;
          const edgeReply = fnData?.reply || fnData?.message || fnData?.content;
          if (!fnRes.error && typeof edgeReply === 'string' && edgeReply.trim()) {
            finalReply = edgeReply.trim();
            finalSources = normalizeSources(fnData?.sources);
          }
        } catch {
          // Mantém resposta do protótipo
        }
      }

      const savedAssistant = await persistMessage(
        activeConvId,
        'assistant',
        finalReply,
        finalSources
      );

      setMessages((prev) => [...prev, savedUser, savedAssistant]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Falha ao enviar mensagem de áudio.';
      showToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleToggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      showToast('Gravação de áudio não é suportada neste navegador.', 'info');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        if (blob.size > 0) {
          void handleAudioBlob(blob, mimeType);
        }
      };

      recorder.start();
      setRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      showToast('Permita o acesso ao microfone para gravar áudio.', 'error');
    }
  };

  const handleSpeakMessage = (msg: AssistantMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Leitura em voz não suportada neste aparelho.', 'info');
      return;
    }

    if (speakingMsgId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(msg.content);
    utterance.lang = 'pt-BR';

    const voices = window.speechSynthesis.getVoices();
    const ptVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('pt-br')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (ptVoice) {
      utterance.voice = ptVoice;
    }

    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);

    setSpeakingMsgId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <AppShell title="Assistente HAYYE" showBack hideBottomNav>
      <div className="flex flex-col h-[calc(100dvh-3.5rem)]">
        {/* Cabeçalho fixo com foto da Dra. Maryanne e rótulo obrigatório */}
        <div className="px-4 py-3 bg-[#163A2B] text-[#FBF8F2] border-b border-[#C9A35A]/25 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#C9A35A] shrink-0 bg-[#24533F]">
                <ImageWithFallback
                  src="/src/assets/images/dra_maryanne_portrait_1796417871243.jpg"
                  alt="Dra. Maryanne"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold leading-tight text-[#FBF8F2]">
                  Assistente HAYYE
                </p>
                <p className="text-[11px] text-[#C9A35A] font-medium leading-snug">
                  Assistente virtual (IA) — não é a Dra. Maryanne ao vivo
                </p>
              </div>
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleStartNewConversation}
                title="Nova conversa"
                className="w-8 h-8 rounded-full bg-[#24533F] text-[#FBF8F2] flex items-center justify-center hover:bg-[#24533F]/80 shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-[#F6EFE3]/75">
              Baseada nos materiais autorizados
            </span>
            <Link
              to="/hayye-care"
              className="inline-flex items-center gap-1.5 px-3 h-7 rounded-[10px] gold-cta-gradient text-[#163A2B] text-[11px] font-semibold shrink-0"
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              Falar com a equipe
            </Link>
          </div>
        </div>

        {/* Área de mensagens */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
          {loadingHistory ? (
            <div className="flex items-center justify-center py-12 text-xs text-[#163A2B]/60 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Carregando conversa...
            </div>
          ) : messages.length === 0 ? (
            <div className="space-y-4 pt-2">
              <div className="rounded-[20px] bg-[#F6EFE3] p-4 space-y-2 shadow-[0_4px_16px_rgba(22,58,43,0.05)]">
                <p className="text-sm font-medium text-[#163A2B] leading-relaxed">
                  Olá! Sou a assistente virtual da HAYYE. Posso ajudar com informações baseadas nos materiais educativos da Dra. Maryanne.
                </p>
                <p className="text-xs text-[#163A2B]/70 leading-relaxed">
                  Para avaliação clínica individual, nossa equipe atende no HAYYE Care. Em caso de urgência, procure o pronto-socorro ou ligue 192.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wider font-semibold text-[#24533F]">
                  Perguntas rápidas
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={sending}
                      onClick={() => void sendMessageText(chip)}
                      className="text-left px-3.5 py-2 rounded-[14px] bg-[#F6EFE3] border border-[#C9A35A]/35 text-xs font-medium text-[#163A2B] hover:bg-[#EFE4D1] transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const sources = Array.isArray(msg.sources) ? msg.sources : [];
                const isSpeaking = speakingMsgId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-[20px] px-4 py-3 space-y-2 ${
                        isUser
                          ? 'bg-[#163A2B] text-[#FBF8F2] rounded-br-md'
                          : 'bg-[#F6EFE3] text-[#163A2B] rounded-bl-md shadow-[0_4px_14px_rgba(22,58,43,0.05)]'
                      }`}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-line">
                        {msg.content}
                      </p>

                      {!isUser && sources.length > 0 && (
                        <div className="pt-2 border-t border-[#163A2B]/10 space-y-1.5">
                          <p className="text-[10px] uppercase tracking-wider font-semibold text-[#24533F] flex items-center gap-1">
                            <BookOpen className="w-3 h-3" />
                            Fontes consultadas
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {sources.map((src, idx) => {
                              const label = src.title || src.label || `Fonte ${idx + 1}`;
                              return src.url && isSafeHttpUrl(src.url) ? (
                                <a
                                  key={idx}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 rounded-[8px] bg-[#FBF8F2] text-[11px] font-medium text-[#24533F] underline"
                                >
                                  {label}
                                </a>
                              ) : (
                                <span
                                  key={idx}
                                  className="px-2.5 py-1 rounded-[8px] bg-[#FBF8F2] text-[11px] font-medium text-[#163A2B]/80"
                                >
                                  {label}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {!isUser && (
                        <div className="flex items-center justify-end pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleSpeakMessage(msg)}
                            className="inline-flex items-center gap-1 px-2.5 h-7 rounded-[10px] bg-[#FBF8F2] border border-[#163A2B]/10 text-[11px] font-medium text-[#163A2B] hover:bg-[#EFE4D1]"
                          >
                            {isSpeaking ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5 text-rose-700" />
                                Parar
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 text-[#24533F]" />
                                Ouvir
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-[20px] rounded-bl-md bg-[#F6EFE3] px-4 py-3 flex items-center gap-2 text-xs text-[#163A2B]/70">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#24533F]" />
                    Consultando materiais...
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chips rápidos compactos quando já existe conversa */}
        {messages.length > 0 && (
          <div className="px-4 pb-2 flex gap-2 overflow-x-auto no-scrollbar shrink-0">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={sending}
                onClick={() => void sendMessageText(chip)}
                className="px-3 py-1.5 rounded-[12px] bg-[#F6EFE3] border border-[#163A2B]/10 text-[11px] font-medium text-[#163A2B] shrink-0 hover:bg-[#EFE4D1]"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* Barra de entrada por texto e áudio */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessageText(inputText);
          }}
          className="px-4 py-3 bg-[#FBF8F2] border-t border-[#163A2B]/10 pb-safe flex items-center gap-2 shrink-0"
        >
          <button
            type="button"
            disabled={sending}
            onClick={handleToggleRecording}
            aria-label={recording ? 'Parar gravação' : 'Gravar áudio'}
            className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 transition-colors ${
              recording
                ? 'bg-rose-700 text-white animate-pulse'
                : 'bg-[#F6EFE3] text-[#163A2B] hover:bg-[#EFE4D1]'
            }`}
          >
            {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {recording ? (
            <div className="flex-1 h-11 px-4 rounded-[14px] bg-rose-50 border border-rose-200 flex items-center justify-between text-xs font-medium text-rose-800">
              <span>Gravando áudio...</span>
              <span className="tabular-nums font-semibold">{recordingSeconds}s</span>
            </div>
          ) : (
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Escreva sua dúvida..."
              disabled={sending}
              className="flex-1 h-11 px-4 rounded-[14px] bg-[#F6EFE3] border border-[#163A2B]/12 text-sm text-[#163A2B] placeholder:text-[#163A2B]/45 focus:outline-none focus:border-[#24533F]"
            />
          )}

          <button
            type="submit"
            disabled={sending || recording || !inputText.trim()}
            aria-label="Enviar mensagem"
            className="w-11 h-11 rounded-[14px] gold-cta-gradient text-[#163A2B] flex items-center justify-center shrink-0 disabled:opacity-45 transition-opacity"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </form>
      </div>
    </AppShell>
  );
};
