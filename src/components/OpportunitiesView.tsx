import React, {useState} from 'react';
import {Bookmark, BookmarkCheck, Loader2, Plus, Search, Sparkles} from 'lucide-react';
import {OpportunityItem, StudentProfile} from '../types/career';
import {discoverMoreOpportunities} from '../services/aiClient';

interface OpportunitiesViewProps {
  profile: StudentProfile;
  onToggleSaveOpportunity: (oppId: string) => void;
  onTrackApplication: (opp: OpportunityItem) => void;
  onAddOpportunities: (newOpps: OpportunityItem[]) => void;
}

const TYPE_FILTERS: Array<'All' | OpportunityItem['type']> = [
  'All',
  'Hackathon',
  'Internship',
  'Scholarship',
  'Competition',
  'Workshop',
];

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  profile,
  onToggleSaveOpportunity,
  onTrackApplication,
  onAddOpportunities,
}) => {
  const [typeFilter, setTypeFilter] = useState<'All' | OpportunityItem['type']>('All');
  const [stageOnly, setStageOnly] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);

  const handleAiDiscover = async () => {
    setDiscoverError(null);
    setIsDiscovering(true);
    try {
      const res = await discoverMoreOpportunities({
        educationStage: profile.educationStage,
        targetCareer: profile.targetCareer,
        skills: profile.skills.map((s) => s.name),
        focusType: typeFilter === 'All' ? 'Hackathons, Internships & Scholarships' : typeFilter,
      });
      const existingTitles = new Set(profile.opportunities.map((o) => o.title.toLowerCase()));
      const mapped: OpportunityItem[] = (res.opportunities || [])
        .filter((o) => !existingTitles.has(o.title.toLowerCase()))
        .map((o, idx) => {
          const dLeft = Math.max(5, Number(o.daysLeft) || 21);
          const futureDate = new Date(Date.now() + dLeft * 86400000).toISOString().slice(0, 10);
          return {
            id: `opp-ai-${Date.now()}-${idx}`,
            title: o.title,
            organizer: o.organizer,
            type:
              o.type === 'Internship' ||
              o.type === 'Scholarship' ||
              o.type === 'Competition' ||
              o.type === 'Workshop'
                ? o.type
                : 'Hackathon',
            mode: o.mode === 'Hybrid' || o.mode === 'In-Person' ? o.mode : 'Remote',
            location: o.location,
            deadline: futureDate,
            daysLeft: dLeft,
            eligibility: o.eligibility,
            eligibleStages: [profile.educationStage],
            skillsNeeded: o.skillsNeeded || [],
            stipendOrPrize: o.stipendOrPrize,
            description: o.description,
            applyUrl: '#discover-opportunities',
            saved: false,
          };
        });
      if (mapped.length > 0) {
        onAddOpportunities(mapped);
      }
    } catch (err) {
      setDiscoverError(err instanceof Error ? err.message : 'Unable to discover opportunities.');
    } finally {
      setIsDiscovering(false);
    }
  };

  const studentSkillNames = profile.skills.map((s) => s.name.toLowerCase());
  const trackedOppIds = new Set(profile.applications.map((a) => a.opportunityId));

  const filtered = profile.opportunities
    .filter((opp) => {
      if (typeFilter !== 'All' && opp.type !== typeFilter) return false;
      if (stageOnly && !opp.eligibleStages.includes(profile.educationStage)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          opp.title.toLowerCase().includes(q) ||
          opp.organizer.toLowerCase().includes(q) ||
          opp.skillsNeeded.some((s) => s.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const countMatchedSkills = (needed: string[]) => {
    return needed.filter((req) =>
      studentSkillNames.some(
        (owned) =>
          owned.includes(req.toLowerCase()) ||
          req.toLowerCase().includes(owned.split(' ')[0])
      )
    ).length;
  };

  return (
    <div className="space-y-8">
      {/* Header & Filter Controls */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-600">05. Unified Opportunities Hub</p>
            <h1 className="text-2xl font-semibold text-slate-900 mt-1">
              Hackathons, Internships, Scholarships & Bootcamps
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              One place for verified opportunities matched to {profile.educationLabel} — no more hunting across 20 websites.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
            <button
              type="button"
              onClick={() => setStageOnly(!stageOnly)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                stageOnly
                  ? 'bg-blue-50 border-blue-600 text-blue-900'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {stageOnly ? `Filtered for ${profile.educationStage.toUpperCase()} Stage` : 'Showing All Stages'}
            </button>
            <button
              type="button"
              onClick={handleAiDiscover}
              disabled={isDiscovering}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isDiscovering ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Finding Matches...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Find More with AI
                </>
              )}
            </button>
          </div>
        </div>

        {discoverError && (
          <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
            {discoverError}
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === t
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="relative md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, skill, organizer..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>
      </section>

      {/* Results List */}
      {filtered.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">
            No opportunities match these filters right now.
          </p>
          <button
            type="button"
            onClick={() => {
              setTypeFilter('All');
              setStageOnly(false);
              setSearchQuery('');
            }}
            className="px-4 py-2 text-xs font-medium text-blue-600 border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Show All Opportunities
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((opp) => {
            const matchedCount = countMatchedSkills(opp.skillsNeeded);
            const isTracked = trackedOppIds.has(opp.id);
            const urgent = opp.daysLeft <= 18;

            return (
              <section
                key={opp.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-slate-500 tabular-nums">
                      {opp.type} · {opp.mode} · {opp.location}
                    </p>
                    <span
                      className={`text-xs font-medium tabular-nums whitespace-nowrap shrink-0 ${
                        urgent ? 'text-amber-700' : 'text-slate-600'
                      }`}
                    >
                      Due {opp.deadline} ({opp.daysLeft}d left)
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">{opp.title}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {opp.organizer} · {opp.stipendOrPrize}
                    </p>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">{opp.description}</p>

                  <div className="pt-1 space-y-1 text-xs text-slate-600">
                    <p>
                      <span className="font-medium text-slate-800">Eligibility: </span>
                      {opp.eligibility}
                    </p>
                    <p className="tabular-nums">
                      <span className="font-medium text-slate-800">Skills ({matchedCount}/{opp.skillsNeeded.length} in your profile): </span>
                      {opp.skillsNeeded.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleSaveOpportunity(opp.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    {opp.saved ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-blue-600" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        Save
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isTracked}
                    onClick={() => onTrackApplication(opp)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isTracked
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isTracked ? 'In Application Tracker' : 'Track Application'}
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
