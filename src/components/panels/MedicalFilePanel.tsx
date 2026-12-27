import { useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  FlaskConical,
  FolderOpen,
  Plus,
  Shield,
  Sparkles,
  Stethoscope,
  Trash2,
  Upload,
} from 'lucide-react';
import type { DocumentCategory, MedicalDocument } from '../../types/care';

interface MedicalFilePanelProps {
  documents: MedicalDocument[];
  canEdit: boolean;
  canDelete: boolean;
  isDemo: boolean;
  currentUid: string;
  currentName: string;
  getIdToken?: () => Promise<string | null>;
  onAddDocument: (
    entry: Omit<MedicalDocument, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>,
    file?: File | null,
    onProgress?: (percent: number) => void
  ) => Promise<void>;
  onUpdateDocument: (
    docId: string,
    updates: Partial<Pick<MedicalDocument, 'title' | 'extractedText' | 'aiExplanation'>>
  ) => Promise<void>;
  onDeleteDocument?: (docId: string) => Promise<void>;
}

const CATEGORIES: DocumentCategory[] = [
  'Blood Test Reports',
  'Prescriptions',
  'Eye Examination Reports',
  'Hospital Discharge Summaries',
  'ECG Reports',
  'X-Rays',
  'Insurance Documents',
  'Vaccination Records',
  'Other Documents',
];

function getCategoryStyle(category: DocumentCategory) {
  switch (category) {
    case 'Blood Test Reports':
    case 'Urine Test Reports':
      return { icon: FlaskConical, bg: 'bg-[#F0E7FA] text-[#7C4DAD]' };
    case 'Prescriptions':
      return { icon: Stethoscope, bg: 'bg-[#DDF5E8] text-[#147A50]' };
    case 'Eye Examination Reports':
      return { icon: Eye, bg: 'bg-[#E1F0FF] text-[#1D63B8]' };
    case 'Hospital Discharge Summaries':
    case 'Surgery Records':
      return { icon: FileCheck, bg: 'bg-[#FCE4EC] text-[#AD1457]' };
    case 'Insurance Documents':
      return { icon: Shield, bg: 'bg-[#FFF4CC] text-[#9A6D00]' };
    default:
      return { icon: FileText, bg: 'bg-[#D9F3F0] text-[#0F766E]' };
  }
}

