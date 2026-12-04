import React, {useState} from 'react';
import {CheckCircle2, Circle, Loader2, Plus, RefreshCw} from 'lucide-react';
import {RoadmapPhase, StudentProfile} from '../types/career';
import {generateCareerRoadmap} from '../services/aiClient';

interface RoadmapViewProps {
  profile: StudentProfile;
  onToggleMilestone: (phaseId: string, milestoneId: string) => void;
  onUpdateRoadmap: (
    targetCareer: string,
    weeklyHoursAvailable: number,
    roadmap: RoadmapPhase[],
    alternativePathways: string[]
  ) => void;
  onAddCustomMilestone: (phaseId: string, title: string, description: string) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  academic: 'Academic / Stream',
  skill: 'Core Skill',
  project: 'Build Project',
  opportunity: 'Hackathon / Event',
  career: 'Internship / Job',
};

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  profile,
  onToggleMilestone,
  onUpdateRoadmap,
  onAddCustomMilestone,
}) => {
  const [targetGoal, setTargetGoal] = useState(profile.targetCareer);
  const [weeklyHours, setWeeklyHours] = useState(profile.weeklyHoursAvailable);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addingToPhase, setAddingToPhase] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const allMilestones = profile.roadmap.flatMap((p) => p.milestones);
  const completedCount = allMilestones.filter((m) => m.completed).length;
  const pct = allMilestones.length > 0 ? Math.round((completedCount / allMilestones.length) * 100) : 0;

  const handleRegenerate = async (goalOverride?: string) => {
    const goal = (goalOverride ?? targetGoal).trim();
    if (!goal) return;
    setError(null);
    setIsGenerating(true);
    try {
      const res = await generateCareerRoadmap({
        educationStage: profile.educationStage,
        targetCareer: goal,
        currentSkills: profile.skills.map((s) => `${s.name} (${s.currentLevel})`),
        weeklyHoursAvailable: weeklyHours,
      });
      setTargetGoal(goal);
      onUpdateRoadmap(goal, weeklyHours, res.roadmap, res.alternativePathways);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to regenerate roadmap.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveMilestone = (phaseId: string) => {
    if (!newTitle.trim()) return;
    onAddCustomMilestone(
      phaseId,
      newTitle.trim(),
      newDesc.trim() || 'Custom step added to personal roadmap.'
    );
    setNewTitle('');
    setNewDesc('');
    setAddingToPhase(null);
  };

  return (
    <div className="space-y-8">
      {/* Header & Customization Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-600">02. Actionable Career Roadmap</p>
            <h1 className="text-2xl font-semibold text-slate-900 mt-1">
              Step-by-Step Path for {profile.targetCareer}
            </h1>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              {completedCount} of {allMilestones.length} milestones completed ({pct}%) · Tailored for {profile.educationLabel}
            </p>
          </div>
          <div className="w-full lg:w-64">
            <div className="flex justify-between text-xs text-slate-500 mb-1.5 tabular-nums">
              <span>Overall Completion</span>
              <span className="font-medium text-slate-900">{pct}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-200"
                style={{width: `${pct}%`}}
              />
            </div>
          </div>
        </div>

        {/* Adapt Roadmap Controls */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <label htmlFor="roadmap-goal" className="block text-xs font-medium text-slate-700 mb-1">
              Target Career Goal
            </label>
            <input
              id="roadmap-goal"
              type="text"
              value={targetGoal}
              onChange={(e) => setTargetGoal(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="roadmap-hours" className="block text-xs font-medium text-slate-700 mb-1">
              Weekly Hours ({weeklyHours} hrs/wk)
            </label>
            <input
              id="roadmap-hours"
              type="range"
              min={3}
              max={25}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
          <div className="md:col-span-3 flex justify-end">
            <button
              type="button"
              onClick={() => handleRegenerate()}
              disabled={isGenerating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Adapting...
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Adapt Roadmap with AI
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
            {error}
          </div>
        )}
      </section>

      {/* Phases List */}
      <div className="space-y-5">
        {profile.roadmap.map((phase) => {
          const phaseDone = phase.milestones.filter((m) => m.completed).length;
          return (
            <section key={phase.id} className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-medium text-slate-500 tabular-nums">
                    Phase {phase.phaseNumber} · {phase.timeframe}
                  </p>
                  <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                    {phase.phaseNumber}. {phase.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">{phase.summary}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-medium text-slate-700 tabular-nums">
                    {phaseDone} / {phase.milestones.length} done
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAddingToPhase(addingToPhase === phase.id ? null : phase.id)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Step
                  </button>
                </div>
              </div>

              {addingToPhase === phase.id && (
                <div className="my-4 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                  <input
                    type="text"
                    placeholder="Milestone title (e.g., Build portfolio website)"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Short action note (optional)"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveMilestone(phase.id)}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                    >
                      Save Milestone
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingToPhase(null)}
                      className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="divide-y divide-slate-100 mt-2">
                {phase.milestones.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onToggleMilestone(phase.id, m.id)}
                    className="w-full text-left py-4 flex items-start gap-3.5 hover:bg-slate-50/70 px-2 -mx-2 rounded-lg transition-colors"
                  >
                    {m.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            m.completed ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {m.title}
                        </p>
                        <span className="text-xs text-slate-500 tabular-nums shrink-0">
                          {CATEGORY_LABELS[m.category] || m.category} · {m.durationWeeks}w
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        {m.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Alternative Pathways */}
      {profile.alternativePathways.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Alternative Career Pathways & Adjacent Options
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Your core foundation also keeps these adjacent paths open. Click any option to preview a roadmap for it.
          </p>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            {profile.alternativePathways.map((alt) => (
              <button
                key={alt}
                type="button"
                disabled={isGenerating}
                onClick={() => handleRegenerate(alt)}
                className="p-4 text-left border border-slate-200 rounded-lg hover:border-blue-600 hover:bg-blue-50/40 transition-colors"
              >
                <p className="text-sm font-medium text-slate-900">{alt}</p>
                <p className="text-xs text-blue-600 mt-2">Switch & build roadmap</p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
