import React, {useState} from 'react';
import {CheckCircle2, Compass, Loader2, Sparkles} from 'lucide-react';
import {
  CareerPathRecommendation,
  DiscoveryAssessmentResult,
  EducationStage,
  StudentProfile,
} from '../types/career';
import {generateCareerRoadmap, runCareerDiscovery} from '../services/aiClient';

interface DiscoveryViewProps {
  profile: StudentProfile;
  onApplyDiscovery: (
    result: DiscoveryAssessmentResult,
    meta: {
      educationStage: EducationStage;
      educationLabel: string;
      interests: string[];
      favoriteSubjects: string[];
      confusionPrompt: string;
    }
  ) => void;
  onSelectCareerPath: (
    path: CareerPathRecommendation,
    generatedRoadmap: StudentProfile['roadmap'],
    alternativePathways: string[]
  ) => void;
}

const STAGE_OPTIONS: {value: EducationStage; label: string}[] = [
  {value: 'class10', label: 'Completed Class 10 (Choosing Stream)'},
  {value: 'class12', label: 'Class 12 / Intermediate (Choosing Degree)'},
  {value: 'college', label: 'College Undergraduate (Skills & Internships)'},
  {value: 'graduate', label: 'Final Year / Recent Graduate (First Job)'},
];

const INTEREST_OPTIONS = [
  'Problem Solving',
  'Technology & AI',
  'Building Digital Tools',
  'Data & Climate',
  'Visual Design & UX',
  'Business & Finance',
  'Hardware & Robotics',
  'Biology & Healthcare',
];

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Computer Applications',
  'Physics',
  'Chemistry',
  'Biology',
  'Economics',
  'Accountancy',
  'English & Writing',
];

