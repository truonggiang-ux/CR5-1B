import React, { useState, useRef, useEffect } from 'react';
import {
  QUICK_AI_PROMPTS,
  generateProjectAiResponse,
  type AiChatTurn,
  type AppLanguage,
} from '../utils/projectAiAssistantLogic';
import { type PortalData } from '../utils/cr5PortalData';

interface PortalFloatingAiDrawerProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  data: PortalData;
  lang: AppLanguage;
}

export const PortalFloatingAiDrawer: React.FC<PortalFloatingAiDrawerProps> = ({
  isOpen,
  onOpen,
  onClose,
  data,
  lang,
}) => {
  const [question, setQuestion] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [history, setHistory] = useState<AiChatTurn[]>(() => [
    {
      role: 'assistant',
      topic: 'general',
      timestamp: 'Sẵn sàng',
      content:
        '🎯 **Chào bạn! Tôi là Trợ lý Phân tích Dự án CR5-1B.**\n• Tôi nắm rõ toàn bộ **529 bản ghi hồ sơ CDE**, **Mặt cắt Đứng KT-MC01 (+92,40m / -4,50m)**, **12 Zone 2D**, **Tiến độ WBS 483 ngày (VICONS · FQM · Phú Mỹ Hưng)**.\n• Hãy chọn một câu hỏi nhanh bên dưới hoặc nhập câu hỏi cần tra cứu.',
    },
  ]);

  const renderFormattedContent = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={i} className="font-extrabold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && scrollEndRef.current) {
      scrollEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history, isOpen]);

  const handleSendQuestion = async (rawQ?: string) => {
    const qText = (rawQ !== undefined ? rawQ : question).trim();
    if (!qText || isLoading) return;

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

    const userTurn: AiChatTurn = {
      role: 'user',
      content: qText,
      timestamp: timeStr,
    };

    const nextHistory = [...history, userTurn];
    setHistory(nextHistory);
    setQuestion('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/portal/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: qText,
          history: nextHistory.slice(-8),
          lang,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.answer) {
          setHistory((prev) => [
            ...prev,
            {
              role: 'assistant',
              content: json.answer,
              topic: json.topic || 'general',
              timestamp: timeStr,
            },
          ]);
          setIsLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to local context-aware responder below
    }

    const localResult = generateProjectAiResponse(
      qText,
      data,
      nextHistory.slice(0, -1),
      lang
    );
    setHistory((prev) => [
      ...prev,
      {
        role: 'assistant',
        content: localResult.answer,
        topic: localResult.topic,
        timestamp: timeStr,
      },
    ]);
    setIsLoading(false);
  };

  const handleResetHistory = () => {
    setHistory([
      {
        role: 'assistant',
        topic: 'general',
        timestamp: 'Mới',
        content:
          '🎯 Đã làm mới hội thoại. Bạn cần phân tích hạng mục nào của dự án CR5-1B?',
      },
    ]);
  };

  return (
    <>
      {/* Floating Button ✦ Trợ lý AI at bottom-right */}
      <div className="fixed bottom-5 right-5 z-40 print:hidden">
        <button
          type="button"
          data-testid="floating-ai-button"
          onClick={onOpen}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-linear-to-r from-[#0b1d33] to-[#1d4d83] hover:from-[#10253e] hover:to-[#245ea0] text-[#f1d575] border-2 border-[#e8b900] shadow-xl font-extrabold text-xs sm:text-sm transition-transform hover:scale-[1.03] cursor-pointer"
        >
          <span className="text-base leading-none">✦</span>
          <span>
            {lang === 'en'
              ? 'AI Assistant'
              : lang === 'zh'
              ? 'AI 项目助手'
              : 'Trợ lý AI'}
          </span>
        </button>
      </div>

      {/* Slide-Over Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Trợ lý Phân tích Dự án CR5-1B"
          className="fixed inset-0 z-50 flex justify-end bg-[#081526]/55 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-[500px] bg-white h-full shadow-2xl border-l border-[#cad8e8] flex flex-col justify-between">
            {/* Drawer Header */}
            <div className="bg-linear-to-r from-[#0b1d33] to-[#16365c] text-white p-4 sm:p-5 border-b border-[#254770]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[#f1d575] font-extrabold text-base">
                    ✦
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    {lang === 'en'
                      ? 'CR5-1B Project Analysis AI Assistant'
                      : lang === 'zh'
                      ? 'CR5-1B 项目智能分析助手'
                      : 'Trợ lý Phân tích Dự án CR5-1B'}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetHistory}
                    className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white/90 text-[11px] font-semibold cursor-pointer"
                  >
                    {lang === 'en' ? 'Reset' : 'Xóa lịch sử'}
                  </button>
                  <button
                    type="button"
                    data-testid="close-ai-drawer-btn"
                    onClick={onClose}
                    className="px-2.5 py-1 rounded bg-[#e8b900] text-[#0b1d33] text-xs font-extrabold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* 5 Quick Prompt Buttons */}
              <div className="mt-3 pt-2.5 border-t border-white/15">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_AI_PROMPTS.map((qp) => (
                    <button
                      key={qp.id}
                      type="button"
                      data-testid={`ai-quick-${qp.id}`}
                      onClick={() =>
                        handleSendQuestion(
                          lang === 'en'
                            ? qp.promptEn
                            : lang === 'zh'
                            ? qp.promptZh
                            : qp.promptVi
                        )
                      }
                      className="px-2.5 py-1 rounded-md bg-white/12 hover:bg-[#e8b900] hover:text-[#0b1d33] text-white text-[11px] font-semibold border border-white/20 transition-colors cursor-pointer"
                    >
                      {lang === 'en'
                        ? qp.labelEn
                        : lang === 'zh'
                        ? qp.labelZh
                        : qp.labelVi}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Chat Conversation Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f4f7fb]">
              {history.map((turn, idx) => {
                const isUser = turn.role === 'user';
                return (
                  <div
                    key={idx}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[92%] rounded-xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap shadow-2xs ${
                        isUser
                          ? 'bg-[#10253e] text-white font-medium'
                          : 'bg-white text-[#14263d] border border-[#d6e2f0]'
                      }`}
                    >
                      {renderFormattedContent(turn.content)}
                    </div>
                    <span className="text-[10px] text-[#647890] mt-1 px-1">
                      {isUser ? 'Bạn' : '✦ CR5-1B AI'} ·{' '}
                      {turn.timestamp || 'Vừa xong'}
                    </span>
                  </div>
                );
              })}

              {isLoading && (
                <div className="p-3 rounded-xl bg-white border border-[#d6e2f0] text-xs text-[#1d4d83] font-semibold">
                  ✦ Đang phân tích dữ liệu CR5-1B & ngữ cảnh hội thoại...
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendQuestion();
              }}
              className="p-3.5 bg-white border-t border-[#d8e3f0] flex items-center gap-2"
            >
              <input
                type="text"
                data-testid="ai-drawer-input"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? 'Ask about basements, duration, SLA, WBS, VICONS...'
                    : lang === 'zh'
                    ? '询问地下室层数、工期、高度、SLA逾期或周报草稿...'
                    : 'Hỏi về số tầng hầm, thời gian làm, chiều cao +92,4m, SLA...'
                }
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#bfd2e8] text-xs text-[#10253e] focus:outline-none focus:border-[#1d4d83]"
              />
              <button
                type="submit"
                data-testid="ai-drawer-send-btn"
                disabled={isLoading || !question.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#10253e] hover:bg-[#1d4d83] text-[#f1d575] text-xs font-extrabold disabled:opacity-50 cursor-pointer"
              >
                {lang === 'en' ? 'Send' : lang === 'zh' ? '发送' : 'Gửi'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
