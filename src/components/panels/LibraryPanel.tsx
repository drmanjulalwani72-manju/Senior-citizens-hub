import { useState } from 'react';
import {
  Apple,
  ArrowLeft,
  BookOpen,
  Brain,
  Eye,
  Flower2,
  Footprints,
  Heart,
  Moon,
  Music,
  ShieldCheck,
  Smile,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface TopicGuide {
  id: string;
  title: string;
  subtitle: string;
  icon: typeof Heart;
  tone: string;
  points: string[];
}

const WELLNESS_TOPICS: TopicGuide[] = [
  {
    id: 'ageing',
    title: 'Healthy Ageing',
    subtitle: 'Daily rhythm & vitality',
    icon: Sparkles,
    tone: 'bg-[#EDE0F7] text-[#6A1B9A]',
    points: [
      'Keep a consistent morning and meal routine to steady energy throughout the day.',
      'Attend scheduled preventive check-ups for blood pressure, sugar, vision, and hearing.',
      'Stay socially connected with family, neighbours, or community groups every week.',
    ],
  },
  {
    id: 'eye',
    title: 'Eye Health',
    subtitle: 'Clear & safe vision',
    icon: Eye,
    tone: 'bg-[#E3F2FD] text-[#1565C0]',
    points: [
      'Schedule an annual dilated eye exam to check for cataract, glaucoma, and retina changes.',
      'Use bright, glare-free lighting for reading and keep spectacle lenses clean.',
      'Seek prompt eye care for sudden blurred vision, eye pain, halos, or flashes of light.',
    ],
  },
  {
    id: 'nutrition',
    title: 'Nutrition',
    subtitle: 'Balanced senior meals',
    icon: Apple,
    tone: 'bg-[#E8F5E9] text-[#00897B]',
    points: [
      'Include soft proteins (dal, curd, paneer, eggs, or fish), colourful vegetables, and whole grains.',
      'Sip water steadily through the day unless your doctor has advised a specific fluid limit.',
      'Smaller, warm, freshly cooked meals are often gentler on digestion in the evening.',
    ],
  },
  {
    id: 'walking',
    title: 'Walking',
    subtitle: 'Gentle daily steps',
    icon: Footprints,
    tone: 'bg-[#FFF8E1] text-[#9E7C14]',
    points: [
      'Even 15–20 minutes of comfortable walking supports circulation, balance, and mood.',
      'Wear supportive, non-slip footwear and choose well-lit, even pathways.',
      'Pause and rest right away if you notice dizziness, chest discomfort, or breathlessness.',
    ],
  },
  {
    id: 'yoga',
    title: 'Gentle Yoga',
    subtitle: 'Breathing & mobility',
    icon: Heart,
    tone: 'bg-[#FCE4EC] text-[#AD1457]',
    points: [
      'Simple seated stretches and slow deep breathing (pranayama) ease joint stiffness.',
      'Avoid straining, holding your breath, or standing postures without support nearby.',
      'Ask your doctor or physiotherapist before starting any new exercise routine.',
    ],
  },
  {
    id: 'sleep',
    title: 'Restful Sleep',
    subtitle: 'Calm nights',
    icon: Moon,
    tone: 'bg-[#EDE0F7] text-[#4A148C]',
    points: [
      'Keep afternoon naps short (20–30 minutes) so nighttime sleep stays deep.',
      'Avoid strong tea or coffee late in the afternoon and dim bright phone screens before bed.',
      'Keep a nightlight switched on along the path to the bathroom for safety.',
    ],
  },
  {
    id: 'mental',
    title: 'Mental Wellbeing',
    subtitle: 'Peace of mind',
    icon: Smile,
    tone: 'bg-[#E8F5E9] text-[#0B4F46]',
    points: [
      'Share how you feel openly with loved ones—talking lightens worry and loneliness.',
      'Gentle gratitude notes or prayers in the morning help set a calm tone.',
      'If sadness or anxiety lingers for weeks, talk with your family doctor without hesitation.',
    ],
  },
  {
    id: 'memory',
    title: 'Memory Activities',
    subtitle: 'Playful mind care',
    icon: Brain,
    tone: 'bg-[#E3F2FD] text-[#1565C0]',
    points: [
      'Enjoy word puzzles, crosswords, storytelling, or learning a new recipe or song.',
      'Use written checklists and the Medicines screen so daily details feel effortless.',
      'Regular sleep and brisk gentle walks are two of the best friends of a sharp mind.',
    ],
  },
  {
    id: 'music',
    title: 'Music & Calm',
    subtitle: 'Uplifting melodies',
    icon: Music,
    tone: 'bg-[#FCE4EC] text-[#AD1457]',
    points: [
      'Listening to favourite classical ragas, bhajans, or old film songs lifts mood and relaxes breathing.',
      'Singing or humming along exercises the lungs and brings warmth to quiet afternoons.',
    ],
  },
  {
    id: 'gardening',
    title: 'Gardening',
    subtitle: 'Nature & sunlight',
    icon: Flower2,
    tone: 'bg-[#E8F5E9] text-[#00897B]',
    points: [
      'Tending balcony pots or herbs brings gentle morning sunlight and purposeful joy.',
      'Use a sturdy stool and long-handled tools to protect your back and knees.',
    ],
  },
  {
    id: 'reading',
    title: 'Reading',
    subtitle: 'Stories & curiosity',
    icon: BookOpen,
    tone: 'bg-[#EDE0F7] text-[#6A1B9A]',
    points: [
      'Read large-print books, newspapers, or audiobooks with warm overhead light.',
      'Follow the 20-20-20 rule: every 20 minutes, rest your eyes by looking across the room.',
    ],
  },
  {
    id: 'falls',
    title: 'Fall Prevention',
    subtitle: 'Safe home habits',
    icon: ShieldCheck,
    tone: 'bg-[#FFF8E1] text-[#9E7C14]',
    points: [
      'Keep hallways free of loose rugs, cords, and clutter, and install grab bars in bathrooms.',
      'Stand up slowly from bed or chairs to avoid light-headedness.',
      'Keep your phone within reach and wear well-fitting shoes or non-slip house slippers.',
    ],
  },
];

export function LibraryPanel() {
  const [selected, setSelected] = useState<TopicGuide | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const toggleSpeak = (topic: TopicGuide) => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `${topic.title}. ${topic.points.join(' ')}`
    );
    utter.lang = 'en-IN';
    utter.rate = 0.92;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  if (selected) {
    const Icon = selected.icon;
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => {
            window.speechSynthesis?.cancel();
            setSpeaking(false);
            setSelected(null);
          }}
          className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#E7E0EF] text-sm font-bold text-[#4A148C]"
        >
          <ArrowLeft className="w-4 h-4" />
          All Health Guides
        </button>

        <article className="app-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${selected.tone}`}>
                <Icon className="w-7 h-7" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-extrabold text-[#252238]">
                  {selected.title}
                </h1>
                <p className="text-sm text-[#5B5366]">{selected.subtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleSpeak(selected)}
              className="min-h-[46px] px-4 rounded-2xl bg-[#EDE0F7] text-[#4A148C] font-bold text-sm inline-flex items-center gap-2"
            >
              {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {speaking ? 'Stop Reading' : 'Read Aloud'}
            </button>
          </div>

          <ul className="space-y-3">
            {selected.points.map((pt, idx) => (
              <li
                key={idx}
                className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E7E0EF] text-base text-[#252238] leading-relaxed flex items-start gap-3"
              >
                <span className="w-7 h-7 rounded-full bg-[#6A1B9A] text-white font-mono-num text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <p className="text-xs text-[#5B5366]">
            General wellness information only. Always follow your personal doctor&apos;s guidance for medical conditions.
          </p>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[26px] sm:text-3xl font-extrabold text-[#252238]">
          Wellness &amp; Health Guides
        </h1>
        <p className="text-sm sm:text-base text-[#5B5366]">
          Tap any topic below for short, clear tips with Read-Aloud voice support.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {WELLNESS_TOPICS.map((topic) => {
          const Icon = topic.icon;
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => setSelected(topic)}
              className="app-card p-4 text-left flex flex-col justify-between gap-4 hover:border-[#6A1B9A]/45 transition-all active:scale-[0.98]"
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${topic.tone}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <p className="font-display font-extrabold text-base text-[#252238] leading-snug">
                  {topic.title}
                </p>
                <p className="text-xs text-[#5B5366] mt-0.5">{topic.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
