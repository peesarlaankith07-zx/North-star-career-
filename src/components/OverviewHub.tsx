import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
  FolderGit2,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import {StudentProfile, WorkspaceSection} from '../types/career';

interface OverviewHubProps {
  profile: StudentProfile;
  onNavigate: (section: WorkspaceSection) => void;
  onToggleWeeklyTask: (taskId: string) => void;
  onToggleMilestone: (phaseId: string, milestoneId: string) => void;
  onGenerateWeeklyPlan: () => Promise<void>;
  isGeneratingPlan: boolean;
  planError: string | null;
  onOpenAgent: (prefill?: string) => void;
}

export const OverviewHub: React.FC<OverviewHubProps> = ({
  profile,
  onNavigate,
  onToggleWeeklyTask,
  onToggleMilestone,
  onGenerateWeeklyPlan,
  isGeneratingPlan,
  planError,
  onOpenAgent,
}) => {
  const allMilestones = profile.roadmap.flatMap((p) =>
    p.milestones.map((m) => ({...m, phaseId: p.id, phaseTitle: p.title}))
  );
  const completedMilestones = allMilestones.filter((m) => m.completed).length;
  const nextMilestone = allMilestones.find((m) => !m.completed);

  const verifiedOrPracticedSkills = profile.skills.filter(
    (s) => s.currentLevel === 'Practiced' || s.currentLevel === 'Verified'
  ).length;

  const activeProjectsCount = profile.projects.length;
  const shippedProjectsCount = profile.projects.filter((p) => p.status === 'Shipped').length;

  const savedOpportunities = profile.opportunities
    .filter((o) => o.saved)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const completedTasksCount = profile.weeklyPlan.filter((t) => t.done).length;

  return (
    <div className="space-y-8">
      {/* Top Clarity Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-slate-500">
              {profile.educationLabel} · {profile.location}
            </p>
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
              {profile.name.split(' ')[0]}&apos;s Path to {profile.targetCareer}
            </h1>
            <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
              {profile.targetTimeline}. Every module below stays synced with your stage, skills, and upcoming deadlines.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Revisit Discovery
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenAgent(
                  `I am at the "${profile.educationLabel}" stage aiming for ${profile.targetCareer}. What is the highest-leverage thing I should focus on today?`
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              Ask Career Agent
            </button>
          </div>
        </div>

        {/* 4-Column Deterministic Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-100">
          <div>
            <p className="text-xs text-slate-500">Roadmap Milestones</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums font-display">
              {completedMilestones} / {allMilestones.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Completed steps</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Skill Readiness</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums font-display">
              {verifiedOrPracticedSkills} / {profile.skills.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Practiced or verified</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Portfolio Projects</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums font-display">
              {activeProjectsCount}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {shippedProjectsCount} shipped · {activeProjectsCount - shippedProjectsCount} active
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Tracked Applications</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums font-display">
              {profile.applications.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {savedOpportunities.length} saved opportunities
            </p>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Weekly AI Action Plan */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Weekly Career Action Plan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {completedTasksCount} of {profile.weeklyPlan.length} tasks done · Budgeted for {profile.weeklyHoursAvailable} hrs/week
              </p>
            </div>
            <button
              type="button"
              onClick={onGenerateWeeklyPlan}
              disabled={isGeneratingPlan}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingPlan ? 'animate-spin' : ''}`} />
              {isGeneratingPlan ? 'Planning...' : 'Refresh Plan with AI'}
            </button>
          </div>

          {planError && (
            <div className="mt-4 p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {planError}
            </div>
          )}

          <div className="divide-y divide-slate-100 mt-2">
            {profile.weeklyPlan.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  No weekly plan generated yet. Let your Career Agent build one tailored to your schedule.
                </p>
                <button
                  type="button"
                  onClick={onGenerateWeeklyPlan}
                  disabled={isGeneratingPlan}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                >
                  Generate Weekly Plan
                </button>
              </div>
            ) : (
              profile.weeklyPlan.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onToggleWeeklyTask(task.id)}
                  className="w-full text-left py-3.5 flex items-start gap-3 hover:bg-slate-50/70 px-2 -mx-2 rounded-lg transition-colors"
                >
                  {task.done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        task.done ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.task}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      {task.pillar} · {task.dayFocus} · {task.estimatedTime}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Right: Next Milestone + Upcoming Deadline + Quick Jumps */}
        <div className="lg:col-span-5 space-y-6">
          {/* Next Milestone */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-semibold text-slate-900">Next Roadmap Step</h2>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                Full Roadmap
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {nextMilestone ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  {nextMilestone.phaseTitle} · {nextMilestone.durationWeeks} weeks
                </p>
                <p className="text-sm font-semibold text-slate-900">{nextMilestone.title}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{nextMilestone.description}</p>
                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleMilestone(nextMilestone.phaseId, nextMilestone.id)}
                    className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    Mark Completed
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAgent(`Help me complete my next roadmap milestone: "${nextMilestone.title}". Break it into small steps for today.`)
                    }
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    Break Down with AI
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium text-emerald-700">
                  All current roadmap milestones completed!
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('roadmap')}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Generate next-level roadmap
                </button>
              </div>
            )}
          </section>

          {/* Closest Saved Opportunity */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-semibold text-slate-900">Upcoming Deadline</h2>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                Explore All
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {savedOpportunities.length > 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-amber-700 font-medium tabular-nums">
                  {savedOpportunities[0].type} · Due in {savedOpportunities[0].daysLeft} days ({savedOpportunities[0].deadline})
                </p>
                <p className="text-sm font-semibold text-slate-900">{savedOpportunities[0].title}</p>
                <p className="text-xs text-slate-500">
                  {savedOpportunities[0].organizer} · {savedOpportunities[0].stipendOrPrize}
                </p>
                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('identity')}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    Tailor Resume for This
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('applications')}
                    className="px-3.5 py-2 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
                  >
                    Open Tracker
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                No saved hackathons or internships yet. Visit Opportunities Hub to bookmark matches.
              </p>
            )}
          </section>

          {/* Quick Jump Strip */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Jump Into Action</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                className="flex items-center gap-2 p-2.5 text-left text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <Target className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Skill Quiz</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="flex items-center gap-2 p-2.5 text-left text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <FolderGit2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Build Project</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('identity')}
                className="flex items-center gap-2 p-2.5 text-left text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <Compass className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Mock Interview</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