export function MedicalFilePanel({
  documents,
  canEdit,
  canDelete,
  isDemo,
  currentUid,
  currentName,
  getIdToken,
  onAddDocument,
  onUpdateDocument,
  onDeleteDocument,
}: MedicalFilePanelProps) {
  const [filterCat, setFilterCat] = useState<'All' | DocumentCategory>('All');
  const [showUpload, setShowUpload] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Blood Test Reports');
  const [examDate, setExamDate] = useState(new Date().toISOString().slice(0, 10));
  const [doctorOrHospital, setDoctorOrHospital] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [expandedAiId, setExpandedAiId] = useState<string | null>(null);
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [explainConsent, setExplainConsent] = useState<Record<string, boolean>>({});
  const [explainError, setExplainError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
    setShowUpload(true);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setUploadError(null);
    setUploadProgress(selectedFile ? 5 : null);
    try {
      await onAddDocument(
        {
          title: title.trim(),
          category,
          examDate,
          doctorOrHospital: doctorOrHospital.trim() || undefined,
          extractedText: extractedText.trim() || undefined,
          uploadedByUid: currentUid,
          uploadedByName: currentName,
        },
        selectedFile,
        (pct) => setUploadProgress(pct)
      );
      setTitle('');
      setDoctorOrHospital('');
      setExtractedText('');
      setSelectedFile(null);
      setUploadProgress(null);
      setShowUpload(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to save report.');
    } finally {
      setSaving(false);
    }
  };

  const handleExplainDocument = async (doc: MedicalDocument) => {
    setExplainError(null);
    const textToExplain =
      doc.extractedText?.trim() || `${doc.title} (${doc.category}) dated ${doc.examDate}.`;

    setExplainingId(doc.id);
    try {
      const token = getIdToken ? await getIdToken() : null;
      const res = await fetch('/api/ai/explain-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: doc.title,
          category: doc.category,
          reportText: textToExplain,
          consentConfirmed: true,
          isDemo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not explain report.');
      }
      await onUpdateDocument(doc.id, { aiExplanation: data.explanation });
      setExpandedAiId(doc.id);
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : 'Could not explain report.');
    } finally {
      setExplainingId(null);
    }
  };

  const filteredDocs =
    filterCat === 'All' ? documents : documents.filter((d) => d.category === filterCat);

  return (
    <div className="space-y-3.5 pb-12">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-[20px] font-bold text-[#292638]">Medical Reports</h1>
        {canEdit && (
          <div className="flex items-center gap-1.5">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/*"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
            />
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              aria-label="Take Photo"
              className="h-9 px-3 rounded-xl bg-[#F0E7FA] text-[#7C4DAD] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Camera className="w-4 h-4" />
              Camera
            </button>
            <button
              type="button"
              onClick={() => setShowUpload((v) => !v)}
              className="h-9 px-3 rounded-xl bg-[#7C4DAD] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              {showUpload ? 'Close' : 'Upload'}
            </button>
          </div>
        )}
      </div>

      {/* Upload Form */}
      {showUpload && canEdit && (
        <form onSubmit={handleUploadSubmit} className="app-card p-3.5 space-y-2.5">
          {uploadError && (
            <div className="p-2.5 rounded-xl bg-[#FCE4EC] text-[#B91C1C] text-xs font-semibold">
              {uploadError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Report name"
              className="col-span-2 h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
              className="h-10 px-2.5 rounded-xl border border-[#EAE6F2] bg-white text-xs font-semibold"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="h-10 px-2.5 rounded-xl border border-[#EAE6F2] font-mono-num text-xs"
            />
          </div>

          <input
            type="text"
            value={doctorOrHospital}
            onChange={(e) => setDoctorOrHospital(e.target.value)}
            placeholder="Lab or doctor (optional)"
            className="w-full h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
          />

          <div className="p-2.5 rounded-xl bg-[#FAFAFC] border border-dashed border-[#7C4DAD]/40 flex items-center justify-between gap-2">
            <span className="text-xs text-[#626273] truncate">
              {selectedFile ? selectedFile.name : 'Attach PDF or photo'}
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-3 rounded-lg bg-white border border-[#EAE6F2] text-[11px] font-semibold text-[#7C4DAD] shrink-0"
            >
              Choose
            </button>
          </div>

          <textarea
            rows={2}
            value={extractedText}
            onChange={(e) => setExtractedText(e.target.value)}
            placeholder="Optional key values for AI summary"
            className="w-full p-2.5 rounded-xl border border-[#EAE6F2] text-xs"
          />

          {uploadProgress !== null && (
            <div className="w-full h-2 rounded-full bg-[#F0E7FA] overflow-hidden">
              <div className="h-full bg-[#7C4DAD] transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full h-10 rounded-xl bg-[#7C4DAD] text-white font-semibold text-xs"
          >
            {saving ? 'Saving...' : 'Save Report'}
          </button>
        </form>
      )}

      {/* Horizontal Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {(['All', ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`shrink-0 h-8 px-3 rounded-xl text-xs font-semibold border ${
              filterCat === cat
                ? 'bg-[#7C4DAD] text-white border-[#7C4DAD]'
                : 'bg-white text-[#626273] border-[#EAE6F2]'
            }`}
          >
            {cat.replace(' Reports', '').replace(' Documents', '')}
          </button>
        ))}
      </div>

      {explainError && (
        <div className="p-2.5 rounded-xl bg-[#FCE4EC] text-[#B91C1C] text-xs font-semibold">
          {explainError}
        </div>
      )}

      {/* Compact Visual Gallery Cards */}
      {filteredDocs.length === 0 ? (
        <div className="app-card p-6 text-center space-y-1">
          <FolderOpen className="w-7 h-7 text-[#7C4DAD] mx-auto" />
          <p className="text-sm font-bold text-[#292638]">No reports saved</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-2.5">
          {filteredDocs.map((doc) => {
            const { icon: CatIcon, bg } = getCategoryStyle(doc.category);
            const aiOpen = expandedAiId === doc.id;
            return (
              <article key={doc.id} className="app-card p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${bg}`}>
                      <CatIcon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#292638] truncate">{doc.title}</h3>
                      <p className="text-[11px] text-[#626273] truncate">
                        {doc.examDate}
                        {doc.doctorOrHospital ? ` · ${doc.doctorOrHospital}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {doc.downloadUrl && (
                      <>
                        <a
                          href={doc.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="View file"
                          className="w-8 h-8 rounded-lg bg-[#E1F0FF] text-[#1D63B8] flex items-center justify-center"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={doc.downloadUrl}
                          download
                          aria-label="Download file"
                          className="w-8 h-8 rounded-lg bg-[#DDF5E8] text-[#147A50] flex items-center justify-center"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </>
                    )}
                    {canDelete && onDeleteDocument && (
                      <button
                        type="button"
                        onClick={() => onDeleteDocument(doc.id)}
                        aria-label="Delete"
                        className="w-8 h-8 rounded-lg text-[#626273] hover:text-[#D32F2F] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Collapsible AI Summary */}
                {doc.aiExplanation ? (
                  <div className="pt-1 border-t border-[#EAE6F2]">
                    <button
                      type="button"
                      onClick={() => setExpandedAiId(aiOpen ? null : doc.id)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-[#7C4DAD] py-1"
                    >
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Summary
                      </span>
                      {aiOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {aiOpen && (
                      <p className="text-xs text-[#292638] whitespace-pre-line leading-relaxed pt-1">
                        {doc.aiExplanation}
                      </p>
                    )}
                  </div>
                ) : canEdit ? (
                  <div className="pt-1.5 border-t border-[#EAE6F2] flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-[#626273] cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={Boolean(explainConsent[doc.id])}
                        onChange={(e) =>
                          setExplainConsent((prev) => ({ ...prev, [doc.id]: e.target.checked }))
                        }
                        className="w-3.5 h-3.5 accent-[#7C4DAD] shrink-0"
                      />
                      <span className="truncate">Consent AI summary</span>
                    </label>
                    <button
                      type="button"
                      disabled={!explainConsent[doc.id] || explainingId === doc.id}
                      onClick={() => handleExplainDocument(doc)}
                      className="h-8 px-2.5 rounded-lg bg-[#F0E7FA] text-[#7C4DAD] text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-45 shrink-0"
                    >
                      <Sparkles className="w-3 h-3" />
                      {explainingId === doc.id ? '...' : 'Explain'}
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {/* Floating Upload Action Button */}
      {canEdit && !showUpload && (
        <button
          type="button"
          onClick={() => setShowUpload(true)}
          aria-label="Upload report"
          className="no-print fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-20 w-12 h-12 rounded-full bg-[#7C4DAD] text-white shadow-lg flex items-center justify-center hover:bg-[#6A3FA0] active:scale-95"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}
