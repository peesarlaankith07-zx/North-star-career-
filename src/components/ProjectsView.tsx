import React, {useState} from 'react';
import {
  CheckCircle2,
  Circle,
  Copy,
  FileText,
  FolderGit2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {ProjectItem, StudentProfile} from '../types/career';
import {generateProjectSpec} from '../services/aiClient';

interface ProjectsViewProps {
  profile: StudentProfile;
  onToggleProjectStep: (projectId: string, stepId: string) => void;
  onUpdateProjectStatus: (projectId: string, status: ProjectItem['status']) => void;
  onAddProject: (project: ProjectItem) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  profile,
  onToggleProjectStep,
  onUpdateProjectStatus,
  onAddProject,
}) => {
  const [themeInput, setThemeInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedReadmeId, setExpandedReadmeId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleGenerateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsGenerating(true);
    try {
      const spec = await generateProjectSpec({
        educationStage: profile.educationStage,
        targetCareer: profile.targetCareer,
        currentSkills: profile.skills.map((s) => s.name),
        interestTheme: themeInput.trim() || profile.interests.join(', '),
      });

      const newProject: ProjectItem = {
        id: `proj-${Date.now()}`,
        title: spec.title,
        tagline: spec.tagline,
        problemStatement: spec.problemStatement,
        status: 'Idea',
        difficulty: spec.difficulty || 'Starter',
        techStack: spec.techStack || [],
        steps: (spec.steps || []).map((label, idx) => ({
          id: `st-${Date.now()}-${idx}`,
          label,
          done: false,
        })),
        githubUrl: `${profile.resume.githubHandle}/${spec.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}`,
        resumeBullet: spec.resumeBullet,
        readmeDraft: spec.readmeDraft,
      };
      onAddProject(newProject);
      setThemeInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate project specification.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className="space-y-8">
      {/* AI Project Spec Generator */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <p className="text-xs font-medium text-blue-600">04. Build & Showcase</p>
          <h1 className="text-2xl font-semibold text-slate-900 mt-1">
            Project Studio & GitHub Portfolio Builder
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Turn theory into proof. Generate a scoped project blueprint tailored to your skills, build step-by-step, and export README & resume bullets.
          </p>
        </div>

        <form
          onSubmit={handleGenerateProject}
          className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={themeInput}
            onChange={(e) => setThemeInput(e.target.value)}
            placeholder="Pick a theme (e.g., exam revision helper, local transit, cricket stats, climate)"
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Drafting Spec...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate AI Project Idea
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
            {error}
          </div>
        )}
      </section>

      {/* Active Projects */}
      <div className="space-y-6">
        {profile.projects.map((proj) => {
          const doneSteps = proj.steps.filter((s) => s.done).length;
          return (
            <section key={proj.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500">
                    {proj.difficulty} · {proj.techStack.join(' / ')}
                  </p>
                  <h2 className="text-xl font-semibold text-slate-900">{proj.title}</h2>
                  <p className="text-sm text-slate-600">{proj.tagline}</p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start shrink-0">
                  {(['Idea', 'In Progress', 'Shipped'] as ProjectItem['status'][]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateProjectStatus(proj.id, st)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        proj.status === st
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Build Steps */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">Build Checklist</h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {doneSteps} / {proj.steps.length} steps
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {proj.steps.map((step) => (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => onToggleProjectStep(proj.id, step.id)}
                        className="w-full text-left py-2.5 flex items-start gap-2.5 hover:bg-slate-50 px-2 -mx-2 rounded-lg transition-colors"
                      >
                        {step.done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                        )}
                        <span
                          className={`text-sm ${
                            step.done ? 'line-through text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {step.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Problem & Resume Proof */}
                <div className="lg:col-span-5 space-y-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Problem Solved</p>
                    <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                      {proj.problemStatement}
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-slate-500">Resume Impact Bullet</p>
                      <button
                        type="button"
                        onClick={() => handleCopy(`${proj.id}-bullet`, proj.resumeBullet)}
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedId === `${proj.id}-bullet` ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-900 mt-1 leading-relaxed">
                      {proj.resumeBullet}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-mono truncate">
                      <FolderGit2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {proj.githubUrl || 'github.com/student/project'}
                    </span>
                    {proj.readmeDraft && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReadmeId(expandedReadmeId === proj.id ? null : proj.id)
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {expandedReadmeId === proj.id ? 'Hide README' : 'View README'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {expandedReadmeId === proj.id && proj.readmeDraft && (
                <div className="p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono whitespace-pre-wrap leading-relaxed">
                  <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-700">
                    <span className="text-slate-400">README.md</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${proj.id}-readme`, proj.readmeDraft || '')}
                      className="text-blue-400 hover:text-blue-300"
                    >
                      {copiedId === `${proj.id}-readme` ? 'Copied!' : 'Copy Markdown'}
                    </button>
                  </div>
                  {proj.readmeDraft}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Open-Source First Contribution Starter Board */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Open-Source Contribution Starters
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Practice real GitHub workflows (fork, branch, pull request) on beginner-friendly issues before applying for internships.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: 'Docs & Accessibility Audit (First-Timers)',
              repo: 'open-edtech/study-timer-cli',
              stack: ['Markdown', 'Git & GitHub'],
              task: 'Add beginner setup examples and fix keyboard navigation notes in docs.',
            },
            {
              title: 'CSV Parser Edge-Case Unit Tests',
              repo: 'civic-data-india/air-quality-scripts',
              stack: ['Python', 'Pytest'],
              task: 'Write 3 test cases handling missing sensor dates in public AQI CSVs.',
            },
            {
              title: 'Responsive Filter Bar Component',
              repo: 'campus-tools/syllabus-search',
              stack: ['React', 'TypeScript', 'Tailwind CSS'],
              task: 'Implement keyboard-accessible subject filter buttons with clean empty states.',
            },
          ].map((oss, idx) => {
            const alreadyAdded = profile.projects.some((p) => p.title === oss.title);
            return (
              <div
                key={idx}
                className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <p className="text-xs font-mono text-slate-500 truncate">{oss.repo}</p>
                  <p className="text-sm font-semibold text-slate-900">{oss.title}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{oss.task}</p>
                  <p className="text-xs text-slate-500 pt-1">{oss.stack.join(' · ')}</p>
                </div>
                <button
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() =>
                    onAddProject({
                      id: `oss-${Date.now()}-${idx}`,
                      title: oss.title,
                      tagline: `Open-source PR contribution to ${oss.repo}`,
                      problemStatement: oss.task,
                      status: 'Idea',
                      difficulty: 'Starter',
                      techStack: oss.stack,
                      steps: [
                        {id: `os1-${idx}`, label: `Fork ${oss.repo} and clone locally`, done: false},
                        {id: `os2-${idx}`, label: 'Create a feature branch and implement fix', done: false},
                        {id: `os3-${idx}`, label: 'Open Pull Request with clear summary & screenshots', done: false},
                      ],
                      githubUrl: `github.com/${oss.repo}`,
                      resumeBullet: `Contributed ${oss.title.toLowerCase()} pull request to open-source repository ${oss.repo}.`,
                    })
                  }
                  className={`w-full px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                    alreadyAdded
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {alreadyAdded ? 'Added to Studio' : 'Start This PR in Studio'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
