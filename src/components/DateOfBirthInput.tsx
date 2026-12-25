import { useEffect, useRef, useState } from 'react';
import { calculateAge } from '../lib/careStore';

interface DateOfBirthInputProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (isoDate: string) => void;
  idPrefix?: string;
}

function parseIsoParts(iso: string): { day: string; month: string; year: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return { day: '', month: '', year: '' };
  return { year: match[1], month: match[2], day: match[3] };
}

function buildValidIso(dayStr: string, monthStr: string, yearStr: string): string | null {
  if (!dayStr || !monthStr || yearStr.length !== 4) return null;
  const d = Number(dayStr);
  const m = Number(monthStr);
  const y = Number(yearStr);
  const currentYear = new Date().getFullYear();

  if (y < 1900 || y > currentYear || m < 1 || m > 12 || d < 1 || d > 31) {
    return null;
  }

  const check = new Date(y, m - 1, d);
  if (
    check.getFullYear() !== y ||
    check.getMonth() !== m - 1 ||
    check.getDate() !== d ||
    check > new Date()
  ) {
    return null;
  }

  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function DateOfBirthInput({
  value,
  onChange,
  idPrefix = 'dob',
}: DateOfBirthInputProps) {
  const initial = parseIsoParts(value);
  const [day, setDay] = useState(initial.day);
  const [month, setMonth] = useState(initial.month);
  const [year, setYear] = useState(initial.year);

  const dayRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!value) return;
    const next = parseIsoParts(value);
    const currentIso = buildValidIso(day, month, year);
    if (next.year && currentIso !== value) {
      setDay(next.day);
      setMonth(next.month);
      setYear(next.year);
    }
    // Sync only when external value changes (e.g. profile loaded)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emitChange = (nextDay: string, nextMonth: string, nextYear: string) => {
    const iso = buildValidIso(nextDay, nextMonth, nextYear);
    onChange(iso || '');
  };

  const handleDayChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setDay(digits);
    emitChange(digits, month, year);
    if (digits.length === 2) {
      monthRef.current?.focus();
    }
  };

  const handleMonthChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setMonth(digits);
    emitChange(day, digits, year);
    if (digits.length === 2) {
      yearRef.current?.focus();
    }
  };

  const handleYearChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    setYear(digits);
    emitChange(day, month, digits);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').trim();
    // Accept DD/MM/YYYY, DD-MM-YYYY, or YYYY-MM-DD
    const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(pasted);
    const ymd = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(pasted);
    if (dmy) {
      e.preventDefault();
      const d = dmy[1].padStart(2, '0');
      const m = dmy[2].padStart(2, '0');
      const y = dmy[3];
      setDay(d);
      setMonth(m);
      setYear(y);
      emitChange(d, m, y);
    } else if (ymd) {
      e.preventDefault();
      const y = ymd[1];
      const m = ymd[2].padStart(2, '0');
      const d = ymd[3].padStart(2, '0');
      setDay(d);
      setMonth(m);
      setYear(y);
      emitChange(d, m, y);
    }
  };

  const validIso = buildValidIso(day, month, year);
  const computedAge = calculateAge(validIso || undefined);
  const showInvalidHint = Boolean(day && month && year.length === 4 && !validIso);

  return (
    <div>
      <label
        htmlFor={`${idPrefix}-day`}
        className="block text-sm font-medium text-[#1F1B24] mb-1.5"
      >
        Date of Birth{' '}
        {computedAge !== null && <span className="text-[#00897B]">({computedAge} yrs)</span>}
      </label>

      <div className="grid grid-cols-[1fr_auto_1fr_auto_1.55fr] items-center gap-1.5">
        <input
          ref={dayRef}
          id={`${idPrefix}-day`}
          type="text"
          inputMode="numeric"
          autoComplete="bday-day"
          maxLength={2}
          value={day}
          onChange={(e) => handleDayChange(e.target.value)}
          onPaste={handlePaste}
          placeholder="DD"
          aria-label="Day of birth"
          className="w-full min-w-0 min-h-[48px] px-2 rounded-xl border border-[#E5DFEC] bg-white text-center font-mono-num text-base"
        />
        <span className="text-[#5B5366] font-semibold">/</span>
        <input
          ref={monthRef}
          id={`${idPrefix}-month`}
          type="text"
          inputMode="numeric"
          autoComplete="bday-month"
          maxLength={2}
          value={month}
          onChange={(e) => handleMonthChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !month) {
              dayRef.current?.focus();
            }
          }}
          placeholder="MM"
          aria-label="Month of birth"
          className="w-full min-w-0 min-h-[48px] px-2 rounded-xl border border-[#E5DFEC] bg-white text-center font-mono-num text-base"
        />
        <span className="text-[#5B5366] font-semibold">/</span>
        <input
          ref={yearRef}
          id={`${idPrefix}-year`}
          type="text"
          inputMode="numeric"
          autoComplete="bday-year"
          maxLength={4}
          value={year}
          onChange={(e) => handleYearChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !year) {
              monthRef.current?.focus();
            }
          }}
          placeholder="YYYY"
          aria-label="Year of birth"
          className="w-full min-w-0 min-h-[48px] px-2 rounded-xl border border-[#E5DFEC] bg-white text-center font-mono-num text-base"
        />
      </div>

      {showInvalidHint ? (
        <p className="text-xs text-[#D32F2F] mt-1">
          Please type a valid date (example: 15 / 08 / 1952).
        </p>
      ) : (
        <p className="text-xs text-[#5B5366] mt-1">Type numbers directly: Day / Month / Year</p>
      )}
    </div>
  );
}
