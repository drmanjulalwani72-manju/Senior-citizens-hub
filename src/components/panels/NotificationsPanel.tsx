import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  HeartPulse,
  Pill,
} from 'lucide-react';
import { getTodayDateKey } from '../../lib/careStore';
import type { SeniorDataset } from '../../types/care';

interface NotificationsPanelProps {
  dataset: SeniorDataset;
  isSenior: boolean;
}

interface NoticeItem {
  id: string;
  category: string;
  title: string;
  detail: string;
  tone: 'urgent' | 'warn' | 'info';
}

export function NotificationsPanel({ dataset, isSenior }: NotificationsPanelProps) {
  const today = getTodayDateKey();

  const [prefs, setPrefs] = useState({
    medReminders: true,
    checkinReminders: true,
    appointmentReminders: true,
    refillReminders: true,
  });

  const notices: NoticeItem[] = [];

  // 1. Open Assistance Requests
  for (const req of dataset.assistanceRequests.filter((r) => r.status === 'open')) {
    notices.push({
      id: `sos-${req.id}`,
      category: 'Assistance Request',
      title: 'Family Call / Assistance Requested',
      detail: `${req.message} (${req.deliveryNote})`,
      tone: 'urgent',
    });
  }

  // 2. Missing Daily Check-In (strictly framed as missing update, never emergency)
  const hasTodayCheckin = dataset.checkins.some((c) => c.dateKey === today);
  if (!hasTodayCheckin && prefs.checkinReminders) {
    notices.push({
      id: 'missing-checkin',
      category: 'Daily Check-In',
      title: isSenior ? 'Today’s 1-Minute Check-In Pending' : 'Today’s Daily Update Not Recorded Yet',
      detail: isSenior
        ? 'Tap Daily Check-In when convenient so your family knows you are doing well.'
        : 'A missing check-in only means today’s update has not been entered yet—it does not indicate an emergency.',
      tone: 'info',
    });
  }

  // 3. Refill Reminders within 7 days
  if (prefs.refillReminders) {
    for (const med of dataset.medications.filter((m) => m.status === 'active' && m.refillDate)) {
      const diff = Math.ceil(
        (new Date(med.refillDate! + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) /
          86400000
      );
      if (diff <= 7) {
        notices.push({
          id: `refill-${med.id}`,
          category: 'Medicine Refill',
          title: `Refill ${med.medicineName}`,
          detail:
            diff < 0
              ? `Refill date passed (${med.refillDate}). Check remaining stock.`
              : `Refill due in ${diff} day(s) (${med.refillDate}).`,
          tone: 'warn',
        });
      }
    }
  }

  // 4. Upcoming Appointments within 7 days
  if (prefs.appointmentReminders) {
    for (const appt of dataset.appointments.filter((a) => a.status === 'Scheduled')) {
      const diff = Math.ceil(
        (new Date(appt.appointmentDate + 'T00:00:00').getTime() -
          new Date(today + 'T00:00:00').getTime()) /
          86400000
      );
      if (diff >= 0 && diff <= 7) {
        notices.push({
          id: `appt-${appt.id}`,
          category: 'Appointment',
          title: `${appt.doctorName} (${appt.specialty})`,
          detail: `Scheduled for ${appt.appointmentDate}${appt.appointmentTime ? ` at ${appt.appointmentTime}` : ''}.`,
          tone: 'info',
        });
      }
    }
  }

  // 5. Overdue Preventive Check-Ups
  for (const exam of dataset.preventiveExams || []) {
    if (exam.nextExamDate < today) {
      notices.push({
        id: `prev-${exam.id}`,
        category: 'Health Calendar',
        title: `${exam.examCategory} Check-Up Due`,
        detail: `Doctor-recommended date was ${exam.nextExamDate}. Consider scheduling when convenient.`,
        tone: 'warn',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
          Alerts &amp; Reminders
        </h1>
        <p className="text-[#5B5366] text-base">
          In-app care reminders based on your actual saved schedules and logs.
        </p>
      </div>

      {/* Active Notifications */}
      <div className="space-y-3">
        {notices.length === 0 ? (
          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-8 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#00897B] mx-auto mb-2" />
            <p className="font-display font-bold text-lg text-[#1F1B24]">All caught up!</p>
            <p className="text-sm text-[#5B5366]">No pending reminders right now.</p>
          </div>
        ) : (
          notices.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl p-5 border flex items-start gap-3.5 ${
                n.tone === 'urgent'
                  ? 'bg-[#D32F2F]/10 border-[#D32F2F]/40'
                  : n.tone === 'warn'
                  ? 'bg-[#FFF8E1] border-[#D4AF37]/40'
                  : 'bg-white border-[#E5DFEC]'
              }`}
            >
              {n.tone === 'urgent' ? (
                <AlertTriangle className="w-5 h-5 text-[#D32F2F] shrink-0 mt-0.5" />
              ) : n.category === 'Medicine Refill' ? (
                <Pill className="w-5 h-5 text-[#9E7C14] shrink-0 mt-0.5" />
              ) : n.category === 'Appointment' ? (
                <Calendar className="w-5 h-5 text-[#6A1B9A] shrink-0 mt-0.5" />
              ) : n.category === 'Daily Check-In' ? (
                <HeartPulse className="w-5 h-5 text-[#00897B] shrink-0 mt-0.5" />
              ) : (
                <Bell className="w-5 h-5 text-[#6A1B9A] shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5B5366]">
                  {n.category}
                </p>
                <p className="font-display font-bold text-base text-[#1F1B24] mt-0.5">{n.title}</p>
                <p className="text-sm text-[#5B5366] mt-0.5">{n.detail}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Reminder Preferences */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#1F1B24]">In-App Reminder Settings</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { key: 'medReminders' as const, label: 'Medicine Schedule Reminders' },
            { key: 'refillReminders' as const, label: '7-Day Medicine Refill Alerts' },
            { key: 'checkinReminders' as const, label: 'Daily Check-In Reminders' },
            { key: 'appointmentReminders' as const, label: 'Upcoming Appointment Alerts' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] cursor-pointer"
            >
              <span className="text-sm font-medium text-[#1F1B24]">{item.label}</span>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                className="w-5 h-5 accent-[#6A1B9A]"
              />
            </label>
          ))}
        </div>
        <p className="text-xs text-[#5B5366]">
          Reminders show inside the app whenever you open it. External email notifications run only when a Make.com webhook is configured on the server.
        </p>
      </div>
    </div>
  );
}
