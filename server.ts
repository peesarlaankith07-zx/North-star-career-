import express from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import dotenv from 'dotenv';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';
import {createServer as createViteServer} from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.'
    ) as Error & {statusCode?: number};
    err.statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleGeminiError(res: express.Response, error: unknown) {
  console.error('Gemini API Error:', error);
  const errObj = error as {status?: number; statusCode?: number; message?: string};
  const status = errObj?.statusCode || errObj?.status || 500;
  const rawMessage = errObj?.message || 'Unexpected error calling Gemini AI.';

  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return res.status(403).json({
      error:
        'Gemini API key permission or validation error. Please verify your key in Settings > Secrets.',
    });
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return res.status(429).json({
      error: 'AI quota limit reached. Please wait a moment and try again.',
    });
  }

  return res.status(status >= 400 && status < 600 ? status : 500).json({
    error: rawMessage,
  });
}

function parseJsonSafe<T>(text: string | undefined, fallbackMsg: string): T {
  if (!text) {
    throw new Error(fallbackMsg);
  }
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '2mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  // 1. Career Discovery & Stream/Degree Assessment
  app.post('/api/ai/discover', async (req, res) => {
    try {
      const {educationStage, interests, favoriteSubjects, workStyle, confusionPrompt} = req.body;
      const ai = getAiClient();

      const prompt = `A student is asking for personalized career discovery guidance.
Education Stage: ${educationStage}
Interests: ${(interests || []).join(', ') || 'Not specified'}
Favorite Subjects: ${(favoriteSubjects || []).join(', ') || 'Not specified'}
Preferred Work Style: ${workStyle || 'Balanced building and problem solving'}
Student's own words / confusion: "${confusionPrompt || 'I do not know what career to choose or where to start.'}"

Provide deeply practical, encouraging, and concrete guidance tailored specifically to their education stage (for example: if Class 10, give exact Class 11-12 stream & subject combinations like PCM + CS, Commerce + Applied Math, Humanities + Design; if Class 12, give exact undergraduate degree pathways; if College, give specialization and target role tracks). Include emerging fields alongside classic ones.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            'You are Northstar, an insightful, practical student career advisor. Give concrete, non-generic advice tailored to Indian and global education pathways. Never use fluff or clichés.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              diagnosis: {
                type: Type.STRING,
                description: '2-3 sentence empathetic diagnosis connecting their interests to real clarity.',
              },
              recommendedStreamsOrDegrees: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: {type: Type.STRING},
                    suitability: {type: Type.STRING},
                    subjectsOrFocus: {type: Type.STRING},
                  },
                  required: ['name', 'suitability', 'subjectsOrFocus'],
                },
              },
              careerPaths: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: {type: Type.STRING},
                    title: {type: Type.STRING},
                    field: {type: Type.STRING},
                    fitSummary: {type: Type.STRING},
                    dayInLife: {type: Type.STRING},
                    recommendedStreamOrDegree: {type: Type.STRING},
                    entryRoles: {type: Type.ARRAY, items: {type: Type.STRING}},
                    growthOutlook: {type: Type.STRING},
                    starterSkills: {type: Type.ARRAY, items: {type: Type.STRING}},
                    starterProjects: {type: Type.ARRAY, items: {type: Type.STRING}},
                  },
                  required: [
                    'id',
                    'title',
                    'field',
                    'fitSummary',
                    'dayInLife',
                    'recommendedStreamOrDegree',
                    'entryRoles',
                    'growthOutlook',
                    'starterSkills',
                    'starterProjects',
                  ],
                },
              },
            },
            required: ['diagnosis', 'recommendedStreamsOrDegrees', 'careerPaths'],
          },
        },
      });

      const data = parseJsonSafe(response.text, 'Failed to generate career discovery plan.');
      res.json(data);
    } catch (error) {
      handleGeminiError(res, error);
    }
  });

  // 2. Personalized Career Roadmap Generator
  app.post('/api/ai/roadmap', async (req, res) => {
    try {
      const {educationStage, targetCareer, currentSkills, weeklyHoursAvailable} = req.body;
      const ai = getAiClient();

      const prompt = `Create a realistic, step-by-step 4-phase career roadmap for this student:
Current Education Stage: ${educationStage}
Target Career Goal: ${targetCareer}
Current Skills: ${(currentSkills || []).join(', ') || 'Beginner / starting from scratch'}
Weekly Study Hours Available: ${weeklyHoursAvailable || 8} hours/week

Each phase must have 3 concrete, actionable milestones appropriate for their education stage (if Class 10, start from Class 11-12 subject choices & first coding/design foundations all the way to internships; if College, focus on core engineering/portfolio, hackathons, open source, and internship readiness). Also include 3 alternative pathways if they want to pivot later.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a pragmatic career architect. Output concrete, sequenced milestones with realistic durations in weeks.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              roadmap: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: {type: Type.STRING},
                    phaseNumber: {type: Type.STRING},
                    title: {type: Type.STRING},
                    timeframe: {type: Type.STRING},
                    summary: {type: Type.STRING},
                    milestones: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: {type: Type.STRING},
                          title: {type: Type.STRING},
                          description: {type: Type.STRING},
                          durationWeeks: {type: Type.INTEGER},
                          category: {type: Type.STRING},
                        },
                        required: ['id', 'title', 'description', 'durationWeeks', 'category'],
                      },
                    },
                  },
                  required: ['id', 'phaseNumber', 'title', 'timeframe', 'summary', 'milestones'],
                },
              },
              alternativePathways: {
                type: Type.ARRAY,
                items: {type: Type.STRING},
              },
            },
            required: ['roadmap', 'alternativePathways'],
          },
        },
      });

      const data = parseJsonSafe(response.text, 'Failed to generate roadmap.');
      res.json(data);
    } catch (error) {
      handleGeminiError(res, error);
    }
  });

  // 3. Interactive Skill Assessment / Micro-Quiz Generator
  app.post('/api/ai/skill-quiz', async (req, res) => {
    try {
      const {skillName, educationStage, targetCareer} = req.body;
      const ai = getAiClient();

      const prompt = `Generate a 3-question practical skill check quiz for "${skillName}".
Student stage: ${educationStage}
Target career: ${targetCareer}
Make questions scenario-based and clear (not trivia). Each question must have 4 options, 1 correctIndex (0-3), and a concise explanation.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: {type: Type.STRING},
                    options: {type: Type.ARRAY, items: {type: Type.STRING}},
                    correctIndex: {type: Type.INTEGER},
                    explanation: {type: Type.STRING},
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const data = parseJsonSafe(response.text, 'Failed to generate skill assessment.');
      res.json(data);
    } catch (error) {
      handleGeminiError(res, error);
    }
  });

  // 4. Tailored Project Spec & README Generator
  app.post('/api/ai/project-spec', async (req, res) => {
    try {
      const {educationStage, targetCareer, currentSkills, interestTheme} = req.body;
      const ai = getAiClient();

      const prompt = `Design 1 original, portfolio-worthy buildable project for this student:
Education Stage: ${educationStage}
Target Career: ${targetCareer}
Known Skills: ${(currentSkills || []).join(', ') || 'Beginner'}
Theme / Interest: ${interestTheme || 'Real-world student utility or local community problem'}

Return a concrete project specification with 4 step-by-step build milestones, a strong resume bullet point, and a clean GitHub README markdown draft.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {type: Type.STRING},
              tagline: {type: Type.STRING},
              problemStatement: {type: Type.STRING},
              difficulty: {type: Type.STRING},
              techStack: {type: Type.ARRAY, items: {type: Type.STRING}},
              steps: {type: Type.ARRAY, items: {type: Type.STRING}},
              resumeBullet: {type: Type.STRING},
              readmeDraft: {type: Type.STRING},
            },
            required: [
              'title',
              'tagline',
              'problemStatement',
              'difficulty',
              'techStack',
              'steps',
              'resumeBullet',
              'readmeDraft',
            ],
          },
        },
      });

      const data = parseJsonSafe(response.text, 'Failed to generate project spec.');
      res.json(data);
    } catch (error) {
      handleGeminiError(res, error);
    }
  });

  // 5. Resume & Opportunity Tailor
  app.post('/api/ai/resume-tailor', async (req, res) => {
    try {
      const {profileSummary, targetOpportunity} = req.body;
      const ai = getAiClient();

      const prompt = `Analyze this student's current profile and tailor their professional positioning for the target opportunity.
Student Profile & Projects: ${JSON.stringify(profileSummary)}
Target Role / Opportunity: ${targetOpportunity}

Provide:
1. An upgraded 2-sentence professional summary tailored to this role.
2. Tailored LinkedIn headline.
3. 3 optimized impact-oriented bullet points based on their actual projects/skills (never invent fake experience).
4. Top 3 skill or proof gaps they should address before applying.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tailoredSummary: {type: Type.STRING},
              linkedinHeadline: {type: Type.STRING},
              optimizedBullets: {type: Type.ARRAY, items: {type: Type.STRING}},
              gapsToClose: {type: Type.ARRAY, items: {type: Type.STRING}},
              readinessAdvice: {type: Type.STRING},
            },
            required: [
              'tailoredSummary',
              'linkedinHeadline',
              'optimizedBullets',
              'gapsToClose',
              'readinessAdvice',
            ],
          },
        },
      });

      const data = parseJsonSafe(response.text, 'Failed to tailor resume.');
      res.json(data);
    } catch (error) {
      handleGeminiError(res, error);
    }
  });

  // 6. Interactive Mock Interviewer
  app.post('/api/ai/mock-interview', async (req, res) => {
    try {
      const {targetRole, educationStage, history, latestAnswer, start} = req.body;
      const ai = getAiClient();

      const prompt = start
        ? `Start a friendly, realistic mock interview for a ${educationStage} student aiming for "${targetRole}". Ask the very first warm-up + technical/problem-solving question (concise, 2-3 sentences).`
        : `Continue this mock interview for "${targetRole}" (${educationStage} student).
Conversation history: ${JSON.stringify(history || [])}
Candidate's latest answer: "${latestAnswer}"

Evaluate their answer honestly and encouragingly (1 specific strength, 1 concrete improvement tip, 1 sample stronger phrasing), and ask the next logical follow-up interview question.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nextQuestion: {type: Type.STRING},
              feedback: {
                type: Type.OBJECT,
                properties: {
                  strength: {type: Type.STRING},
                  improvement: {type: Type.STRING},
                  sampleUpgrade: {type: Type.STRING},
                },
                required: ['strength', 'improvement', 'sampleUpgrade'],
              },
            },
            required: ['nextQuestion'],
          },
        },
      });

      const data = parseJsonSafe(response.text, 'Failed to process mock interview turn.');
      res.json(data);
    } catch (error) {
      handleGeminiError(res, error);
    }
  });

  // 7. Personal AI Career Agent (Connected across the entire OS)
  app.post('/api/ai/agent', async (req, res) => {
    try {
      const {studentContext, message, mode} = req.body;
      const ai = getAiClient();

      const systemInstruction = `You are Northstar, the student's personal AI Career Agent inside their Career OS.
You have full visibility into their current education stage, target career, roadmap progress, skills, projects, saved opportunities, and applications.
Always give concrete, personal, step-by-step guidance grounded in their actual state.
When useful, propose 1 to 3 structured OS actions the student can click to apply directly (such as adding a weekly task, adding a starter project, or adding a skill to track). Keep the student in full control.`;

      const prompt =
        mode === 'weekly-plan'
          ? `Generate a realistic, motivating 4-item Weekly Action Plan for this student based on their current Career OS state:
${JSON.stringify(studentContext)}
Balance learning, building, and opportunity discovery within their ${studentContext.weeklyHoursAvailable || 8} hours/week.`
          : `Student Career OS State:
${JSON.stringify(studentContext)}

Student message: "${message}"

Respond personally, reference their real stage and progress, and optionally propose 1-2 concrete actions they can add to their Career OS.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {type: Type.STRING},
              weeklyTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayFocus: {type: Type.STRING},
                    pillar: {type: Type.STRING},
                    task: {type: Type.STRING},
                    estimatedTime: {type: Type.STRING},
                  },
                  required: ['dayFocus', 'pillar', 'task', 'estimatedTime'],
                },
              },
              proposedActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: {type: Type.STRING},
                    type: {type: Type.STRING},
                    label: {type: Type.STRING},
                    detail: {type: Type.STRING},
                    titleValue: {type: Type.STRING},
                    categoryValue: {type: Type.STRING},
                  },
                  required: ['id', 'type', 'label', 'detail', 'titleValue', 'categoryValue'],
                },
              },
            },
            required: ['reply'],
          },
        },
      });

      const data = parseJsonSafe(response.text, 'Failed to get response from Career Agent.');
      res.json(data);
    } catch (error) {
      handleGeminiError(res, error);
    }
  });

  // 8. Dynamic AI Opportunity Discovery
  app.post('/api/ai/opportunities', async (req, res) => {
    try {
      const {educationStage, targetCareer, skills, focusType} = req.body;
      const ai = getAiClient();

      const prompt = `Suggest 3 realistic, concrete opportunities (${focusType || 'Hackathons, Internships, Scholarships, or Open-Source Programs'}) suited for a student at stage "${educationStage}" pursuing "${targetCareer}".
Current skills: ${(skills || []).join(', ') || 'Beginner'}
Include realistic eligibility criteria, mode (Remote/Hybrid/In-Person), skills needed, and why it helps them build proof of work.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              opportunities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: {type: Type.STRING},
                    organizer: {type: Type.STRING},
                    type: {type: Type.STRING},
                    mode: {type: Type.STRING},
                    location: {type: Type.STRING},
                    daysLeft: {type: Type.INTEGER},
                    eligibility: {type: Type.STRING},
                    skillsNeeded: {type: Type.ARRAY, items: {type: Type.STRING}},
                    stipendOrPrize: {type: Type.STRING},
                    description: {type: Type.STRING},
                  },
                  required: [
                    'title',
                    'organizer',
                    'type',
                    'mode',
                    'location',
                    'daysLeft',
                    'eligibility',
                    'skillsNeeded',
                    'stipendOrPrize',
                    'description',
                  ],
                },
              },
            },
            required: ['opportunities'],
          },
        },
      });

      const data = parseJsonSafe(response.text, 'Failed to discover opportunities.');
      res.json(data);
    } catch (error) {
      handleGeminiError(res, error);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Northstar Career OS running at http://localhost:${PORT}`);
  });
}

startServer();
