<div align="center">

# ReachFoundry

**Zero-API-Key Semantic Cold-Emailing & Indian Startup Founder Matching Engine**

[![Live Demo](https://img.shields.io/badge/Live_Demo-founder--scout--india.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://founder-scout-india.vercel.app)
[![React 19](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Transformers.js](https://img.shields.io/badge/AI-MiniLM--L6--v2_(Browser)-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black)](https://huggingface.co/docs/transformers.js)
[![Zero API Keys](https://img.shields.io/badge/API_Keys-Zero_Required-6366F1?style=for-the-badge)](#architecture--frugality)

**[Launch Live App](https://founder-scout-india.vercel.app)** · **[Explore Features](#core-capabilities)** · **[Architecture](#architecture--frugality)** · **[Quick Start](#local-setup--development)**

</div>

---

## Overview

**ReachFoundry** is a client-side AI outreach and founder-discovery engine modeled on `mpped.com` and built specifically for engineers and builders targeting **Indian startup founders**. 

Instead of relying on expensive enrichment APIs or cloud LLMs that hallucinate claims and leak secrets, ReachFoundry runs **100% in the browser**—extracting structured facts from your resume, computing semantic vector similarity against a curated database of **40 real Indian startups**, explaining *why* each founder is a strong match, and drafting concise, fact-grounded cold emails inside a **Sandbox Safe-Mode** pipeline.

> **Live Deployment:** [https://founder-scout-india.vercel.app](https://founder-scout-india.vercel.app)

---

## End-to-End Workflow

```text
[ 1. CV / Bio Input ] ──▶ [ 2. Semantic Ranking ] ──▶ [ 3. Email Inspector ] ──▶ [ 4. Safe-Mode Studio ] ──▶ [ 5. CRM Tracker ]
  PDF / Text / Sample       MiniLM-L6-v2 + TF-IDF        Pattern + MX / SMTP       3 Fact-Grounded Angles       localStorage Pipeline
