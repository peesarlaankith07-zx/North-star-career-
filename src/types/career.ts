export type EducationStage = 'class10' | 'class12' | 'college' | 'graduate';

export type WorkspaceSection =
  | 'overview'
  | 'discover'
  | 'roadmap'
  | 'skills'
  | 'projects'
  | 'opportunities'
  | 'identity'
  | 'applications';

export interface CareerPathRecommendation {
  id: string;
  title: string;
  field: string;
  fitSummary: string;
  dayInLife: string;
  recommendedStreamOrDegree: string;
  entryRoles: string[];
  growthOutlook: string;
  starterSkills: string[];
  starterProjects: string[];
}

export interface DiscoveryAssessmentResult {
  diagnosis: string;
  recommendedStreamsOrDegrees: {
    name: string;
    suitability: string;
    subjectsOrFocus: string;
  }[];
  careerPaths: CareerPathRecommendation[];
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  description: string;
  durationWeeks: number;
  completed: boolean;
  category: 'academic' | 'skill' | 'project' | 'opportunity' | 'career';
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: string;
  title: string;
  timeframe: string;
  summary: string;
  milestones: RoadmapMilestone[];
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  currentLevel: 'Not Started' | 'Learning' | 'Practiced' | 'Verified';
  targetLevel: 'Foundation' | 'Intermediate' | 'Job-Ready';
  dailyMinutes: number;
  hoursLogged: number;
  resources: {
    title: string;
    provider: string;
    type: 'Course' | 'Docs' | 'Practice';
    url: string;
  }[];
  quizPassed: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  problemStatement: string;
  status: 'Idea' | 'In Progress' | 'Shipped';
  difficulty: 'Starter' | 'Intermediate' | 'Capstone';
  techStack: string[];
  steps: {
    id: string;
    label: string;
    done: boolean;
  }[];
  githubUrl?: string;
  resumeBullet: string;
  readmeDraft?: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  type: 'Hackathon' | 'Internship' | 'Scholarship' | 'Competition' | 'Workshop';
  mode: 'Remote' | 'Hybrid' | 'In-Person';
  location: string;
  deadline: string;
  daysLeft: number;
  eligibility: string;
  eligibleStages: EducationStage[];
  skillsNeeded: string[];
  stipendOrPrize: string;
  description: string;
  applyUrl: string;
  saved: boolean;
}

export interface ApplicationEntry {
  id: string;
  opportunityId?: string;
  roleTitle: string;
  organization: string;
  type: 'Internship' | 'Hackathon' | 'Scholarship' | 'Job';
  stage: 'Saved' | 'Preparing' | 'Applied' | 'Interview' | 'Offer';
  deadline: string;
  notes: string;
  matchSummary: string;
}

export interface ResumeData {
  headline: string;
  summary: string;
  educationLine: string;
  achievements: string[];
  githubHandle: string;
  linkedinHandle: string;
  portfolioTagline: string;
}

export interface WeeklyPlanTask {
  id: string;
  dayFocus: string;
  pillar: 'Learn' | 'Build' | 'Apply' | 'Explore';
  task: string;
  estimatedTime: string;
  done: boolean;
}

export interface AgentActionProposal {
  id: string;
  type: 'add_milestone' | 'add_project' | 'add_skill' | 'save_opportunity' | 'add_weekly_task';
  label: string;
  detail: string;
  payload: Record<string, string | string[] | number>;
  applied?: boolean;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  proposals?: AgentActionProposal[];
}

export interface StudentProfile {
  id: string;
  name: string;
  avatar: string;
  educationStage: EducationStage;
  educationLabel: string;
  location: string;
  confusionPrompt: string;
  interests: string[];
  favoriteSubjects: string[];
  targetCareer: string;
  targetTimeline: string;
  weeklyHoursAvailable: number;
  discoveryResult: DiscoveryAssessmentResult | null;
  roadmap: RoadmapPhase[];
  alternativePathways: string[];
  skills: SkillItem[];
  projects: ProjectItem[];
  opportunities: OpportunityItem[];
  applications: ApplicationEntry[];
  resume: ResumeData;
  weeklyPlan: WeeklyPlanTask[];
  agentHistory: AgentMessage[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface InterviewTurn {
  role: 'interviewer' | 'candidate';
  text: string;
  feedback?: {
    strength: string;
    improvement: string;
    sampleUpgrade: string;
  };
}
