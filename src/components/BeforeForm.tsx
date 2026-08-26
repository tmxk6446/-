import React, { useState, useMemo } from 'react';
import { SunMedium, ArrowLeft, Send, CheckCircle, Sparkles, Heart, Search, MessageSquare, AlertCircle } from 'lucide-react';
import { CategoryId, EmotionCategory, EmotionItem, ResponseRecord, Session } from '../types';

interface BeforeFormProps {
  session: Session;
  studentName: string;
  categories: EmotionCategory[];
  onSubmit: (data: {
    categoryCode: string;
    categoryId: CategoryId;
    emotion: string;
    emotionEmoji?: string;
    comment: string;
  }) => Promise<ResponseRecord>;
  onBack: () => void;
  onGoHome: () => void;
  existingResponse?: ResponseRecord;
}

const EXPECTATION_PROMPTS = [
  '새로운 AI & 에듀테크 실습 팁 배우기',
  '실제 수업에 바로 쓸 수 있는 템플릿 얻기',
  '기초부터 차근차근 따라해보기',
  '선생님들과 함께 아이디어 나누기',
  '가벼운 마음으로 트렌드 익히기',
];

export const BeforeForm: React.FC<BeforeFormProps> = ({
  session,
  studentName,
  categories,
  onSubmit,
  onBack,
  onGoHome,
  existingResponse,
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmotion) {
      setErrorMsg('지금 나의 감정 단어를 하나 선택해주세요!');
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
    } catch (err) {
      setErrorMsg('저장 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success View
  if (submittedRecord) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white rounded-[32px] p-8 border border-[#E8E4D9] shadow-sm text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5A5A40] bg-[#F5F2ED] px-3 py-1 rounded-full border border-[#E8E4D9]">
              수업 시작 전 마음 출석 완료
            </span>
            <h2 className="text-2xl font-bold text-[#4A453E]">
              {studentName} 선생님(참여자)의 기록이 저장되었습니다!
            </h2>
            <p className="text-sm text-[#8E8B82]">
              오늘 선택하신 시작 전 기분: <strong className="text-[#4A453E] font-bold">{submittedRecord.emotion} {submittedRecord.emotionEmoji || ''}</strong>
            </p>
          </div>

          {submittedRecord.comment && (
            <div className="bg-[#FDFCF8] rounded-2xl p-4 text-left border border-[#E8E4D9] text-xs sm:text-sm text-[#4A453E]">
              <span className="text-[11px] font-bold text-[#8E8B82] uppercase block mb-1">오늘의 기대 멘트</span>
              "{submittedRecord.comment}"
            </div>
          )}

          <div className="p-4 bg-[#F5F2ED] rounded-2xl border border-[#E8E4D9] text-xs text-[#8E8B82] leading-relaxed">
            💡 수업이 끝난 후, 메인 화면에서 <strong className="text-[#5A5A40] font-bold">[수업 마치고 소감 남기기]</strong>를 눌러 어떻게 마음이 변했는지 꼭 확인해보세요!
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              id="btn-before-go-home"
              onClick={onGoHome}
              className="flex-1 py-3 px-6 bg-[#5A5A40] hover:bg-[#484833] text-white font-bold rounded-full shadow-sm transition-colors text-sm"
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
      {/* Top Bar with Back Button */}
      <div className="flex items-center justify-between">
        <button
          id="btn-before-back"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#4A453E] hover:text-[#5A5A40] px-3.5 py-2 rounded-xl bg-white border border-[#E8E4D9] hover:bg-[#F5F2ED] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>메인으로</span>
        </button>

        <div className="text-right">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A5A40] bg-[#F5F2ED] px-2.5 py-1 rounded-full border border-[#E8E4D9]">
            STEP 1. PRE-SESSION
          </span>
          <p className="text-xs text-[#8E8B82] font-medium truncate max-w-[200px] sm:max-w-none mt-0.5">{session.title}</p>
        </div>
      </div>

      {/* Main Form Card */}
      <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E8E4D9] shadow-sm space-y-8">
        {/* Header Title */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E0E7FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <SunMedium className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#4A453E]">
              <span className="text-[#5A5A40] underline underline-offset-4 mr-1">{studentName}</span>님의
              수업 시작 전 마음은 어떤가요?
            </h1>
            <p className="text-xs sm:text-sm text-[#8E8B82] mt-1">
              지금 솔직하게 느껴지는 나의 감정 단어를 하나 고르고, 기대하는 점을 남겨주세요.
            </p>
          </div>
        </div>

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
                <span>1. 현재 나의 감정 단어 선택 (1개 필수)</span>
              </label>

              {/* Quick Word Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8E8B82] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="before-word-search"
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
                id="tab-cat-all"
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
                  id={`tab-cat-${cat.id}`}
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
                    id={`btn-emotion-${emotion.name}`}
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

          {/* 2. Expectation Comment (주관식 한 줄) */}
          <div className="space-y-3">
            <label htmlFor="before-comment-input" className="text-sm font-bold text-[#4A453E] flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-[#5A5A40]" />
              <span>2. 오늘 연수(수업)에서 기대하는 점이나 궁금한 점 (주관식 한 줄)</span>
            </label>

            <textarea
              id="before-comment-input"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="예: AI 도구 실습을 직접 따라 해보고 수업에 적용할 팁을 얻어가고 싶습니다."
              className="w-full bg-[#FDFCF8] border border-[#E8E4D9] rounded-2xl p-3.5 text-xs sm:text-sm text-[#4A453E] focus:outline-none focus:ring-2 focus:ring-[#5A5A40] resize-none leading-relaxed"
            />

            {/* Quick Suggestion Chips */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-[#8E8B82]">💡 빠른 입력 추천 문구 클릭:</span>
              <div className="flex flex-wrap gap-1.5">
                {EXPECTATION_PROMPTS.map((prompt, idx) => (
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
              id="btn-submit-before"
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 bg-[#5A5A40] hover:bg-[#484833] text-white font-bold rounded-full shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 text-sm sm:text-base active:scale-[0.99] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? '기록 저장 중...' : '수업 시작 전 마음 출석 제출하기'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
