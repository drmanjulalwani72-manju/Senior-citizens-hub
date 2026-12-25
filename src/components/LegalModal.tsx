import { X } from 'lucide-react';

export type LegalDocType = 'privacy' | 'terms' | 'disclaimer' | 'deletion' | 'contact' | null;

const DOC_CONTENT: Record<Exclude<LegalDocType, null>, { title: string; points: string[] }> = {
  privacy: {
    title: 'Privacy Policy',
    points: [
      'Your health records belong strictly to you and are stored privately in Firebase Cloud Firestore.',
      'Family members can only view categories you explicitly turn on, and you can revoke access anytime.',
      'We never sell your health information or store your Google password.',
      'Designed around informed consent and India Digital Personal Data Protection (DPDP) principles.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    points: [
      'Senior Citizen Care 360° supports two user roles only: Senior Citizens and their authorized Family Members.',
      'You are responsible for keeping your emergency contacts and medicine schedules up to date.',
      'Emergency phone numbers and personal records remain accessible regardless of membership tier.',
    ],
  },
  disclaimer: {
    title: 'Medical Disclaimer',
    points: [
      'Senior Citizen Care 360° is a health organization and family coordination tool—not a medical provider.',
      'It does not diagnose diseases, prescribe medicines, change dosages, or provide monitored emergency response.',
      'In a medical emergency, call 112 or go to your nearest hospital immediately.',
      'Always consult a qualified doctor before making any medical or medication decisions.',
    ],
  },
  deletion: {
    title: 'Data Deletion Request',
    points: [
      'Signed-in users can export their data or request account deletion anytime inside Settings.',
      'Revoking a family member removes their access to your profile immediately.',
      'For manual deletion assistance, email support@seniorcitizencare360.example with your registered Google email.',
    ],
  },
  contact: {
    title: 'Contact Us',
    points: [
      'Founded by Dr. Manju T. Lalwani, Senior Eye Specialist & Surgeon.',
      'Support Hours: Monday to Saturday, 9:00 AM – 6:00 PM IST.',
      'Email: care@seniorcitizencare360.example',
    ],
  },
};

export function LegalModal({
  docType,
  onClose,
}: {
  docType: LegalDocType;
  onClose: () => void;
}) {
  if (!docType) return null;
  const content = DOC_CONTENT[docType];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="bg-white border border-[#E5DFEC] rounded-2xl max-w-lg w-full p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 id="legal-modal-title" className="font-display text-2xl font-bold text-[#1F1B24]">
            {content.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#E5DFEC] flex items-center justify-center text-[#5B5366] hover:bg-[#FAF9F6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="space-y-3 text-[#1F1B24] text-base leading-relaxed mb-6">
          {content.points.map((point) => (
            <li key={point} className="flex items-start gap-3">
              <span className="mt-2 w-2 h-2 rounded-full bg-[#6A1B9A] shrink-0" aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A] transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}
