# 🌌 AI Knowledge Galaxy

> A futuristic AI-powered EdTech platform that transforms educational content into an interactive 3D galaxy of knowledge.

![Tech Stack](https://img.shields.io/badge/Gemini-2.0_Flash-00E5FF?style=flat-square) ![React](https://img.shields.io/badge/React-18-00FFB2?style=flat-square) ![Three.js](https://img.shields.io/badge/Three.js-3D_Galaxy-FF4FD8?style=flat-square) ![Flask](https://img.shields.io/badge/Flask-Python-FF9F43?style=flat-square) ![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-00E5FF?style=flat-square)

## ✨ Features

| Feature | Description |
|---|---|
| 🪐 **Knowledge Galaxy** | Upload PDFs → AI extracts concepts → 3D interactive galaxy |
| 🔍 **Planet Explorer** | Click any planet to get AI explanations, examples, and resources |
| 🗺️ **Learning Path** | AI-generated prerequisite-ordered learning sequence |
| 💬 **AI Galaxy Chat** | RAG-powered chat — answers only from your material |
| 📚 **Resource Finder** | Gemini recommends YouTube, courses, articles per concept |
| 🧠 **Smart Quizzes** | MCQ / Short Answer / Viva at Easy / Medium / Hard levels |
| 🚨 **Misconception Hunter** | Detects exactly what you misunderstood and why |
| 📊 **Progress Tracker** | Planet colors reflect mastery — green/yellow/red/grey |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- Supabase project
- Gemini API key

---

### 1. Database Setup (Supabase)

1. Go to your [Supabase project](https://app.supabase.com)
2. Open **SQL Editor**
3. Run the full contents of `supabase/schema.sql`
4. Enable the `vector` extension: Settings → Database → Extensions → enable `vector`
5. Copy your **Anon Key** from Settings → API

---

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
.\venv\Scripts\activate
# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
# Edit .env and fill in:
# SUPABASE_SERVICE_KEY = your service role key
# SUPABASE_ANON_KEY = your anon key

# Run backend
python main.py
```

Backend runs at: `http://localhost:5000`

---

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies (already done if you ran setup)
npm install

# Configure environment
# Edit .env and set VITE_SUPABASE_ANON_KEY

# Run frontend
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## 🔑 Environment Variables

### `backend/.env`
| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Google Gemini API key |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Service role key (found in Supabase → Settings → API) |
| `SUPABASE_ANON_KEY` | Anonymous key |

### `frontend/.env`
| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Anonymous key |
| `VITE_API_URL` | Backend URL (default: http://localhost:5000) |

---

## 📁 Project Structure

```
ai-knowledge-galaxy/
├── frontend/                    # React + TypeScript + Three.js
│   ├── src/
│   │   ├── components/
│   │   │   ├── galaxy/          # 3D scene components
│   │   │   │   ├── GalaxyScene.tsx
│   │   │   │   ├── ConceptPlanet.tsx
│   │   │   │   ├── RelationshipLine.tsx
│   │   │   │   ├── NebulaCloud.tsx
│   │   │   │   └── CameraController.tsx
│   │   │   └── panels/
│   │   │       └── HolographicPanel.tsx
│   │   ├── pages/
│   │   │   ├── LandingPage.tsx
│   │   │   ├── AuthPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── GalaxyPage.tsx
│   │   │   ├── QuizPage.tsx
│   │   │   ├── ChatPage.tsx
│   │   │   └── ProgressPage.tsx
│   │   ├── stores/              # Zustand state
│   │   ├── lib/                 # API client, Supabase
│   │   └── types/               # TypeScript types
├── backend/                     # Python Flask
│   ├── app/
│   │   ├── routes/              # API blueprints
│   │   └── services/            # Business logic
│   ├── main.py
│   └── requirements.txt
├── supabase/
│   └── schema.sql               # Full DB schema
└── README.md
```

---

## 🛸 Tech Stack

### Frontend
- **React 18** + **TypeScript** + **Vite**
- **Three.js** + **React Three Fiber** + **Drei** — 3D galaxy
- **Framer Motion** — animations
- **Tailwind CSS** — custom space theme
- **Zustand** — state management
- **Recharts** — progress charts
- **Supabase JS** — auth + storage

### Backend
- **Python Flask** + Flask-CORS
- **google-generativeai** — Gemini 2.0 Flash
- **supabase-py** — database
- **PyMuPDF** — PDF extraction
- **sentence-transformers** — RAG embeddings

### Database (Supabase)
- **PostgreSQL** with `pgvector` extension
- 10 tables with full RLS policies
- Vector similarity search for RAG

---

## 🚀 Deployment

### Frontend (Vercel)
```bash
cd frontend
npm run build
# Deploy dist/ to Vercel
# Set environment variables in Vercel dashboard
```

### Backend (Render)
- Connect GitHub repo
- Set root directory to `backend/`
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn main:app`
- Add all `.env` variables in Render dashboard

---

## 🎮 How to Use

1. **Sign up** → create your account
2. **Upload a PDF** → AI processes it in ~30 seconds
3. **Explore the Galaxy** → click planets to learn concepts
4. **Chat with AI** → ask questions about your material
5. **Take a Quiz** → test your knowledge
6. **Track Progress** → watch planets turn green as you master topics

---

## 🗄️ Database Schema

10 tables: `profiles`, `documents`, `concepts`, `relationships`, `learning_resources`, `quizzes`, `quiz_results`, `misconceptions`, `learning_progress`, `chat_history`

See `supabase/schema.sql` for the complete schema with RLS policies.

---

*Built with ❤️ using Gemini AI + React Three Fiber*
