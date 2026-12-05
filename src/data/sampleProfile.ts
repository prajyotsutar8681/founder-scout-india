import type { CandidateProfile } from "@/types";
import { extractFacts, extractName } from "@/services/factExtractor";

export const SAMPLE_RESUME = `Aarav Mehta
Full-Stack & AI Engineer | Pune, India
aarav.mehta@example.com | github.com/aarav-builds

EDUCATION
B.Tech in Computer Science & Engineering, Pune Institute of Computer Technology (2022 - 2026), CGPA 8.7

EXPERIENCE
Full-Stack Engineering Intern at Nimbus Labs (Jun 2025 - Sep 2025)
- Shipped a React + TypeScript dashboard and FastAPI services backed by PostgreSQL for 3,000+ weekly users
AI Engineering Intern at CareScan Health (Dec 2024 - Feb 2025)
- Built a PyTorch medical imaging pipeline that flags chest X-ray anomalies with 91% recall

PROJECTS
- Built InterviewPilot, an AI interview coach using LLM agents, RAG and FastAPI, used by 1,200+ students
- Developed MediLens, a medical imaging triage app with React, Python and computer vision models
- Shipped DevDock, an open source developer tool CLI for scaffolding FastAPI + PostgreSQL services
- Created a real-time collaborative notes app with Next.js, WebSockets and Docker

SKILLS
React, TypeScript, JavaScript, Next.js, Node.js, Python, FastAPI, PostgreSQL, Docker, AWS, PyTorch, LangChain, LLM, RAG, AI Agents, Machine Learning, Computer Vision, Git, REST APIs

ACHIEVEMENTS
- Smart India Hackathon 2024 finalist; winner of 2 college hackathons
- Open source contributor to developer tools; writes about building AI agents`;

export const SAMPLE_PROFILE: CandidateProfile = {
  name: extractName(SAMPLE_RESUME) || "Aarav Mehta",
  rawText: SAMPLE_RESUME,
  targetRole: "Founding Engineer / Full-Stack Intern",
  stagePreference: "All",
  hook: "Shipped 4 full-stack AI apps used by real users",
  facts: extractFacts(SAMPLE_RESUME),
};

export const EMPTY_PROFILE: CandidateProfile = {
  name: "",
  rawText: "",
  targetRole: "Founding Engineer / Full-Stack Intern",
  stagePreference: "All",
  hook: "",
  facts: { education: [], companies: [], skills: [], domains: [], projects: [] },
};
