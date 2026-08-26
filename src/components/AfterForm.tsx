import React, { useState, useMemo } from 'react';
import { MoonStar, ArrowLeft, Send, Sparkles, Heart, Search, MessageSquare, AlertCircle, ArrowRight, Award } from 'lucide-react';
import confetti from 'canvas-confetti';
import { CategoryId, EmotionCategory, EmotionItem, ResponseRecord, Session } from '../types';

interface AfterFormProps {
  session: Session;
  studentName: string;
  categories: EmotionCategory[];
  beforeResponse?: ResponseRecord;
  existingResponse?: ResponseRecord;
  onSubmit: (data: {
    categoryCode: string;
    categoryId: CategoryId;
    emotion: string;
    emotionEmoji?: string;
    comment: string;
  }) => Promise<ResponseRecord>;
  onBack: () => void;
  onGoHome: () => void;
}

const REFLECTION_PROMPTS = [
  '실습해보니 생각보다 쉽고 재미있었습니다.',
  '내일 당장 수업 현장에 적용해보고 싶어요.',
  '선생님들과 함께 나눠서 더 유익했습니다.',
  '막막했던 부분이 시원하게 해결되었습니다.',
  '알찬 팁과 템플릿을 많이 얻어가서 든든합니다.',
];

export const AfterForm: React.FC<AfterFormProps> = ({
  session,
  studentName,
  categories,
  beforeResponse,
  existingResponse,
  onSubmit,
  onBack,
  onGoHome,
}) => {
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<CategoryId | 'all'>('all');
  const [selectedEmotion, setSelectedEmotion] = useState<EmotionItem | null>(() => {
    if (existingResponse) {
      for (const cat of categories) {
        const found = cat.defaultEmotions.find((e) => e.name === existingResponse.emotion);
        if (found) return found;
      }
      return {
        id: 'custom_prev',
        name: existingResponse.emotion,
        emoji: existingResponse.emotionEmoji || '✨',
        category: existingResponse.categoryId,
      };
    }
    return null;
  });

  const [comment, setComment] = useState(existingResponse?.comment || '');
  const [searchWord, setSearchWord] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<ResponseRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filtered emotions
  const displayedEmotions = useMemo(() => {
    let list: EmotionItem[] = [];
    if (selectedCategoryTab === 'all') {
      categories.forEach((cat) => {
        list.push(...cat.defaultEmotions);
      });
    } else {
      const cat = categories.find((c) => c.id === selectedCategoryTab);
      if (cat) list = [...cat.defaultEmotions];
    }

    if (searchWord.trim()) {
      return list.filter((e) => e.name.toLowerCase().includes(searchWord.toLowerCase().trim()));
    }
    return list;
  }, [categories, selectedCategoryTab, searchWord]);

  const triggerCelebration = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#5A5A40', '#10B981', '#0EA5E9', '#D97706'],
      });
    } catch (e) {
      // Non-fatal
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmotion) {
      setErrorMsg('수업을 마친 지금의 감정 단어를 하나 선택해주세요!');
      return;
    }

    const categoryObj = categories.find((c) => c.id === selectedEmotion.category) || categories[0];
    const categoryCode = `${categoryObj.code}. ${categoryObj.title}`;

    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      const record = await onSubmit({
        categoryCode,
        categoryId: selectedEmotion.category,
        emotion: selectedEmotion.name,
        emotionEmoji: selectedEmotion.emoji,
        comment: comment.trim(),
      });
      setSubmittedRecord(record);
      triggerCelebration();
    } catch (err) {
      setErrorMsg('저장 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success & Transformation View
  if (submittedRecord) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white rounded-[32px] p-8 border border-[#E8E4D9] shadow-sm text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-[#5A5A40] text-white flex items-center justify-center mx-auto shadow-sm">
            <Award className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5A5A40] bg-[#F5F2ED] px-3 py-1 rounded-full border border-[#E8E4D9]">
              수업 종료 마음 변화 기록 완료!
            </span>
            <h2 className="text-2xl font-bold text-[#4A453E]">
              오늘 수업에 성실히 참여해주셔서 감사합니다!
            </h2>
            <p className="text-xs sm:text-sm text-[#8E8B82]">
              {studentName}님의 수업 전후 마음 변화 여정이 기록되었습니다.
            </p>
          </div>

          {/* Transformation Journey Box */}
          <div className="bg-[#F5F2ED] rounded-2xl p-5 border border-[#E8E4D9]">
            <div className="text-xs font-bold text-[#8E8B82] uppercase tracking-wider mb-3">나의 마음 변화 여정</div>
            <div className="flex items-center justify-center gap-3 sm:gap-6">
              {/* Before state */}
              <div className="p-3 bg-white rounded-2xl border border-[#E8E4D9] shadow-sm text-center flex-1">
                <span className="text-[10px] font-bold text-[#8E8B82] block mb-1">수업 시작 전</span>
                <div className="text-2xl">{beforeResponse?.emotionEmoji || '🌱'}</div>
                <div className="text-xs font-bold text-[#4A453E] mt-1">{beforeResponse?.emotion || '기록 없음'}</div>
              </div>

              <div className="flex flex-col items-center justify-center shrink-0 text-[#5A5A40]">
                <ArrowRight className="w-6 h-6 animate-pulse" />
              </div>

              {/* After state */}
              <div className="p-3 bg-white rounded-2xl border border-[#5A5A40] shadow-sm text-center flex-1">
                <span className="text-[10px] font-bold text-[#5A5A40] block mb-1">수업 마친 후</span>
                <div className="text-2xl">{submittedRecord.emotionEmoji || '✨'}</div>
                <div className="text-xs font-bold text-[#4A453E] mt-1">{submittedRecord.emotion}</div>
              </div>
            </div>
          </div>

          {submittedRecord.comment && (
            <div className="bg-[#FDFCF8] rounded-2xl p-4 text-left border border-[#E8E4D9] text-xs sm:text-sm text-[#4A453E]">
              <span className="text-[11px] font-bold text-[#8E8B82] uppercase block mb-1">오늘 나의 소감 한 마디</span>
              "{submittedRecord.comment}"
            </div>
          )}

          <div className="pt-2">
            <button
              id="btn-after-go-home"
              onClick={onGoHome}
              className="w-full py-3.5 px-6 bg-[#5A5A40] hover:bg-[#484833] text-white font-bold rounded-full shadow-sm transition-colors text-sm"
            >
              메인 화면으로 돌아가기
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          id="btn-after-back"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#4A453E] hover:text-[#5A5A40] px-3.5 py-2 rounded-xl bg-white border border-[#E8E4D9] hover:bg-[#F5F2ED] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>메인으로</span>
        </button>

        <div className="text-right">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A5A40] bg-[#F5F2ED] px-2.5 py-1 rounded-full border border-[#E8E4D9]">
            STEP 2. POST-SESSION
          </span>
          <p className="text-xs text-[#8E8B82] font-medium truncate max-w-[200px] sm:max-w-none mt-0.5">{session.title}</p>
        </div>
      </div>

      {/* Main Form Card */}
      <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-8">
        {/* Header Title */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
            <MoonStar className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#4A453E]">
              <span className="text-[#5A5A40] underline underline-offset-4 mr-1">{studentName}</span>님의
              수업을 마친 지금 기분은 어떤가요?
            </h1>
            <p className="text-xs sm:text-sm text-[#8E8B82] mt-1">
              수업 후 변화된 나의 감정을 고르고, 가장 기억에 남는 소감을 한 줄 남겨주세요.
            </p>
          </div>
        </div>

        {/* Previous Before State Banner (if available) */}
        {beforeResponse && (
          <div className="p-4 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl shrink-0">{beforeResponse.emotionEmoji || '🌱'}</span>
              <div>
                <span className="text-[11px] font-bold text-[#8E8B82] uppercase block">수업 시작 전 나의 기록</span>
                <span className="text-[#4A453E] font-medium">
                  <strong>"{beforeResponse.emotion}"</strong> 상태였어요
                  {beforeResponse.comment ? ` (기대: ${beforeResponse.comment})` : ''}
                </span>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-[#5A5A40] bg-white px-2.5 py-1 rounded-full border border-[#E8E4D9] shrink-0">
              기록 매칭됨
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs sm:text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* 1. Emotion Category & Words Selection */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-sm font-bold text-[#4A453E] flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-[#5A5A40]" />
                <span>1. 변화된 나의 감정 단어 선택 (1개 필수)</span>
              </label>

              {/* Quick Word Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8E8B82] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="after-word-search"
                  type="text"
                  placeholder="감정 단어 검색..."
                  value={searchWord}
                  onChange={(e) => setSearchWord(e.target.value)}
                  className="bg-[#FDFCF8] border border-[#E8E4D9] text-xs rounded-xl pl-8 pr-3 py-1.5 w-full sm:w-44 focus:outline-none focus:ring-2 focus:ring-[#5A5A40] text-[#4A453E]"
                />
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9]">
              <button
                type="button"
                id="after-tab-cat-all"
                onClick={() => setSelectedCategoryTab('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedCategoryTab === 'all'
                    ? 'bg-white text-[#4A453E] shadow-sm border border-[#E8E4D9]'
                    : 'text-[#8E8B82] hover:text-[#4A453E]'
                }`}
              >
                전체 보기 ({categories.reduce((acc, c) => acc + c.defaultEmotions.length, 0)})
              </button>

              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  id={`after-tab-cat-${cat.id}`}
                  onClick={() => setSelectedCategoryTab(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    selectedCategoryTab === cat.id
                      ? 'bg-[#5A5A40] text-white shadow-sm'
                      : 'text-[#8E8B82] hover:text-[#4A453E]'
                  }`}
                >
                  <span>{cat.code}. {cat.title}</span>
                  <span className="text-[10px] opacity-80 font-normal">({cat.defaultEmotions.length})</span>
                </button>
              ))}
            </div>

            {/* Emotion Word Badges Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-80 overflow-y-auto p-1 custom-scrollbar">
              {displayedEmotions.map((emotion) => {
                const isSelected = selectedEmotion?.name === emotion.name;

                return (
                  <button
                    key={emotion.id || emotion.name}
                    type="button"
                    id={`btn-after-emotion-${emotion.name}`}
                    onClick={() => {
                      setSelectedEmotion(emotion);
                      setErrorMsg(null);
                    }}
                    className={`flex items-center gap-2 p-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all border text-left cursor-pointer ${
                      isSelected
                        ? 'bg-[#5A5A40] text-white border-[#5A5A40] shadow-md shadow-[#5A5A4022] ring-4 ring-[#5A5A4011] scale-[1.02]'
                        : 'bg-[#FDFCF8] hover:bg-[#F5F2ED] border-[#E8E4D9] text-[#4A453E]'
                    }`}
                  >
                    <span className="text-base shrink-0">{emotion.emoji}</span>
                    <span className="truncate">{emotion.name}</span>
                  </button>
                );
              })}
            </div>

            {selectedEmotion && (
              <div className="p-3 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] flex items-center justify-between text-xs sm:text-sm text-[#4A453E]">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#5A5A40] shrink-0" />
                  <span>
                    선택한 감정: <strong>{selectedEmotion.emoji} {selectedEmotion.name}</strong>
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#8E8B82]">
                  {categories.find((c) => c.id === selectedEmotion.category)?.title}
                </span>
              </div>
            )}
          </div>

          {/* 2. Reflection Comment (수업 소감 주관식 한 줄) */}
          <div className="space-y-3">
            <label htmlFor="after-comment-input" className="text-sm font-bold text-[#4A453E] flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-[#5A5A40]" />
              <span>2. 오늘 수업을 통해 느낀 점이나 나에게 가장 남는 한 마디 (주관식 한 줄)</span>
            </label>

            <textarea
              id="after-comment-input"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="예: 막막했던 AI 실습이 쉽게 이해되었고 실제 수업에 바로 쓸 수 있는 아이디어를 얻어 뿌듯합니다."
              className="w-full bg-[#FDFCF8] border border-[#E8E4D9] rounded-2xl p-3.5 text-xs sm:text-sm text-[#4A453E] focus:outline-none focus:ring-2 focus:ring-[#5A5A40] resize-none leading-relaxed"
            />

            {/* Quick Suggestion Chips */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-[#8E8B82]">💡 빠른 입력 추천 문구 클릭:</span>
              <div className="flex flex-wrap gap-1.5">
                {REFLECTION_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setComment(prompt)}
                    className="text-[11px] font-medium bg-[#F5F2ED] hover:bg-[#E8E4D9] text-[#4A453E] px-3 py-1 rounded-xl transition-colors border border-[#E8E4D9]"
                  >
                    + {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-[#E8E4D9]">
            <button
              id="btn-submit-after"
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 bg-[#5A5A40] hover:bg-[#484833] text-white font-bold rounded-full shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 text-sm sm:text-base active:scale-[0.99] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? '소감 저장 중...' : '수업 후 소감 및 변화 기록 제출하기'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
