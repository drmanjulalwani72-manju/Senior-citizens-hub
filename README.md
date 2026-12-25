# Senior Citizen Care 360°

> **Even When You Are Far, Care Is Always Near.**  
> Founded by **Dr. Manju T. Lalwani**, Senior Eye Specialist & Surgeon.

Senior Citizen Care 360° is a calm, simple, English-only web application connecting Indian senior citizens and their authorized family members across cities and time zones.

## Key Capabilities

- **Two Clear Roles Only**: Senior Citizen and Authorized Family Member.
- **Simple Accessibility Controls**: One-tap **Easy Mode** (6 large tiles), adjustable Text Size (`Normal`, `Large`, `Extra Large`), High-Contrast Mode, and English Read-Aloud.
- **Daily Wellbeing Check-In**: Quick mood, sleep, meals, movement, and optional "Ask Family to Call Me" alert.
- **Medicine Schedule & Adherence**: Morning, afternoon, evening, and night medicine checklist with a 7-day progress chart.
- **Health & Eye Care Tracking**: Blood pressure, blood sugar, heart rate, temperature, SpO2 trends, plus dedicated Eye Health tracking (eye drops, eye pressure, vision check-ups, cataract/glaucoma/retina status) and Doctor Appointments.
- **Granular Family Consent**: Expiring single-use invite codes (`CARE-XXXXXX`), per-section sharing toggles, and instant access revocation.
- **Emergency SOS & Printable Health Card**: Direct call buttons for India `112`, saved emergency contacts, offline browser backup, and a printable Medical Summary Card.
- **Care Companion 360° (AI)**: Server-side Gemini health education assistant and plain-English weekly summaries (never diagnoses, prescribes, or invents metrics).
- **Isolated Live Demo**: Explore 6 fictional senior & family profiles in-memory without touching live Firestore accounts.

---

## Deploying to Vercel with Firebase

### 1. Firebase Project Setup
1. Create or open your project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Google**.
3. Under **Authentication → Settings → Authorized domains**, add your Vercel domain (for example, `your-app.vercel.app`) and custom domain.
4. Create a **Cloud Firestore** database and deploy the repository's rules and indexes:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
5. Review `firestore.rules` carefully before inviting real families or clinical users.

### 2. Environment Variables (Vercel Dashboard)
Add the following variables in **Vercel → Project → Settings → Environment Variables**:

**Frontend (`VITE_*` — safe public Firebase web config):**
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_DATABASE_ID` *(optional; leave empty for `(default)` database)*

**Server-Side Only (never prefix with `VITE_`):**
- `GEMINI_API_KEY` *(required for Care Companion 360° AI and plain-English weekly summaries)*
- `GEMINI_MODEL` *(optional; defaults to `gemini-helium`)*
- `MAKE_WEBHOOK_URL` *(optional HTTPS endpoint for Make.com email/WhatsApp notifications)*
- `MAKE_WEBHOOK_SECRET` *(optional HMAC-SHA256 signing secret sent in `X-Care360-Signature`)*

### 3. Deploy via GitHub + Vercel
1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Vercel automatically uses `vercel.json` (`framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`, and serverless API routes under `/api/*`).
4. Click **Deploy**.

---

## Local Development

```bash
npm install
npm run dev
```

The Express + Vite development server starts on `http://localhost:3000`.

### Verify Security Rules & TypeScript

```bash
npm run lint
npx eslint firestore.rules
npm run build
```

---

## Important Medical Notice
Senior Citizen Care 360° is a personal wellness and family coordination platform. It does not provide medical diagnoses, prescribe treatments, or replace emergency medical services (`112` in India).
