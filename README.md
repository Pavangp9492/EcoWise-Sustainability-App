# EcoWise — Small Actions. A Greener Tomorrow. 🌱

An AI-powered sustainability web application built with React, Vite, Express, Supabase PostgreSQL (Auth + Row Level Security + RPC scoring), and Google Gemini.

---

## Project Structure

```text
EcoWise-Sustainability-App/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Navbar, Footer, ProtectedRoute, StatCard, ChallengeCard, WasteResult, QuizCard, BadgeCard, EcoScore
│   │   ├── context/         # AuthContext (Supabase session & profile)
│   │   ├── data/            # Waste items, challenges, EcoSort quiz questions
│   │   ├── lib/             # Supabase client
│   │   ├── pages/           # Login, Register, ForgotPassword, Home, WasteGuide, Challenges, EcoSort, EcoAI, Profile
│   │   ├── services/        # Supabase queries, RPC calls, EcoAI API client
│   │   └── utils/           # Gamification levels, badges, streak calculation
│   └── package.json
├── server/                  # Express backend for secure Gemini API & auth verification
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   └── package.json
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 1. Installing Dependencies

Open **Windows PowerShell** in the project root and run:

```powershell
npm run install:all
```

---

## 2. Creating a Supabase Project

1. Go to [Supabase](https://supabase.com/) and create a new project.
2. Once provisioned, open **Project Settings → API** and copy:
   - **Project URL** (`https://<your-project-id>.supabase.co`)
   - **anon / public key**
3. Never use or expose your `service_role` key in the frontend.

---

## 3. Running the SQL Migration

1. In your Supabase Dashboard, open **SQL Editor → New Query**.
2. Open [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql), copy the entire SQL script, paste it into the SQL Editor, and click **Run**.
3. This creates:
   - `profiles`, `waste_logs`, `challenge_completions`, `quiz_attempts`, `activity_logs`, `chat_history`
   - Automatic profile creation trigger (`on_auth_user_created`)
   - Row Level Security (RLS) policies on all user tables
   - Secure server-side scoring RPCs (`log_waste_identification`, `complete_eco_challenge`, `submit_quiz_attempt`)

---

## 4. Configuring Environment Variables

Copy `.env.example` into `client\.env` and `server\.env` using PowerShell:

```powershell
Copy-Item .env.example client\.env
Copy-Item .env.example server\.env
```

Edit `client\.env` and fill in:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Edit `server\.env` and fill in:
```env
PORT=5000
CLIENT_URL=http://localhost:5173
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

---

## 5. Configuring Gemini

1. Create an API key in [Google AI Studio](https://aistudio.google.com/).
2. Paste it into `GEMINI_API_KEY=` inside `server\.env`.
3. `GEMINI_MODEL` is optional; it defaults to `gemini-3.5-flash-lite`.
4. If `GEMINI_API_KEY` is missing or Gemini is unavailable, EcoAI returns item-specific fallback guidance rather than pretending Gemini is active.

---

## 6. Running the Application

Start both the React frontend (`http://localhost:5173`) and Express backend (`http://localhost:5000`) from the project root:

```powershell
npm run dev
```

---

## 7. Creating an Account

1. Open `http://localhost:5173` in your browser (unauthenticated users are redirected to `/login`).
2. Click **Create an account** (`/register`), enter your Full Name, Email, Password, and Confirm Password.
3. If email confirmation is enabled in Supabase Auth, click the verification link in your email, then sign in at `/login`.

---

## 8. Testing the Main Features

1. **Dashboard (`/home`)**: View your real Eco Score, Waste Sorted count, Challenges Completed, Best Quiz Score, Day Streak, SDG cards, and Recent Activity.
2. **Smart Waste Guide (`/waste-guide`)**: Search or select an item (e.g., *Banana peel*, *Plastic bottle*, *Battery*, *Laptop*) and click **Log Disposal & Earn +10 Points**.
3. **Eco Challenges (`/challenges`)**: Complete any of the 5 challenges once (+15 to +50 pts). Duplicate completions are blocked by the database.
4. **EcoSort Quiz (`/ecosort`)**: Complete all 10 questions (+20 pts each, max 200) and save your score to Supabase.
5. **EcoAI (`/ecoai`)**: Ask sustainability questions or click a suggested prompt; messages are saved to `chat_history` in Supabase.
6. **Profile (`/profile`)**: Check your level progression, unlocked badges, and complete activity log.
7. **Logout**: Click **Logout** in the navbar to end your session and verify protected routes redirect back to `/login`.
