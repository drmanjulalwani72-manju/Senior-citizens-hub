import { useState } from 'react';
import { BookOpen, CheckCircle2, Search, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';

interface CareGuide {
  id: string;
  category: string;
  title: string;
  author: string;
  reviewedDate: string;
  status: 'Approved';
  points: string[];
}

const CARE_GUIDES: CareGuide[] = [
  {
    id: 'eye-drops',
    category: 'Eye Health',
    title: 'Safe Eye-Drop Routine for Seniors',
    author: 'Dr. Manju T. Lalwani (Senior Eye Specialist & Surgeon)',
    reviewedDate: 'December 2026',
    status: 'Approved',
    points: [
      'Wash hands cleanly with soap before touching your eye-drop bottle.',
      'Tilt your head back gently, pull down the lower lid, and instill one drop without touching the tip to your eye.',
      'Wait at least 5 minutes between two different eye drops.',
      'Seek urgent eye care right away for sudden vision loss, flashes, severe eye pain, or injury.',
    ],
  },
  {
    id: 'cataract-glaucoma',
    category: 'Eye Health',
    title: 'Understanding Cataract, Glaucoma & Diabetic Eye Care',
    author: 'Dr. Manju T. Lalwani (Senior Eye Specialist & Surgeon)',
    reviewedDate: 'December 2026',
    status: 'Approved',
    points: [
      'Glaucoma often has no early symptoms—regular eye pressure checks protect side vision.',
      'Cloudy vision or glare from headlights at night can be signs of cataract; discuss with your eye specialist.',
      'If you have diabetes, yearly dilated eye exams help detect retinal changes early.',
      'Keep spectacle lenses clean and store your current prescription in My Medical File.',
    ],
  },
  {
    id: 'bp-basics',
    category: 'Blood Pressure',
    title: 'Measuring Blood Pressure Accurately at Home',
    author: 'Senior Citizen Care 360° Editorial Review',
    reviewedDate: 'December 2026',
    status: 'Approved',
    points: [
      'Sit quietly for 5 minutes with back supported and feet flat on the floor.',
      'Rest your arm on a table at heart level before pressing start.',
      'Avoid tea, coffee, or brisk walking for 30 minutes before checking.',
      'Share your weekly readings with your doctor—never change blood pressure doses on your own.',
    ],
  },
  {
    id: 'medicine-safety',
    category: 'Medication Safety',
    title: 'Simple Rules for Safe Daily Medicines',
    author: 'Senior Citizen Care 360° Editorial Review',
    reviewedDate: 'December 2026',
    status: 'Approved',
    points: [
      'Use a weekly pill organizer sorted by Morning, Afternoon, Evening, and Bedtime.',
      'Never double the next dose if you forget a tablet—ask your doctor what to do.',
      'Keep an updated medicine list inside your Emergency Health Card.',
      'Set refill reminders 7 days before tablets or eye drops run out.',
    ],
  },
  {
    id: 'fall-prevention',
    category: 'Fall Prevention',
    title: 'Making Your Home Safer Against Falls',
    author: 'Senior Citizen Care 360° Editorial Review',
    reviewedDate: 'December 2026',
    status: 'Approved',
    points: [
      'Use warm night-lights along the path between bed and bathroom.',
      'Install non-slip mats and grab bars in bathrooms and remove loose floor rugs.',
      'Wear well-fitting, non-slip footwear indoors rather than loose slippers.',
      'Stand up slowly from bed or chairs to avoid brief dizziness.',
    ],
  },
  {
    id: 'diabetes-care',
    category: 'Diabetes Awareness',
    title: 'Everyday Habits for Steady Blood Sugar',
    author: 'Senior Citizen Care 360° Editorial Review',
    reviewedDate: 'December 2026',
    status: 'Approved',
    points: [
      'Eat balanced meals on a steady schedule and avoid skipping meals after diabetes medicines.',
      'Check your feet daily for blisters, redness, or cuts, and keep them dry and moisturized.',
      'Track fasting and post-meal readings alongside your HbA1c lab dates.',
      'Always discuss target blood sugar ranges directly with your treating physician.',
    ],
  },
  {
    id: 'digital-fraud',
    category: 'Digital & Financial Safety',
    title: 'Protecting Yourself From Phone & OTP Scams',
    author: 'Senior Citizen Care 360° Safety Desk',
    reviewedDate: 'December 2026',
    status: 'Approved',
    points: [
      'Never share bank OTPs, UPI PINs, or Aadhaar copies with unknown callers—no real bank asks for them.',
      'Hang up immediately on callers claiming urgent "digital arrest" or blocked KYC and call a trusted family member.',
      'Do not install screen-sharing apps requested by strangers over the phone.',
      'For cyber fraud in India, report immediately at 1930 or cybercrime.gov.in.',
    ],
  },
  {
    id: 'sleep-nutrition',
    category: 'Nutrition & Sleep',
    title: 'Gentle Sleep & Hydration Habits',
    author: 'Senior Citizen Care 360° Editorial Review',
    reviewedDate: 'December 2026',
    status: 'Approved',
    points: [
      'Keep bedtimes consistent and avoid heavy meals or caffeine late in the evening.',
      'Include protein (dal, curd, paneer, eggs) and fiber in daily meals as advised by your doctor.',
      'Sip water through the day—unless your doctor has set a fluid limit for heart or kidney health.',
      'Enjoy a calm morning walk or gentle stretching in fresh daylight.',
    ],
  },
];

const CATEGORIES = ['All', ...Array.from(new Set(CARE_GUIDES.map((g) => g.category)))];

export function LibraryPanel() {
  const { speakText } = useAccessibility();
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');

  const filtered = CARE_GUIDES.filter((g) => {
    const matchCat = cat === 'All' || g.category === cat;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.category.toLowerCase().includes(q) ||
      g.points.some((p) => p.toLowerCase().includes(q));
    return matchCat && matchQ;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
          Health &amp; Safety Guides
        </h1>
        <p className="text-[#5B5366] text-base">
          Short, reviewed English guides with one-tap Read Aloud—easy to read in under a minute.
        </p>
      </div>

      {/* Search & Filter */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#5B5366] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guides (e.g. eye drops, blood pressure, scams)..."
            className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#E5DFEC] text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border ${
                cat === c
                  ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                  : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Guide Cards */}
      <div className="grid md:grid-cols-2 gap-5">
        {filtered.map((guide) => (
          <article
            key={guide.id}
            className="bg-white border border-[#E5DFEC] rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-[#00897B]">{guide.category}</span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6A1B9A]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {guide.status}
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-[#1F1B24] mb-3">{guide.title}</h2>
              <ul className="space-y-2 text-sm text-[#1F1B24]">
                {guide.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-[#6A1B9A] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-[#E5DFEC] flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#5B5366]">
                {guide.author} · Reviewed {guide.reviewedDate}
              </p>
              <button
                type="button"
                onClick={() => speakText(`${guide.title}. ${guide.points.join(' ')}`)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#EDE0F7] text-[#6A1B9A] text-xs font-semibold"
              >
                <Volume2 className="w-4 h-4" />
                Read Aloud
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