export const DiscoveryView: React.FC<DiscoveryViewProps> = ({
  profile,
  onApplyDiscovery,
  onSelectCareerPath,
}) => {
  const [stage, setStage] = useState<EducationStage>(profile.educationStage);
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [subjects, setSubjects] = useState<string[]>(profile.favoriteSubjects);
  const [workStyle, setWorkStyle] = useState('Building real projects and solving analytical puzzles');
  const [confusionPrompt, setConfusionPrompt] = useState(profile.confusionPrompt);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLockingPathId, setIsLockingPathId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const toggleItem = (list: string[], setter: (v: string[]) => void, item: string) => {
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleFillClass10Challenge = () => {
    setStage('class10');
    setInterests(['Problem Solving', 'Technology & AI', 'Building Digital Tools']);
    setSubjects(['Mathematics', 'Computer Applications', 'Physics']);
    setWorkStyle('Hands-on building, visual problem solving, and learning by doing');
    setConfusionPrompt(
      "I just completed Class 10. I don't know what career to choose. I don't know what to study, which skills to learn, which projects to build, which hackathons to participate in, where to find internships or how to get my first job."
    );
  };

  const handleRunDiscovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsAnalyzing(true);
    try {
      const result = await runCareerDiscovery({
        educationStage: stage,
        interests,
        favoriteSubjects: subjects,
        workStyle,
        confusionPrompt,
      });
      const stageMeta = STAGE_OPTIONS.find((s) => s.value === stage);
      onApplyDiscovery(result, {
        educationStage: stage,
        educationLabel: stageMeta ? stageMeta.label : profile.educationLabel,
        interests,
        favoriteSubjects: subjects,
        confusionPrompt,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run discovery assessment.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLockCareerPath = async (path: CareerPathRecommendation) => {
    setError(null);
    setIsLockingPathId(path.id);
    try {
      const currentSkills = profile.skills.map((s) => s.name);
      const res = await generateCareerRoadmap({
        educationStage: stage,
        targetCareer: path.title,
        currentSkills,
        weeklyHoursAvailable: profile.weeklyHoursAvailable,
      });
      onSelectCareerPath(path, res.roadmap, res.alternativePathways);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to build roadmap for this path.');
    } finally {
      setIsLockingPathId(null);
    }
  };

  const result = profile.discoveryResult;

  return (
    <div className="space-y-8">
      {/* Editorial Hero Split */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-center space-y-4">
          <p className="text-xs font-medium text-blue-600">
            01. Career Discovery & Stream Guidance
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-slate-900 tracking-tight text-balance">
            From career confusion to a clear starting line.
          </h1>
          <p className="text-sm lg:text-base text-slate-600 leading-relaxed max-w-2xl">
            Whether you just finished Class 10 and are deciding on your stream, choosing a degree after Class 12, or figuring out skills in college, describe where you are and let Northstar map concrete options.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={handleFillClass10Challenge}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5 text-blue-600" />
              Load &quot;Just Completed Class 10&quot; Scenario
            </button>
          </div>
        </div>
        <div className="lg:col-span-5 min-h-[220px] bg-slate-100 relative">
          {!imgFailed ? (
            <img
              src="/src/assets/images/hero_career_journey_1796377049579.jpg"
              alt="Sunlit student study desk with handwritten career mind-map notebook and laptop"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-100 text-slate-500">
              <Compass className="w-8 h-8 mb-2 text-slate-400" />
              <p className="text-xs font-medium">Career Discovery Studio</p>
            </div>
          )}
        </div>
      </section>

      {/* Assessment Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
        <form onSubmit={handleRunDiscovery} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2">
                Current Education Stage
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStage(opt.value)}
                    className={`px-3 py-2.5 text-left text-xs font-medium rounded-lg border transition-colors ${
                      stage === opt.value
                        ? 'bg-blue-50 border-blue-600 text-blue-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="work-style" className="block text-sm font-medium text-slate-900 mb-2">
                How do you prefer to learn or work?
              </label>
              <input
                id="work-style"
                type="text"
                value={workStyle}
                onChange={(e) => setWorkStyle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                placeholder="e.g., Hands-on building, researching, designing interfaces..."
              />
              <label htmlFor="confusion-prompt" className="block text-sm font-medium text-slate-900 mt-4 mb-2">
                In your own words, what feels confusing right now?
              </label>
              <textarea
                id="confusion-prompt"
                rows={3}
                value={confusionPrompt}
                onChange={(e) => setConfusionPrompt(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                placeholder="Tell Northstar what you enjoy and where you feel stuck..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
            <div>
              <p className="text-sm font-medium text-slate-900 mb-2">Topics & Interests (select any)</p>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((item) => {
                  const active = interests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(interests, setInterests, item)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-900 mb-2">Favorite Subjects</p>
              <div className="flex flex-wrap gap-2">
                {SUBJECT_OPTIONS.map((item) => {
                  const active = subjects.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(subjects, setSubjects, item)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-4 pt-2">
            <p className="text-xs text-slate-500">
              Powered by Gemini AI — tailors streams, degrees, starter skills, and beginner projects.
            </p>
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Interests...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Discover My Career Paths
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Discovery Results */}
      {result && (
        <div className="space-y-6">
          {/* Diagnosis & Streams */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-500">Personalized Diagnosis</p>
              <p className="mt-1.5 text-base text-slate-900 leading-relaxed">{result.diagnosis}</p>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Recommended Streams & Degree Choices
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.recommendedStreamsOrDegrees.map((rec, idx) => (
                  <div key={idx} className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-sm font-semibold text-slate-900">{rec.name}</p>
                    <p className="text-xs text-blue-700 mt-1">{rec.suitability}</p>
                    <p className="text-xs text-slate-600 mt-2">
                      Core focus: {rec.subjectsOrFocus}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Matched Career Paths */}
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Matched Career Paths — Pick One to Power Your Roadmap
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {result.careerPaths.map((path) => {
                const isSelected = profile.targetCareer.toLowerCase() === path.title.toLowerCase();
                const isLocking = isLockingPathId === path.id;
                return (
                  <div
                    key={path.id}
                    className={`bg-white rounded-xl p-6 border flex flex-col justify-between gap-5 ${
                      isSelected ? 'border-blue-600' : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-3">
                      <p className="text-xs text-slate-500">
                        {path.field} · {path.growthOutlook}
                      </p>
                      <h3 className="text-xl font-semibold text-slate-900">{path.title}</h3>
                      <p className="text-sm text-slate-700 leading-relaxed">{path.fitSummary}</p>

                      <div className="pt-2 space-y-2 text-xs text-slate-600">
                        <p>
                          <span className="font-semibold text-slate-800">Day in the life: </span>
                          {path.dayInLife}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-800">Study path: </span>
                          {path.recommendedStreamOrDegree}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-800">Starter skills: </span>
                          {path.starterSkills.join(' · ')}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-800">First projects: </span>
                          {path.starterProjects.join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">
                        Entry roles: {path.entryRoles.slice(0, 2).join(', ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleLockCareerPath(path)}
                        disabled={Boolean(isLockingPathId)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {isLocking ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Building Roadmap...
                          </>
                        ) : isSelected ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Active Goal (Rebuild Roadmap)
                          </>
                        ) : (
                          'Select & Build Roadmap'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
