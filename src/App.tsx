import React, {useEffect, useState} from 'react';
import {
  Award,
  Briefcase,
  ChevronDown,
  Compass,
  FileText,
  FolderGit2,
  Home,
  Map,
  Menu,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {SEED_JOURNEYS, SHARED_OPPORTUNITIES} from './data/seedJourneys';
import {
  AgentActionProposal,
  ApplicationEntry,
  CareerPathRecommendation,
  DiscoveryAssessmentResult,
  EducationStage,
  OpportunityItem,
  ProjectItem,
  ResumeData,
  RoadmapPhase,
  StudentProfile,
  WorkspaceSection,
} from './types/career';
import {queryCareerAgent} from './services/aiClient';
import {OverviewHub} from './components/OverviewHub';
import {DiscoveryView} from './components/DiscoveryView';
import {RoadmapView} from './components/RoadmapView';
import {SkillsView} from './components/SkillsView';
import {ProjectsView} from './components/ProjectsView';
import {OpportunitiesView} from './components/OpportunitiesView';
import {IdentityView} from './components/IdentityView';
import {ApplicationsView} from './components/ApplicationsView';
import {CareerAgentDrawer} from './components/CareerAgentDrawer';

const STORAGE_KEY = 'northstar_career_os_v1';

const NAV_ITEMS: {
  id: WorkspaceSection;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'overview', label: 'Career Home', icon: Home},
  {id: 'discover', label: '01. Discover Career', icon: Compass},
  {id: 'roadmap', label: '02. Career Roadmap', icon: Map},
  {id: 'skills', label: '03. Learn & Upskill', icon: Award},
  {id: 'projects', label: '04. Build & Showcase', icon: FolderGit2},
  {id: 'opportunities', label: '05. Opportunities Hub', icon: Trophy},
  {id: 'identity', label: '06. Identity & Resume', icon: FileText},
  {id: 'applications', label: '07. Internships & Jobs', icon: Briefcase},
];

const SECTION_TITLES: Record<WorkspaceSection, string> = {
  overview: 'Career Home',
  discover: 'Discover Career & Streams',
  roadmap: 'Actionable Roadmap',
  skills: 'Skills & Learning Plan',
  projects: 'Project Studio & Portfolio',
  opportunities: 'Unified Opportunities Hub',
  identity: 'Resume, LinkedIn & Mock Interview',
  applications: 'Applications & Readiness',
};

function loadInitialState(): {profiles: StudentProfile[]; activeId: string} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.profiles) && parsed.profiles.length > 0) {
        return {
          profiles: parsed.profiles,
          activeId: parsed.activeId || parsed.profiles[0].id,
        };
      }
    }
  } catch {
    // Fall back cleanly to seed journeys
  }
  return {profiles: SEED_JOURNEYS, activeId: SEED_JOURNEYS[0].id};
}

