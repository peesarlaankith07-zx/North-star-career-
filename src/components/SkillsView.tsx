import React, {useState} from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Plus,
  X,
} from 'lucide-react';
import {QuizQuestion, SkillItem, StudentProfile} from '../types/career';
import {generateSkillQuiz} from '../services/aiClient';

interface SkillsViewProps {
  profile: StudentProfile;
  onLogPractice: (skillId: string, minutes: number) => void;
  onMarkQuizPassed: (skillId: string) => void;
  onAddSkill: (name: string, category: string) => void;
}

export const SkillsView: React.FC<SkillsViewProps> = ({
  profile,
  onLogPractice,
  onMarkQuizPassed,
  onAddSkill,
}) => {
  const [filterStatus, setFilterStatus] = useState<'all' | 'gap' | 'verified'>('all');
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Core Skill');

  // Quiz State
  const [activeQuizSkill, setActiveQuizSkill] = useState<SkillItem | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  const filteredSkills = profile.skills.filter((s) => {
    if (filterStatus === 'gap') {
      return s.currentLevel === 'Not Started' || s.currentLevel === 'Learning';
    }
    if (filterStatus === 'verified') {
      return s.currentLevel === 'Practiced' || s.currentLevel === 'Verified';
    }
    return true;
  });

  const totalHours = profile.skills.reduce((acc, s) => acc + s.hoursLogged, 0);
  const verifiedCount = profile.skills.filter((s) => s.quizPassed).length;

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    onAddSkill(newSkillName.trim(), newSkillCategory.trim() || 'Core Skill');
    setNewSkillName('');
  };

  const handleStartQuiz = async (skill: SkillItem) => {
    setActiveQuizSkill(skill);
    setQuizQuestions([]);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setQuizError(null);
    setIsLoadingQuiz(true);
    try {
      const res = await generateSkillQuiz({
        skillName: skill.name,
        educationStage: profile.educationStage,
        targetCareer: profile.targetCareer,
      });
      setQuizQuestions(res.questions || []);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Unable to generate assessment.');
    } finally {
      setIsLoadingQuiz(false);
    }
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    const correctCount = quizQuestions.filter(
      (q, idx) => selectedAnswers[idx] === q.correctIndex
    ).length;
    if (activeQuizSkill && quizQuestions.length > 0 && correctCount >= 2) {
      onMarkQuizPassed(activeQuizSkill.id);
    }
  };

  const correctScore = quizQuestions.filter(
    (q, idx) => selectedAnswers[idx] === q.correctIndex
  ).length;

  return (
    <div className="space-y-8">
      {/* Header & Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-600">03. Learn & Upskill</p>
            <h1 className="text-2xl font-semibold text-slate-900 mt-1">
              Skill-Gap Matrix & Practice Hub
            </h1>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              {verifiedCount} of {profile.skills.length} skills verified via quiz · {totalHours.toFixed(1)} hours logged
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterStatus === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({profile.skills.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('gap')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterStatus === 'gap'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active Gaps
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('verified')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterStatus === 'verified'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Practiced & Verified
            </button>
          </div>
        </div>

        {/* Add Custom Skill */}
        <form
          onSubmit={handleAddSkill}
          className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={newSkillName}
            onChange={(e) => setNewSkillName(e.target.value)}
            placeholder="Add a skill to track (e.g., Tailwind CSS, Public Speaking, NumPy)"
            className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
          <input
            type="text"
            value={newSkillCategory}
            onChange={(e) => setNewSkillCategory(e.target.value)}
            placeholder="Category"
            className="sm:w-44 px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Track Skill
          </button>
        </form>
      </section>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredSkills.map((skill) => {
          const isGap = skill.currentLevel === 'Not Started' || skill.currentLevel === 'Learning';
          return (
            <section
              key={skill.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      {skill.category} · Target: {skill.targetLevel}
                    </p>
                    <h2 className="text-lg font-semibold text-slate-900 mt-0.5">{skill.name}</h2>
                  </div>
                  <span
                    className={`text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                      skill.quizPassed
                        ? 'text-emerald-700'
                        : isGap
                        ? 'text-amber-700'
                        : 'text-blue-700'
                    }`}
                  >
                    {skill.quizPassed && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {skill.currentLevel}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {skill.dailyMinutes} min/day plan
                  </span>
                  <span>·</span>
                  <span>{skill.hoursLogged.toFixed(1)} hrs logged</span>
                </div>

                {/* Curated Resources */}
                <div className="pt-2 space-y-1.5">
                  <p className="text-xs font-medium text-slate-700">Curated Resources</p>
                  {skill.resources.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Practice by building mini-exercises or taking the AI verification quiz below.
                    </p>
                  ) : (
                    skill.resources.map((res, i) => (
                      <a
                        key={i}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-xs transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 truncate">{res.title}</p>
                          <p className="text-slate-500">
                            {res.provider} · {res.type}
                          </p>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </a>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onLogPractice(skill.id, 30)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Log +30m Study
                </button>
                <button
                  type="button"
                  onClick={() => handleStartQuiz(skill)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Award className="w-3.5 h-3.5" />
                  {skill.quizPassed ? 'Retake Skill Quiz' : 'Take 3-Question Check'}
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Interactive AI Skill Quiz Panel */}
      {activeQuizSkill && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs font-medium text-blue-600">AI Skill Check</p>
                <h2 className="text-lg font-semibold text-slate-900">{activeQuizSkill.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuizSkill(null)}
                aria-label="Close quiz"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isLoadingQuiz && (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-600">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                <p className="text-sm">Generating practical questions tailored to your stage...</p>
              </div>
            )}

            {quizError && (
              <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
                {quizError}
              </div>
            )}

            {!isLoadingQuiz && !quizError && quizQuestions.length > 0 && (
              <div className="space-y-6">
                {quizQuestions.map((q, qIdx) => (
                  <div key={qIdx} className="space-y-2.5">
                    <p className="text-sm font-semibold text-slate-900">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oIdx) => {
                        const chosen = selectedAnswers[qIdx] === oIdx;
                        const isCorrect = q.correctIndex === oIdx;
                        let style =
                          'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                        if (quizSubmitted) {
                          if (isCorrect) {
                            style = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                          } else if (chosen && !isCorrect) {
                            style = 'border-red-400 bg-red-50 text-red-900';
                          }
                        } else if (chosen) {
                          style = 'border-blue-600 bg-blue-50 text-blue-900';
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({...prev, [qIdx]: oIdx}))
                            }
                            className={`w-full text-left px-3.5 py-2.5 text-xs font-medium rounded-lg border transition-colors ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <span className="font-semibold text-slate-800">Explanation: </span>
                        {q.explanation}
                      </p>
                    )}
                  </div>
                ))}

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                  {quizSubmitted ? (
                    <div className="flex items-center justify-between w-full gap-4">
                      <p className="text-sm font-semibold text-slate-900 tabular-nums">
                        Score: {correctScore} / {quizQuestions.length}{' '}
                        {correctScore >= 2
                          ? '— Skill Verified!'
                          : '— Review explanations and retry anytime.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveQuizSkill(null)}
                        className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                      >
                        Done
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {Object.keys(selectedAnswers).length} of {quizQuestions.length} answered
                      </span>
                      <button
                        type="button"
                        disabled={Object.keys(selectedAnswers).length < quizQuestions.length}
                        onClick={handleSubmitQuiz}
                        className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                      >
                        Submit Answers
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
