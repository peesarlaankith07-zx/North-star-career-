# Northstar — AI-Powered Career OS

**From career confusion to career clarity.**

Northstar is an interconnected personal AI career companion designed for students from Class 10 and Class 12 through college and early internships. Instead of scattered job boards, generic chatbots, or isolated resume builders, Northstar keeps a single living student profile synchronized across discovery, roadmaps, upskilling, project building, hackathons, resumes, and internship applications.

## Core Career OS Modules

1. **Discover Career & Streams**: AI-powered interest and aptitude intake recommending Class 11–12 streams, undergraduate degrees, and matched career paths with starter skills and projects.
2. **Actionable Career Roadmap**: 4-phase milestone timeline (`Academic & Foundation` → `Core Skills` → `Projects & Hackathons` → `Internships & Job Readiness`) with interactive checkoffs, custom steps, and alternative pathways.
3. **Learn & Upskill**: Skill-gap matrix, study-hour logging, curated resources, and interactive 3-question AI scenario quizzes that verify skills.
4. **Build & Showcase**: AI project specification generator, build checklists, GitHub README markdown drafts, open-source starter issues, and resume bullet export.
5. **Unified Opportunities Hub**: Filterable discovery for hackathons, internships, scholarships, competitions, and workshops with stage eligibility, skill match counts, and AI-powered opportunity search.
6. **Professional Identity Studio**: Live CV editor synced with projects and skills, AI resume tailoring for specific roles, personal portfolio HTML exporter, and an interactive AI mock interviewer with answer-by-answer feedback.
7. **Internships & Applications Tracker**: Proof-of-work readiness metrics and pipeline stage tracking (`Saved` → `Preparing` → `Applied` → `Interview` → `Offer`).
8. **Personal AI Career Agent**: Context-aware companion drawer and weekly action planner that reads the student's live OS state and proposes 1-click actions while keeping the student in control.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express (`server.ts`)
- **AI**: Google Gemini (`gemini-4-hydrogen`) via `@google/genai` server-side SDK with structured JSON schemas (`responseSchema`)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set `GEMINI_API_KEY` in your environment (or AI Studio Secrets panel).
3. Start the full-stack development server on port 3000:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```
