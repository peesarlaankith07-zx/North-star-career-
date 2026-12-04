import {
  AgentActionProposal,
  DiscoveryAssessmentResult,
  EducationStage,
  InterviewTurn,
  QuizQuestion,
  RoadmapPhase,
  StudentProfile,
  WeeklyPlanTask,
} from '../types/career';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || `Request failed (${response.status})`);
  }
  return payload as T;
}

export async function runCareerDiscovery(params: {
  educationStage: EducationStage;
  interests: string[];
  favoriteSubjects: string[];
  workStyle: string;
  confusionPrompt: string;
}): Promise<DiscoveryAssessmentResult> {
  return postJson<DiscoveryAssessmentResult>('/api/ai/discover', params);
}

export async function generateCareerRoadmap(params: {
  educationStage: EducationStage;
  targetCareer: string;
  currentSkills: string[];
  weeklyHoursAvailable: number;
}): Promise<{roadmap: RoadmapPhase[]; alternativePathways: string[]}> {
  const raw = await postJson<{
    roadmap: Array<
      Omit<RoadmapPhase, 'milestones'> & {
        milestones: Array<Omit<RoadmapPhase['milestones'][number], 'completed'>>;
      }
    >;
    alternativePathways: string[];
  }>('/api/ai/roadmap', params);

  return {
    alternativePathways: raw.alternativePathways || [],
    roadmap: (raw.roadmap || []).map((phase) => ({
      ...phase,
      milestones: (phase.milestones || []).map((m) => ({
        ...m,
        completed: false,
      })),
    })),
  };
}

export async function generateSkillQuiz(params: {
  skillName: string;
  educationStage: EducationStage;
  targetCareer: string;
}): Promise<{questions: QuizQuestion[]}> {
  return postJson<{questions: QuizQuestion[]}>('/api/ai/skill-quiz', params);
}

export async function generateProjectSpec(params: {
  educationStage: EducationStage;
  targetCareer: string;
  currentSkills: string[];
  interestTheme: string;
}): Promise<{
  title: string;
  tagline: string;
  problemStatement: string;
  difficulty: 'Starter' | 'Intermediate' | 'Capstone';
  techStack: string[];
  steps: string[];
  resumeBullet: string;
  readmeDraft: string;
}> {
  return postJson('/api/ai/project-spec', params);
}

export async function tailorResumeForOpportunity(params: {
  profileSummary: {
    name: string;
    educationLabel: string;
    targetCareer: string;
    skills: string[];
    projects: {title: string; resumeBullet: string; techStack: string[]}[];
    achievements: string[];
  };
  targetOpportunity: string;
}): Promise<{
  tailoredSummary: string;
  linkedinHeadline: string;
  optimizedBullets: string[];
  gapsToClose: string[];
  readinessAdvice: string;
}> {
  return postJson('/api/ai/resume-tailor', params);
}

export async function runMockInterviewTurn(params: {
  targetRole: string;
  educationStage: EducationStage;
  history: InterviewTurn[];
  latestAnswer?: string;
  start?: boolean;
}): Promise<{
  nextQuestion: string;
  feedback?: {
    strength: string;
    improvement: string;
    sampleUpgrade: string;
  };
}> {
  return postJson('/api/ai/mock-interview', params);
}

export async function queryCareerAgent(params: {
  profile: StudentProfile;
  message?: string;
  mode: 'chat' | 'weekly-plan';
}): Promise<{
  reply: string;
  weeklyTasks?: Omit<WeeklyPlanTask, 'id' | 'done'>[];
  proposedActions?: AgentActionProposal[];
}> {
  const {profile, message, mode} = params;
  const studentContext = {
    name: profile.name,
    educationStage: profile.educationStage,
    educationLabel: profile.educationLabel,
    targetCareer: profile.targetCareer,
    weeklyHoursAvailable: profile.weeklyHoursAvailable,
    completedMilestones: profile.roadmap.flatMap((p) =>
      p.milestones.filter((m) => m.completed).map((m) => m.title)
    ),
    nextPendingMilestones: profile.roadmap
      .flatMap((p) => p.milestones.filter((m) => !m.completed).map((m) => m.title))
      .slice(0, 4),
    skills: profile.skills.map((s) => `${s.name} (${s.currentLevel})`),
    projects: profile.projects.map((p) => `${p.title} (${p.status})`),
    savedOpportunities: profile.opportunities.filter((o) => o.saved).map((o) => `${o.title} (Due ${o.deadline})`),
    applications: profile.applications.map((a) => `${a.roleTitle} at ${a.organization} [${a.stage}]`),
  };

  const raw = await postJson<{
    reply: string;
    weeklyTasks?: Omit<WeeklyPlanTask, 'id' | 'done'>[];
    proposedActions?: Array<{
      id: string;
      type: AgentActionProposal['type'];
      label: string;
      detail: string;
      titleValue: string;
      categoryValue: string;
    }>;
  }>('/api/ai/agent', {studentContext, message, mode});

  return {
    reply: raw.reply,
    weeklyTasks: raw.weeklyTasks,
    proposedActions: (raw.proposedActions || []).map((a) => ({
      id: a.id || `act-${Math.random().toString(36).slice(2, 8)}`,
      type: a.type,
      label: a.label,
      detail: a.detail,
      payload: {
        title: a.titleValue,
        category: a.categoryValue,
      },
      applied: false,
    })),
  };
}

export async function discoverMoreOpportunities(params: {
  educationStage: EducationStage;
  targetCareer: string;
  skills: string[];
  focusType: string;
}): Promise<{
  opportunities: Array<{
    title: string;
    organizer: string;
    type: 'Hackathon' | 'Internship' | 'Scholarship' | 'Competition' | 'Workshop';
    mode: 'Remote' | 'Hybrid' | 'In-Person';
    location: string;
    daysLeft: number;
    eligibility: string;
    skillsNeeded: string[];
    stipendOrPrize: string;
    description: string;
  }>;
}> {
  return postJson('/api/ai/opportunities', params);
}

