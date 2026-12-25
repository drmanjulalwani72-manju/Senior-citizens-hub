import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { getTodayDateKey } from '../../lib/careStore';
import type { DocumentCategory, MedicalDocument } from '../../types/care';

const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'Prescriptions',
  'Blood Test Reports',
  'Urine Test Reports',
  'ECG Reports',
  'Echocardiography Reports',
  'X-Rays',
  'CT Scan Reports',
  'MRI Reports',
  'Ultrasound Reports',
  'Eye Examination Reports',
  'Dental Records',
  'Hearing Assessment Reports',
  'Hospital Discharge Summaries',
  'Surgery Records',
  'Insurance Documents',
  'Vaccination Records',
  'Other Documents',
];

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
  const { speakText } = useAccessibility();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [showAdd, setShowAdd] = useState(false);

  // Add form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Blood Test Reports');
  const [examDate, setExamDate] = useState(getTodayDateKey());
  const [doctorOrHospital, setDoctorOrHospital] = useState('');
  const [reportText, setReportText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  // AI Explainer state
  const [explainDocId, setExplainDocId] = useState<string | null>(null);
  const [explainInput, setExplainInput] = useState('');
  const [aiConsent, setAiConsent] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [savedExplainMsg, setSavedExplainMsg] = useState<string | null>(null);

  const filtered = documents.filter((d) => {
    const matchesCat = categoryFilter === 'All' || d.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q) ||
      (d.doctorOrHospital || '').toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setFormError(null);
    setUploadProgress(selectedFile ? 5 : null);
    try {
      await onAddDocument(
        {
          title: title.trim(),
          category,
          examDate: examDate || getTodayDateKey(),
          doctorOrHospital: doctorOrHospital.trim() || undefined,
          extractedText: reportText.trim() || undefined,
          uploadedByUid: currentUid,
          uploadedByName: currentName,
        },
        selectedFile,
        (pct) => setUploadProgress(pct)
      );
      setTitle('');
      setDoctorOrHospital('');
      setReportText('');
      setSelectedFile(null);
      setUploadProgress(null);
      setShowAdd(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save document.');
    } finally {
      setSaving(false);
    }
  };

  const openExplainer = (docItem: MedicalDocument) => {
    setExplainDocId(docItem.id);
    setExplainInput(docItem.extractedText || '');
    setAiResult(docItem.aiExplanation || null);
    setAiConsent(false);
    setAiError(null);
    setSavedExplainMsg(null);
  };

  const runAiExplanation = async (docItem: MedicalDocument) => {
    if (!aiConsent || !explainInput.trim()) return;
    setAiBusy(true);
    setAiError(null);
    setSavedExplainMsg(null);
    try {
      const token = getIdToken ? await getIdToken() : null;
      const res = await fetch('/api/ai/explain-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          reportTitle: docItem.title,
          category: docItem.category,
          examDate: docItem.examDate,
          reportText: explainInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI explanation is temporarily unavailable.');
      setAiResult(data.explanation);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not explain report right now.');
    } finally {
      setAiBusy(false);
    }
  };

  const saveExplanationToDoc = async (docItem: MedicalDocument) => {
    if (!aiResult) return;
    await onUpdateDocument(docItem.id, {
      extractedText: explainInput.trim() || undefined,
      aiExplanation: aiResult,
    });
    setSavedExplainMsg('Plain-English explanation saved to this document.');
  };

  const activeExplainDoc = documents.find((d) => d.id === explainDocId) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
            My Medical File
          </h1>
          <p className="text-[#5B5366] text-base">
            Store prescriptions and test reports privately—and get simple English explanations.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A]"
          >
            <Plus className="w-5 h-5" />
            {showAdd ? 'Close Form' : 'Upload Report'}
          </button>
        )}
      </div>

      {/* Upload Form */}
      {showAdd && canEdit && (
        <form
          onSubmit={handleUploadSubmit}
          className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#1F1B24]">Add Medical Document</h2>
          {formError && (
            <div className="p-3.5 rounded-xl bg-[#D32F2F]/10 text-[#8E1C1C] text-sm font-medium">
              {formError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Document Name *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fasting Blood Sugar & HbA1c"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
              >
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Test / Visit Date</label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Doctor or Lab (Optional)</label>
              <input
                type="text"
                value={doctorOrHospital}
                onChange={(e) => setDoctorOrHospital(e.target.value)}
                placeholder="e.g. Dr. Mehta / Metropolis Lab"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Attach PDF or Photo (Optional, max 10 MB — private storage)
            </label>
            <label className="flex items-center gap-3 min-h-[52px] px-4 rounded-xl border border-dashed border-[#6A1B9A]/40 bg-[#FAF9F6] cursor-pointer hover:bg-[#F7F2FC]">
              <Upload className="w-5 h-5 text-[#6A1B9A] shrink-0" />
              <span className="text-sm text-[#1F1B24] truncate">
                {selectedFile ? selectedFile.name : 'Choose a PDF or photo from your device'}
              </span>
              <input
                type="file"
                accept=".pdf,image/*"
                className="hidden"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            </label>
            {isDemo && selectedFile && (
              <p className="text-xs text-[#5B5366] mt-1">
                Demo mode keeps file references in browser memory only.
              </p>
            )}
            {uploadProgress !== null && (
              <p className="text-xs font-semibold text-[#00897B] mt-1">
                Uploading privately: {uploadProgress}%
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Key Printed Values (Optional — helps AI explain the report in plain English)
            </label>
            <textarea
              rows={3}
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              placeholder="e.g. HbA1c: 6.9% (Ref: <5.7%), Fasting Sugar: 124 mg/dL (Ref: 70-99)"
              className="w-full p-3 rounded-xl border border-[#E5DFEC] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[48px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A] disabled:opacity-60"
          >
            {saving ? 'Saving Privately...' : 'Save to Medical File'}
          </button>
        </form>
      )}

      {/* AI Medical Report Explainer Card */}
      {activeExplainDoc && (
        <div className="bg-[#F7F2FC] border border-[#6A1B9A]/30 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#6A1B9A]" />
              <h2 className="font-display text-xl font-bold text-[#1F1B24]">
                AI Report Explainer — {activeExplainDoc.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setExplainDocId(null)}
              className="text-sm font-semibold text-[#5B5366] hover:text-[#1F1B24]"
            >
              Close
            </button>
          </div>

          <p className="text-sm text-[#5B5366]">
            Check or type the printed values from your report below. AI never guesses unreadable numbers or diagnoses conditions.
          </p>

          <textarea
            rows={4}
            value={explainInput}
            onChange={(e) => setExplainInput(e.target.value)}
            placeholder="Type or confirm key numbers printed on the report (e.g. HbA1c 6.9%, LDL 112 mg/dL, Reference range...)"
            className="w-full p-3.5 rounded-xl border border-[#E5DFEC] bg-white text-sm"
          />

          <label className="flex items-start gap-2.5 text-sm text-[#1F1B24] cursor-pointer">
            <input
              type="checkbox"
              checked={aiConsent}
              onChange={(e) => setAiConsent(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#6A1B9A]"
            />
            <span>
              I confirm these values are accurate and authorize Care Companion AI to explain them for general education (not a medical diagnosis).
            </span>
          </label>

          {aiError && (
            <p className="text-sm text-[#8E1C1C] bg-[#D32F2F]/10 p-3 rounded-xl">{aiError}</p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!aiConsent || !explainInput.trim() || aiBusy}
              onClick={() => runAiExplanation(activeExplainDoc)}
              className="min-h-[46px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold text-sm hover:bg-[#53147A] disabled:opacity-50"
            >
              {aiBusy ? 'Explaining...' : 'Explain in Simple English'}
            </button>

            {aiResult && canEdit && (
              <button
                type="button"
                onClick={() => saveExplanationToDoc(activeExplainDoc)}
                className="min-h-[46px] px-5 rounded-xl bg-[#00897B] text-white font-semibold text-sm hover:opacity-95"
              >
                Save Explanation to File
              </button>
            )}
          </div>

          {savedExplainMsg && (
            <p className="text-sm font-medium text-[#0B4F46] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {savedExplainMsg}
            </p>
          )}

          {aiResult && (
            <div className="bg-white border border-[#E5DFEC] rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#6A1B9A]">Plain-English Summary</span>
                <button
                  type="button"
                  onClick={() => speakText(aiResult)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6A1B9A]"
                >
                  <Volume2 className="w-4 h-4" />
                  Read Aloud
                </button>
              </div>
              <p className="text-sm text-[#1F1B24] whitespace-pre-line leading-relaxed">
                {aiResult}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5B5366] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by report name, doctor, or lab..."
            className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#E5DFEC] text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[46px] px-4 rounded-xl border border-[#E5DFEC] bg-white text-sm font-medium"
        >
          <option value="All">All Categories ({documents.length})</option>
          {DOCUMENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Document List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-8 text-center">
            <FileText className="w-8 h-8 text-[#6A1B9A]/60 mx-auto mb-2" />
            <p className="text-[#5B5366] text-base">
              No medical documents found yet. Tap <strong>Upload Report</strong> to store prescriptions or test reports safely.
            </p>
          </div>
        ) : (
          filtered.map((docItem) => (
            <div
              key={docItem.id}
              className="bg-white border border-[#E5DFEC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                {renamingId === docItem.id ? (
                  <div className="flex items-center gap-2 mb-1">
                    <input
                      type="text"
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      className="flex-1 min-h-[40px] px-3 rounded-lg border border-[#6A1B9A] text-sm"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (renameText.trim()) {
                          await onUpdateDocument(docItem.id, { title: renameText.trim() });
                        }
                        setRenamingId(null);
                      }}
                      className="min-h-[40px] px-3 rounded-lg bg-[#6A1B9A] text-white text-xs font-semibold"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <p className="font-display font-bold text-lg text-[#1F1B24] truncate">
                    {docItem.title}
                  </p>
                )}
                <p className="text-sm text-[#5B5366]">
                  {docItem.category} · <span className="font-mono-num">{docItem.examDate}</span>
                  {docItem.doctorOrHospital ? ` · ${docItem.doctorOrHospital}` : ''}
                </p>
                {docItem.aiExplanation && (
                  <p className="text-xs font-semibold text-[#00897B] mt-1">
                    Plain-English explanation saved
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openExplainer(docItem)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[#EDE0F7] text-[#6A1B9A] text-xs font-semibold hover:opacity-90"
                >
                  <Sparkles className="w-4 h-4" />
                  Explain with AI
                </button>

                {docItem.downloadUrl && (
                  <a
                    href={docItem.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] text-xs font-semibold text-[#1F1B24]"
                  >
                    <Download className="w-4 h-4 text-[#00897B]" />
                    Open File
                  </a>
                )}

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(docItem.id);
                      setRenameText(docItem.title);
                    }}
                    aria-label="Rename document"
                    className="min-w-[42px] min-h-[42px] rounded-xl border border-[#E5DFEC] flex items-center justify-center text-[#5B5366] hover:text-[#6A1B9A]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                )}

                {canDelete && onDeleteDocument && (
                  <button
                    type="button"
                    onClick={() => onDeleteDocument(docItem.id)}
                    aria-label="Delete document"
                    className="min-w-[42px] min-h-[42px] rounded-xl border border-[#E5DFEC] flex items-center justify-center text-[#D32F2F]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
