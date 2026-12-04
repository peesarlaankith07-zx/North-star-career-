import React, {useState} from 'react';
import {ArrowUpRight, Plus, Trash2} from 'lucide-react';
import {ApplicationEntry, StudentProfile, WorkspaceSection} from '../types/career';

interface ApplicationsViewProps {
  profile: StudentProfile;
  onUpdateStage: (appId: string, stage: ApplicationEntry['stage']) => void;
  onAddApplication: (entry: ApplicationEntry) => void;
  onRemoveApplication: (appId: string) => void;
  onNavigate: (section: WorkspaceSection) => void;
}

const STAGES: ApplicationEntry['stage'][] = [
  'Saved',
  'Preparing',
  'Applied',
  'Interview',
  'Offer',
];

export const ApplicationsView: React.FC<ApplicationsViewProps> = ({
  profile,
  onUpdateStage,
  onAddApplication,
  onRemoveApplication,
  onNavigate,
}) => {
  const [stageFilter, setStageFilter] = useState<'All' | ApplicationEntry['stage']>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [roleTitle, setRoleTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [type, setType] = useState<ApplicationEntry['type']>('Internship');
  const [deadline, setDeadline] = useState('2027-01-20');
  const [notes, setNotes] = useState('');

  // Deterministic readiness checklist from real user OS state
  const verifiedSkills = profile.skills.filter((s) => s.quizPassed).length;
  const shippedOrActiveProjects = profile.projects.filter(
    (p) => p.status === 'In Progress' || p.status === 'Shipped'
  ).length;
  const completedMilestones = profile.roadmap
    .flatMap((p) => p.milestones)
    .filter((m) => m.completed).length;

  const filteredApps = profile.applications.filter(
    (a) => stageFilter === 'All' || a.stage === stageFilter
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleTitle.trim() || !organization.trim()) return;
    onAddApplication({
      id: `app-${Date.now()}`,
      roleTitle: roleTitle.trim(),
      organization: organization.trim(),
      type,
      stage: 'Saved',
      deadline,
      notes: notes.trim() || 'Added manually to track preparation and submission.',
      matchSummary: 'Review role requirements and tailor resume in Identity Studio.',
    });
    setRoleTitle('');
    setOrganization('');
    setNotes('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-8">
      {/* Header + Readiness Check */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-600">07. Internships, Jobs & Readiness</p>
            <h1 className="text-2xl font-semibold text-slate-900 mt-1">
              Application Pipeline & Placement Readiness
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Track every hackathon, fellowship, and internship application alongside your real proof of work.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Application
          </button>
        </div>

        {/* Real Proof-of-Work Readiness Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Verified Skills</p>
            <p className="text-lg font-semibold text-slate-900 mt-0.5 tabular-nums">
              {verifiedSkills} / {profile.skills.length} passed
            </p>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="text-xs text-blue-600 hover:underline mt-1"
            >
              Take skill check
            </button>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Portfolio Proof</p>
            <p className="text-lg font-semibold text-slate-900 mt-0.5 tabular-nums">
              {shippedOrActiveProjects} active/shipped projects
            </p>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs text-blue-600 hover:underline mt-1"
            >
              Open Project Studio
            </button>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Roadmap Execution</p>
            <p className="text-lg font-semibold text-slate-900 mt-0.5 tabular-nums">
              {completedMilestones} milestones completed
            </p>
            <button
              type="button"
              onClick={() => onNavigate('identity')}
              className="text-xs text-blue-600 hover:underline mt-1"
            >
              Tailor Resume & Mock Interview
            </button>
          </div>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAdd}
            className="p-4 rounded-lg bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <input
              type="text"
              placeholder="Role or Program Title"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="md:col-span-4 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              placeholder="Company / Organizer"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="md:col-span-3 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ApplicationEntry['type'])}
              className="md:col-span-2 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            >
              <option value="Internship">Internship</option>
              <option value="Hackathon">Hackathon</option>
              <option value="Scholarship">Scholarship</option>
              <option value="Job">Job</option>
            </select>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="md:col-span-3 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              placeholder="Notes or preparation steps"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="md:col-span-9 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            />
            <div className="md:col-span-3 flex gap-2">
              <button
                type="submit"
                className="flex-1 px-3 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                Save Entry
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Stage Filter & Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['All', ...STAGES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  stageFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {filteredApps.length} tracked {filteredApps.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {filteredApps.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No applications in this stage yet. Save opportunities from the Opportunities Hub or add one manually.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Browse Opportunities Hub
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredApps.map((app) => (
              <div
                key={app.id}
                className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-slate-500 tabular-nums">
                    {app.type} · {app.organization} · Deadline {app.deadline}
                  </p>
                  <p className="text-base font-semibold text-slate-900">{app.roleTitle}</p>
                  <p className="text-xs text-slate-600">{app.notes}</p>
                  <p className="text-xs text-blue-700">{app.matchSummary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label={`Stage for ${app.roleTitle}`}
                    value={app.stage}
                    onChange={(e) =>
                      onUpdateStage(app.id, e.target.value as ApplicationEntry['stage'])
                    }
                    className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-slate-50 text-slate-900"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => onNavigate('identity')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Prep & CV
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveApplication(app.id)}
                    aria-label={`Remove ${app.roleTitle}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