export default function App() {
  const initial = loadInitialState();
  const [profiles, setProfiles] = useState<StudentProfile[]>(initial.profiles);
  const [activeId, setActiveId] = useState<string>(initial.activeId);
  const [section, setSection] = useState<WorkspaceSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [journeySwitcherOpen, setJourneySwitcherOpen] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);
  const [agentPrefill, setAgentPrefill] = useState<string | undefined>(undefined);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState<Record<string, boolean>>({});
  const [newStudentOpen, setNewStudentOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newStage, setNewStage] = useState<EducationStage>('class10');
  const [newLocation, setNewLocation] = useState('Bengaluru, India');
  const [newConfusion, setNewConfusion] = useState(
    "I just completed Class 10. I don't know what career to choose, what to study, which skills to learn, or how hackathons and internships work."
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({profiles, activeId}));
    } catch {
      // Ignore quota issues
    }
  }, [profiles, activeId]);

  const activeProfile = profiles.find((p) => p.id === activeId) || profiles[0];

  const updateActiveProfile = (updater: (prev: StudentProfile) => StudentProfile) => {
    setProfiles((prevList) =>
      prevList.map((p) => (p.id === activeProfile.id ? updater(p) : p))
    );
  };

  const handleOpenAgent = (prefill?: string) => {
    setAgentPrefill(prefill);
    setAgentOpen(true);
  };

  const handleResetDemo = () => {
    setProfiles(SEED_JOURNEYS);
    setActiveId(SEED_JOURNEYS[0].id);
    setJourneySwitcherOpen(false);
    setSection('overview');
  };

  const handleCreateNewStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim() || 'Student Explorer';
    const stageLabels: Record<EducationStage, string> = {
      class10: 'Completed Class 10 (Choosing Stream)',
      class12: 'Class 12 / Intermediate (Choosing Degree)',
      college: 'College Undergraduate',
      graduate: 'Final Year / Graduate',
    };
    const newId = `student-${Date.now()}`;
    const blankProfile: StudentProfile = {
      id: newId,
      name: cleanName,
      avatar: '/src/assets/images/avatar_aarav_student_1796377047663.jpg',
      educationStage: newStage,
      educationLabel: stageLabels[newStage],
      location: newLocation.trim() || 'India',
      confusionPrompt: newConfusion.trim(),
      interests: ['Problem Solving', 'Technology & AI'],
      favoriteSubjects: ['Mathematics'],
      targetCareer: 'Undecided — Run Discovery',
      targetTimeline: 'Step-by-step clarity from today',
      weeklyHoursAvailable: 8,
      discoveryResult: null,
      roadmap: [],
      alternativePathways: [],
      skills: [],
      projects: [],
      opportunities: SHARED_OPPORTUNITIES.map((o) => ({...o, saved: false})),
      applications: [],
      resume: {
        headline: `${stageLabels[newStage]} | Exploring Career Paths`,
        summary: newConfusion.trim(),
        educationLine: `${stageLabels[newStage]} · ${newLocation.trim() || 'India'}`,
        achievements: [],
        githubHandle: `github.com/${cleanName.toLowerCase().replace(/\s+/g, '-')}`,
        linkedinHandle: `linkedin.com/in/${cleanName.toLowerCase().replace(/\s+/g, '-')}`,
        portfolioTagline: 'Exploring skills, projects, and real-world problems.',
      },
      weeklyPlan: [],
      agentHistory: [
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          timestamp: 'Just now',
          content: `Welcome ${cleanName}! Let's turn your confusion into a clear plan. Start by clicking "Discover My Career Paths" on this screen so I can recommend streams, skills, and starter projects tailored to you.`,
        },
      ],
    };
    setProfiles((prev) => [...prev, blankProfile]);
    setActiveId(newId);
    setNewStudentOpen(false);
    setJourneySwitcherOpen(false);
    setNewName('');
    setSection('discover');
  };

  const handleToggleWeeklyTask = (taskId: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      weeklyPlan: prev.weeklyPlan.map((t) => (t.id === taskId ? {...t, done: !t.done} : t)),
    }));
  };

  const handleGenerateWeeklyPlan = async () => {
    setPlanError(null);
    setIsGeneratingPlan(true);
    try {
      const res = await queryCareerAgent({
        profile: activeProfile,
        mode: 'weekly-plan',
      });
      if (res.weeklyTasks && res.weeklyTasks.length > 0) {
        updateActiveProfile((prev) => ({
          ...prev,
          weeklyPlan: res.weeklyTasks!.map((wt, idx) => ({
            id: `wp-${Date.now()}-${idx}`,
            dayFocus: wt.dayFocus,
            pillar:
              wt.pillar === 'Build' || wt.pillar === 'Apply' || wt.pillar === 'Explore'
                ? wt.pillar
                : 'Learn',
            task: wt.task,
            estimatedTime: wt.estimatedTime,
            done: false,
          })),
        }));
      }
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Could not refresh weekly plan.');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleToggleMilestone = (phaseId: string, milestoneId: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      roadmap: prev.roadmap.map((phase) =>
        phase.id === phaseId
          ? {
              ...phase,
              milestones: phase.milestones.map((m) =>
                m.id === milestoneId ? {...m, completed: !m.completed} : m
              ),
            }
          : phase
      ),
    }));
  };

  const handleApplyDiscovery = (
    result: DiscoveryAssessmentResult,
    meta: {
      educationStage: EducationStage;
      educationLabel: string;
      interests: string[];
      favoriteSubjects: string[];
      confusionPrompt: string;
    }
  ) => {
    updateActiveProfile((prev) => ({
      ...prev,
      educationStage: meta.educationStage,
      educationLabel: meta.educationLabel,
      interests: meta.interests,
      favoriteSubjects: meta.favoriteSubjects,
      confusionPrompt: meta.confusionPrompt,
      discoveryResult: result,
    }));
  };

  const handleSelectCareerPath = (
    path: CareerPathRecommendation,
    generatedRoadmap: RoadmapPhase[],
    alternativePathways: string[]
  ) => {
    updateActiveProfile((prev) => {
      const existingNames = new Set(prev.skills.map((s) => s.name.toLowerCase()));
      const addedSkills = path.starterSkills
        .filter((name) => !existingNames.has(name.toLowerCase()))
        .map((name, idx) => ({
          id: `sk-${Date.now()}-${idx}`,
          name,
          category: path.field,
          currentLevel: 'Not Started' as const,
          targetLevel: 'Foundation' as const,
          dailyMinutes: 30,
          hoursLogged: 0,
          resources: [],
          quizPassed: false,
        }));

      return {
        ...prev,
        targetCareer: path.title,
        roadmap: generatedRoadmap,
        alternativePathways,
        skills: [...prev.skills, ...addedSkills],
      };
    });
    setSection('roadmap');
  };

  const handleUpdateRoadmap = (
    targetCareer: string,
    weeklyHoursAvailable: number,
    roadmap: RoadmapPhase[],
    alternativePathways: string[]
  ) => {
    updateActiveProfile((prev) => ({
      ...prev,
      targetCareer,
      weeklyHoursAvailable,
      roadmap,
      alternativePathways,
    }));
  };

  const handleAddCustomMilestone = (phaseId: string, title: string, description: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      roadmap: prev.roadmap.map((phase) =>
        phase.id === phaseId
          ? {
              ...phase,
              milestones: [
                ...phase.milestones,
                {
                  id: `m-${Date.now()}`,
                  title,
                  description,
                  durationWeeks: 2,
                  completed: false,
                  category: 'project',
                },
              ],
            }
          : phase
      ),
    }));
  };

  const handleLogPractice = (skillId: string, minutes: number) => {
    updateActiveProfile((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => {
        if (s.id !== skillId) return s;
        const nextHours = s.hoursLogged + minutes / 60;
        const nextLevel =
          s.currentLevel === 'Not Started'
            ? 'Learning'
            : s.currentLevel === 'Learning' && nextHours >= 5
            ? 'Practiced'
            : s.currentLevel;
        return {...s, hoursLogged: nextHours, currentLevel: nextLevel};
      }),
    }));
  };

  const handleMarkQuizPassed = (skillId: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId ? {...s, quizPassed: true, currentLevel: 'Verified'} : s
      ),
    }));
  };

  const handleAddSkill = (name: string, category: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      skills: [
        ...prev.skills,
        {
          id: `sk-${Date.now()}`,
          name,
          category,
          currentLevel: 'Not Started',
          targetLevel: 'Foundation',
          dailyMinutes: 30,
          hoursLogged: 0,
          resources: [],
          quizPassed: false,
        },
      ],
    }));
  };

  const handleToggleProjectStep = (projectId: string, stepId: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              steps: p.steps.map((st) => (st.id === stepId ? {...st, done: !st.done} : st)),
            }
          : p
      ),
    }));
  };

  const handleUpdateProjectStatus = (projectId: string, status: ProjectItem['status']) => {
    updateActiveProfile((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? {...p, status} : p)),
    }));
  };

  const handleAddProject = (project: ProjectItem) => {
    updateActiveProfile((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
    }));
  };

  const handleToggleSaveOpportunity = (oppId: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === oppId ? {...o, saved: !o.saved} : o
      ),
    }));
  };

  const handleTrackApplication = (opp: OpportunityItem) => {
    updateActiveProfile((prev) => {
      if (prev.applications.some((a) => a.opportunityId === opp.id)) return prev;
      const appType: ApplicationEntry['type'] =
        opp.type === 'Internship'
          ? 'Internship'
          : opp.type === 'Scholarship'
          ? 'Scholarship'
          : 'Hackathon';

      return {
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === opp.id ? {...o, saved: true} : o
        ),
        applications: [
          {
            id: `app-${Date.now()}`,
            opportunityId: opp.id,
            roleTitle: opp.title,
            organization: opp.organizer,
            type: appType,
            stage: 'Saved',
            deadline: opp.deadline,
            notes: `Eligibility: ${opp.eligibility}`,
            matchSummary: `Requires: ${opp.skillsNeeded.join(', ')}`,
          },
          ...prev.applications,
        ],
      };
    });
  };

  const handleAddOpportunities = (newOpps: OpportunityItem[]) => {
    updateActiveProfile((prev) => ({
      ...prev,
      opportunities: [...newOpps, ...prev.opportunities],
    }));
  };

  const handleUpdateResume = (resume: ResumeData) => {
    updateActiveProfile((prev) => ({...prev, resume}));
  };

  const handleUpdateAppStage = (appId: string, stage: ApplicationEntry['stage']) => {
    updateActiveProfile((prev) => ({
      ...prev,
      applications: prev.applications.map((a) => (a.id === appId ? {...a, stage} : a)),
    }));
  };

  const handleAddApplication = (entry: ApplicationEntry) => {
    updateActiveProfile((prev) => ({
      ...prev,
      applications: [entry, ...prev.applications],
    }));
  };

  const handleRemoveApplication = (appId: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      applications: prev.applications.filter((a) => a.id !== appId),
    }));
  };

  const handleAppendAgentMessages = (
    userMsg: string,
    reply: string,
    proposals?: AgentActionProposal[]
  ) => {
    const nowLabel = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    updateActiveProfile((prev) => ({
      ...prev,
      agentHistory: [
        ...prev.agentHistory,
        {
          id: `u-${Date.now()}`,
          role: 'user',
          content: userMsg,
          timestamp: nowLabel,
        },
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          content: reply,
          timestamp: nowLabel,
          proposals,
        },
      ],
    }));
  };

  const handleApplyProposal = (messageId: string, proposal: AgentActionProposal) => {
    const titleStr = String(proposal.payload.title || proposal.label);
    const categoryStr = String(proposal.payload.category || 'General');

    updateActiveProfile((prev) => {
      let next = {...prev};

      if (proposal.type === 'add_skill') {
        if (!prev.skills.some((s) => s.name.toLowerCase() === titleStr.toLowerCase())) {
          next.skills = [
            ...prev.skills,
            {
              id: `sk-${Date.now()}`,
              name: titleStr,
              category: categoryStr,
              currentLevel: 'Not Started',
              targetLevel: 'Foundation',
              dailyMinutes: 30,
              hoursLogged: 0,
              resources: [],
              quizPassed: false,
            },
          ];
        }
      } else if (proposal.type === 'add_project') {
        next.projects = [
          {
            id: `proj-${Date.now()}`,
            title: titleStr,
            tagline: proposal.detail,
            problemStatement: proposal.detail,
            status: 'Idea',
            difficulty: 'Starter',
            techStack: [categoryStr || 'Python'],
            steps: [
              {id: `st-${Date.now()}-1`, label: 'Scope core feature and folder setup', done: false},
              {id: `st-${Date.now()}-2`, label: 'Build minimal working version', done: false},
              {id: `st-${Date.now()}-3`, label: 'Write README & push to GitHub', done: false},
            ],
            resumeBullet: `Built ${titleStr} to solve ${proposal.detail.toLowerCase()}.`,
          },
          ...prev.projects,
        ];
      } else if (proposal.type === 'add_milestone' && prev.roadmap.length > 0) {
        const firstPhaseId = prev.roadmap[0].id;
        next.roadmap = prev.roadmap.map((ph) =>
          ph.id === firstPhaseId
            ? {
                ...ph,
                milestones: [
                  ...ph.milestones,
                  {
                    id: `m-${Date.now()}`,
                    title: titleStr,
                    description: proposal.detail,
                    durationWeeks: 2,
                    completed: false,
                    category: 'skill',
                  },
                ],
              }
            : ph
        );
      } else {
        // Default: add to weekly plan
        next.weeklyPlan = [
          ...prev.weeklyPlan,
          {
            id: `wp-${Date.now()}`,
            dayFocus: 'This Week',
            pillar: 'Build',
            task: titleStr,
            estimatedTime: '60 mins',
            done: false,
          },
        ];
      }

      next.agentHistory = prev.agentHistory.map((m) =>
        m.id === messageId
          ? {
              ...m,
              proposals: m.proposals?.map((p) =>
                p.id === proposal.id ? {...p, applied: true} : p
              ),
            }
          : m
      );

      return next;
    });
  };

  const allMilestones = activeProfile.roadmap.flatMap((p) => p.milestones);
  const completedMilestones = allMilestones.filter((m) => m.completed).length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Student Journey Switcher */}
      <div className="p-4 border-b border-slate-200 relative">
        <button
          type="button"
          onClick={() => setJourneySwitcherOpen(!journeySwitcherOpen)}
          className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors text-left"
        >
          <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-200 shrink-0">
            {!avatarFailed[activeProfile.id] ? (
              <img
                src={activeProfile.avatar}
                alt={activeProfile.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed((prev) => ({...prev, [activeProfile.id]: true}))}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-slate-700">
                {activeProfile.name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 truncate">{activeProfile.name}</p>
            <p className="text-xs text-slate-500 truncate">{activeProfile.educationLabel}</p>
          </div>
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {journeySwitcherOpen && (
          <div className="absolute left-3 right-3 top-[74px] z-30 bg-white border border-slate-200 rounded-xl shadow-lg p-2 space-y-1">
            <p className="px-2 py-1 text-xs font-medium text-slate-500">
              Switch Live Student Journey
            </p>
            {profiles.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActiveId(p.id);
                  setJourneySwitcherOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                  p.id === activeProfile.id
                    ? 'bg-blue-50 text-blue-900'
                    : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <img
                  src={p.avatar}
                  alt={p.name}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover shrink-0 bg-slate-100"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{p.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{p.educationLabel}</p>
                </div>
              </button>
            ))}
            <div className="pt-1 mt-1 border-t border-slate-100 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setNewStudentOpen(true);
                  setJourneySwitcherOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                Start New Student Journey
              </button>
              <button
                type="button"
                onClick={handleResetDemo}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Journeys
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Career OS Sections">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Clean Progress Summary */}
      <div className="p-4 border-t border-slate-200 space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
          <span>Journey Progress</span>
          <span className="font-medium text-slate-900">
            {completedMilestones}/{allMilestones.length} steps
          </span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-200"
            style={{
              width: `${
                allMilestones.length > 0
                  ? Math.round((completedMilestones / allMilestones.length) * 100)
                  : 0
              }%`,
            }}
          />
        </div>
        <p className="text-xs text-slate-500 truncate">Goal: {activeProfile.targetCareer}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar (Clean 3-Zone Contract) */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation"
            className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              setSection('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            Northstar
          </a>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setSection('discover')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              section === 'discover' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            Discover
          </button>
          <button
            type="button"
            onClick={() => setSection('roadmap')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              section === 'roadmap' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            Roadmap
          </button>
          <button
            type="button"
            onClick={() => setSection('projects')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              section === 'projects' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            Projects
          </button>
          <button
            type="button"
            onClick={() => setSection('opportunities')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              section === 'opportunities' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            Opportunities
          </button>
          <button
            type="button"
            onClick={() => setSection('applications')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              section === 'applications' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            Internships
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => handleOpenAgent()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Career Agent
          </button>
        </div>
      </header>

      {/* Workspace Body */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-[260px] shrink-0">{sidebarContent}</aside>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="w-[260px] h-full">{sidebarContent}</div>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 bg-slate-900/30"
            />
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1200px] mx-auto w-full">
          <div className="mb-6 flex items-center justify-between gap-4">
            <p className="text-xs font-medium text-slate-500">
              Northstar / {SECTION_TITLES[section]}
            </p>
            <p className="text-xs text-slate-500 hidden sm:block">
              Active Student: {activeProfile.name}
            </p>
          </div>

          {section === 'overview' && (
            <OverviewHub
              profile={activeProfile}
              onNavigate={setSection}
              onToggleWeeklyTask={handleToggleWeeklyTask}
              onToggleMilestone={handleToggleMilestone}
              onGenerateWeeklyPlan={handleGenerateWeeklyPlan}
              isGeneratingPlan={isGeneratingPlan}
              planError={planError}
              onOpenAgent={handleOpenAgent}
            />
          )}

          {section === 'discover' && (
            <DiscoveryView
              profile={activeProfile}
              onApplyDiscovery={handleApplyDiscovery}
              onSelectCareerPath={handleSelectCareerPath}
            />
          )}

          {section === 'roadmap' && (
            <RoadmapView
              profile={activeProfile}
              onToggleMilestone={handleToggleMilestone}
              onUpdateRoadmap={handleUpdateRoadmap}
              onAddCustomMilestone={handleAddCustomMilestone}
            />
          )}

          {section === 'skills' && (
            <SkillsView
              profile={activeProfile}
              onLogPractice={handleLogPractice}
              onMarkQuizPassed={handleMarkQuizPassed}
              onAddSkill={handleAddSkill}
            />
          )}

          {section === 'projects' && (
            <ProjectsView
              profile={activeProfile}
              onToggleProjectStep={handleToggleProjectStep}
              onUpdateProjectStatus={handleUpdateProjectStatus}
              onAddProject={handleAddProject}
            />
          )}

          {section === 'opportunities' && (
            <OpportunitiesView
              profile={activeProfile}
              onToggleSaveOpportunity={handleToggleSaveOpportunity}
              onTrackApplication={handleTrackApplication}
              onAddOpportunities={handleAddOpportunities}
            />
          )}

          {section === 'identity' && (
            <IdentityView profile={activeProfile} onUpdateResume={handleUpdateResume} />
          )}

          {section === 'applications' && (
            <ApplicationsView
              profile={activeProfile}
              onUpdateStage={handleUpdateAppStage}
              onAddApplication={handleAddApplication}
              onRemoveApplication={handleRemoveApplication}
              onNavigate={setSection}
            />
          )}
        </main>
      </div>

      {/* Global Personal AI Career Agent Slide-over */}
      <CareerAgentDrawer
        isOpen={agentOpen}
        onClose={() => setAgentOpen(false)}
        profile={activeProfile}
        initialPrompt={agentPrefill}
        onAppendAgentMessages={handleAppendAgentMessages}
        onApplyProposal={handleApplyProposal}
      />

      {/* New Student Onboarding Modal */}
      {newStudentOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-medium text-blue-600">Live Demo Onboarding</p>
                <h2 className="text-lg font-semibold text-slate-900">Start a New Student Journey</h2>
              </div>
              <button
                type="button"
                onClick={() => setNewStudentOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateNewStudent} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Student Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Ananya Rao"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    City / Location
                  </label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Education Stage
                </label>
                <select
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value as EducationStage)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="class10">Just Completed Class 10 (Choosing Stream)</option>
                  <option value="class12">Class 12 / Intermediate (Choosing Degree)</option>
                  <option value="college">College Undergraduate</option>
                  <option value="graduate">Final Year / Graduate</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  What is your main career question?
                </label>
                <textarea
                  rows={3}
                  value={newConfusion}
                  onChange={(e) => setNewConfusion(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewStudentOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                >
                  Create Profile & Begin Discovery
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
