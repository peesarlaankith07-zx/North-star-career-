import React, {useState} from 'react';
import {Check, Copy, Download, Globe, Loader2, MessageSquare, Send, Sparkles} from 'lucide-react';
import {InterviewTurn, ResumeData, StudentProfile} from '../types/career';
import {runMockInterviewTurn, tailorResumeForOpportunity} from '../services/aiClient';

interface IdentityViewProps {
  profile: StudentProfile;
  onUpdateResume: (resume: ResumeData) => void;
}

export const IdentityView: React.FC<IdentityViewProps> = ({profile, onUpdateResume}) => {
  const [activeTab, setActiveTab] = useState<'resume' | 'portfolio' | 'interview'>('resume');

  // Resume Editor & Tailor state
  const [resumeDraft, setResumeDraft] = useState<ResumeData>(profile.resume);
  const [targetOpportunity, setTargetOpportunity] = useState(
    profile.applications[0]?.roleTitle || profile.targetCareer
  );
  const [isTailoring, setIsTailoring] = useState(false);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [tailorResult, setTailorResult] = useState<{
    tailoredSummary: string;
    linkedinHeadline: string;
    optimizedBullets: string[];
    gapsToClose: string[];
    readinessAdvice: string;
  } | null>(null);
  const [copiedResume, setCopiedResume] = useState(false);

  // Sync draft if user switched student profile
  React.useEffect(() => {
    setResumeDraft(profile.resume);
    setTargetOpportunity(profile.applications[0]?.roleTitle || profile.targetCareer);
    setTailorResult(null);
  }, [profile.id, profile.resume, profile.targetCareer, profile.applications]);

  // Mock Interview state
  const [interviewRole, setInterviewRole] = useState(
    profile.applications[0]?.roleTitle || profile.targetCareer
  );
  const [interviewTurns, setInterviewTurns] = useState<InterviewTurn[]>([]);
  const [candidateInput, setCandidateInput] = useState('');
  const [isInterviewLoading, setIsInterviewLoading] = useState(false);
  const [interviewError, setInterviewError] = useState<string | null>(null);

  const handleSaveDraft = () => {
    onUpdateResume(resumeDraft);
  };

  const handleTailor = async () => {
    if (!targetOpportunity.trim()) return;
    setTailorError(null);
    setIsTailoring(true);
    try {
      const res = await tailorResumeForOpportunity({
        profileSummary: {
          name: profile.name,
          educationLabel: profile.educationLabel,
          targetCareer: profile.targetCareer,
          skills: profile.skills.map((s) => `${s.name} (${s.currentLevel})`),
          projects: profile.projects.map((p) => ({
            title: p.title,
            resumeBullet: p.resumeBullet,
            techStack: p.techStack,
          })),
          achievements: resumeDraft.achievements,
        },
        targetOpportunity,
      });
      setTailorResult(res);
    } catch (err) {
      setTailorError(err instanceof Error ? err.message : 'Failed to tailor resume.');
    } finally {
      setIsTailoring(false);
    }
  };

  const handleApplyTailored = () => {
    if (!tailorResult) return;
    const updated: ResumeData = {
      ...resumeDraft,
      headline: tailorResult.linkedinHeadline,
      summary: tailorResult.tailoredSummary,
    };
    setResumeDraft(updated);
    onUpdateResume(updated);
  };

  const handleCopyPlainTextResume = async () => {
    const text = [
      profile.name.toUpperCase(),
      resumeDraft.headline,
      `${profile.location} | ${resumeDraft.githubHandle} | ${resumeDraft.linkedinHandle}`,
      '',
      'SUMMARY',
      resumeDraft.summary,
      '',
      'EDUCATION',
      resumeDraft.educationLine,
      '',
      'SKILLS',
      profile.skills.map((s) => s.name).join(' · '),
      '',
      'PROJECTS',
      ...profile.projects.map((p) => `- ${p.title}: ${p.resumeBullet}`),
      '',
      'ACHIEVEMENTS',
      ...resumeDraft.achievements.map((a) => `- ${a}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedResume(true);
      setTimeout(() => setCopiedResume(false), 1800);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const handleStartInterview = async () => {
    setInterviewError(null);
    setIsInterviewLoading(true);
    setInterviewTurns([]);
    try {
      const res = await runMockInterviewTurn({
        targetRole: interviewRole,
        educationStage: profile.educationStage,
        history: [],
        start: true,
      });
      setInterviewTurns([{role: 'interviewer', text: res.nextQuestion}]);
    } catch (err) {
      setInterviewError(err instanceof Error ? err.message : 'Unable to start mock interview.');
    } finally {
      setIsInterviewLoading(false);
    }
  };

  const handleSendAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateInput.trim() || isInterviewLoading) return;
    const answer = candidateInput.trim();
    const updatedHistory: InterviewTurn[] = [...interviewTurns, {role: 'candidate', text: answer}];
    setInterviewTurns(updatedHistory);
    setCandidateInput('');
    setInterviewError(null);
    setIsInterviewLoading(true);

    try {
      const res = await runMockInterviewTurn({
        targetRole: interviewRole,
        educationStage: profile.educationStage,
        history: updatedHistory,
        latestAnswer: answer,
      });
      setInterviewTurns([
        ...updatedHistory,
        {
          role: 'interviewer',
          text: res.nextQuestion,
          feedback: res.feedback,
        },
      ]);
    } catch (err) {
      setInterviewError(err instanceof Error ? err.message : 'Error evaluating answer.');
    } finally {
      setIsInterviewLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Sub-tabs */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-600">06. Build Your Professional Identity</p>
          <h1 className="text-2xl font-semibold text-slate-900 mt-1">
            Resume Studio, LinkedIn & Mock Interviews
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Auto-synced with your real projects and verified skills — tailor for any opportunity and practice answering interview questions.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('resume')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'resume'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Resume & LinkedIn
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('portfolio')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'portfolio'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Portfolio Website
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('interview')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'interview'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            AI Mock Interview
          </button>
        </div>
      </section>

      {activeTab === 'portfolio' ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-slate-500 inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                Live Personal Website Preview
              </p>
              <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                Ready for GitHub Pages Deployment
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${profile.name} — Portfolio</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; max-width: 780px; margin: 48px auto; padding: 0 20px; color: #0f172a; line-height: 1.6; }
  h1 { font-size: 2rem; margin-bottom: 4px; }
  .meta { color: #475569; font-size: 0.95rem; margin-bottom: 24px; }
  .card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; margin-bottom: 14px; }
  .links a { color: #2563eb; margin-right: 16px; text-decoration: none; font-weight: 500; }
</style>
</head>
<body>
  <h1>${profile.name}</h1>
  <p class="meta">${resumeDraft.headline} · ${profile.location}</p>
  <p>${resumeDraft.summary}</p>
  <p class="links">
    <a href="https://${resumeDraft.githubHandle}">GitHub</a>
    <a href="https://${resumeDraft.linkedinHandle}">LinkedIn</a>
  </p>
  <h2>Projects</h2>
  ${profile.projects
    .map(
      (p) =>
        `<div class="card"><h3>${p.title}</h3><p>${p.tagline}</p><p><small>${p.techStack.join(' · ')}</small></p></div>`
    )
    .join('\n  ')}
  <h2>Skills</h2>
  <p>${profile.skills.map((s) => `${s.name} (${s.currentLevel})`).join(' · ')}</p>
</body>
</html>`;
                const blob = new Blob([html], {type: 'text/html'});
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${profile.name.toLowerCase().replace(/\s+/g, '-')}-portfolio.html`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download Portfolio HTML
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl p-6 lg:p-10 bg-slate-50 space-y-6">
            <div className="space-y-2 border-b border-slate-200 pb-6">
              <p className="text-xs font-mono text-slate-500">{profile.location} · {profile.educationLabel}</p>
              <h3 className="text-2xl lg:text-3xl font-bold text-slate-900">{profile.name}</h3>
              <p className="text-base font-medium text-blue-700">{resumeDraft.headline}</p>
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed pt-1">
                {resumeDraft.summary}
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-xs font-mono text-slate-600">
                <span>{resumeDraft.githubHandle}</span>
                <span>·</span>
                <span>{resumeDraft.linkedinHandle}</span>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-900">Featured Projects</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profile.projects.map((p) => (
                  <div key={p.id} className="p-4 rounded-lg bg-white border border-slate-200 space-y-1.5">
                    <p className="text-xs text-slate-500">{p.status} · {p.techStack.join(' / ')}</p>
                    <p className="text-sm font-semibold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-600 leading-relaxed">{p.tagline}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-900">Core Skills</h4>
              <p className="text-sm text-slate-700">
                {profile.skills.map((s) => `${s.name} (${s.currentLevel})`).join(' · ')}
              </p>
            </div>
          </div>
        </section>
      ) : activeTab === 'resume' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Editable Resume Preview */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {profile.name} — Live CV Draft
                </h2>
                <p className="text-xs text-slate-500">
                  Pulls automatically from your Skills & Project Studio
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyPlainTextResume}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  {copiedResume ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedResume ? 'Copied' : 'Copy CV Text'}
                </button>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Save Edits
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Professional / LinkedIn Headline
                </label>
                <input
                  type="text"
                  value={resumeDraft.headline}
                  onChange={(e) => setResumeDraft({...resumeDraft, headline: e.target.value})}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Career Summary
                </label>
                <textarea
                  rows={3}
                  value={resumeDraft.summary}
                  onChange={(e) => setResumeDraft({...resumeDraft, summary: e.target.value})}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    GitHub URL
                  </label>
                  <input
                    type="text"
                    value={resumeDraft.githubHandle}
                    onChange={(e) => setResumeDraft({...resumeDraft, githubHandle: e.target.value})}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    LinkedIn URL
                  </label>
                  <input
                    type="text"
                    value={resumeDraft.linkedinHandle}
                    onChange={(e) => setResumeDraft({...resumeDraft, linkedinHandle: e.target.value})}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-medium text-slate-500">Education</p>
                <p className="text-sm text-slate-900">{resumeDraft.educationLine}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-medium text-slate-500">Verified & Practiced Skills</p>
                <p className="text-sm text-slate-800">
                  {profile.skills.map((s) => `${s.name} (${s.currentLevel})`).join(' · ')}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-medium text-slate-500">Synced Portfolio Projects</p>
                {profile.projects.map((p) => (
                  <div key={p.id} className="text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">{p.title}: </span>
                    {p.resumeBullet}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Right: AI Resume Tailor */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                AI Resume & Opportunity Optimizer
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Target a specific internship, hackathon, or fellowship to get tailored phrasing and gap alerts.
              </p>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={targetOpportunity}
                onChange={(e) => setTargetOpportunity(e.target.value)}
                placeholder="e.g., Product Engineering Summer Intern at Kinetix"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <button
                type="button"
                onClick={handleTailor}
                disabled={isTailoring}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60"
              >
                {isTailoring ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Optimizing for Role...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Tailor Resume with AI
                  </>
                )}
              </button>
            </div>

            {tailorError && (
              <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
                {tailorError}
              </div>
            )}

            {tailorResult && (
              <div className="pt-4 border-t border-slate-100 space-y-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">Recommended LinkedIn Headline</p>
                  <p className="text-slate-700 mt-1">{tailorResult.linkedinHeadline}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Tailored Summary</p>
                  <p className="text-slate-700 mt-1 leading-relaxed">
                    {tailorResult.tailoredSummary}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Optimized Project Bullets</p>
                  <ul className="mt-1 space-y-1.5 list-disc pl-4 text-slate-700">
                    {tailorResult.optimizedBullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-amber-800">Gaps to Close Before Applying</p>
                  <ul className="mt-1 space-y-1 list-disc pl-4 text-slate-700">
                    {tailorResult.gapsToClose.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={handleApplyTailored}
                  className="w-full px-4 py-2 text-xs font-medium text-slate-900 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200"
                >
                  Apply Headline & Summary to My CV
                </button>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* AI Mock Interview Tab */
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex-1">
              <label htmlFor="interview-role" className="block text-xs font-medium text-slate-700 mb-1">
                Role or Opportunity to Practice For
              </label>
              <input
                id="interview-role"
                type="text"
                value={interviewRole}
                onChange={(e) => setInterviewRole(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={handleStartInterview}
              disabled={isInterviewLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isInterviewLoading && interviewTurns.length === 0 ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <MessageSquare className="w-4 h-4" />
                  {interviewTurns.length > 0 ? 'Restart Mock Interview' : 'Start Mock Interview'}
                </>
              )}
            </button>
          </div>

          {interviewError && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {interviewError}
            </div>
          )}

          {interviewTurns.length === 0 ? (
            <div className="py-10 text-center space-y-2 text-slate-600">
              <p className="text-sm font-medium text-slate-900">
                Practice explaining your projects, logic, and motivation before the real interview.
              </p>
              <p className="text-xs">
                Click &quot;Start Mock Interview&quot; above to get your first tailored question.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
                {interviewTurns.map((turn, idx) => (
                  <div key={idx} className="space-y-2">
                    {turn.feedback && (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                        <p className="font-semibold text-emerald-800">
                          Strength: <span className="font-normal text-slate-700">{turn.feedback.strength}</span>
                        </p>
                        <p className="font-semibold text-amber-800">
                          Improve: <span className="font-normal text-slate-700">{turn.feedback.improvement}</span>
                        </p>
                        <p className="font-semibold text-blue-800">
                          Stronger Phrasing: <span className="font-normal text-slate-700">{turn.feedback.sampleUpgrade}</span>
                        </p>
                      </div>
                    )}
                    <div
                      className={`p-4 rounded-lg text-sm leading-relaxed ${
                        turn.role === 'interviewer'
                          ? 'bg-white border border-slate-200 text-slate-900'
                          : 'bg-blue-600 text-white ml-8'
                      }`}
                    >
                      <p className="text-xs opacity-75 mb-1">
                        {turn.role === 'interviewer' ? 'Interviewer' : profile.name}
                      </p>
                      <p>{turn.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendAnswer} className="pt-3 border-t border-slate-100 flex gap-2.5">
                <input
                  type="text"
                  value={candidateInput}
                  onChange={(e) => setCandidateInput(e.target.value)}
                  placeholder="Type your interview answer naturally..."
                  className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={isInterviewLoading || !candidateInput.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {isInterviewLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  Send Answer
                </button>
              </form>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
