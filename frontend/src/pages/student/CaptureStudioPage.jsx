import { useState, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  RotateCw,
  Crop,
  Sparkles,
  CheckCircle2,
  X,
  FileImage,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { studentApi } from '@/services/roleApi';
import {
  PageHeader,
  ConsolePanel,
  Button,
  Badge,
  inputClass,
  labelClass,
} from '@/components/ui/Primitives';
import { SUBJECTS } from '@/constants/taxonomy';
import { cn } from '@/utils/helpers';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MISTAKE_REASONS = [
  { id: 'CONCEPTUAL_GAP', label: 'Concept gap', apiValue: 'concept_gap' },
  { id: 'CALCULATION_ERROR', label: 'Silly mistake', apiValue: 'silly_mistake' },
  { id: 'FORMULA_RECALL', label: 'Forgot formula', apiValue: 'forgot_formula' },
  { id: 'TIME_PRESSURE', label: 'Ran out of time', apiValue: 'ran_out_of_time' },
];

const CAPTURE_DRAFT_KEY = 'mindtrace.capture-draft.v1';
const CAPTURE_SOURCE_DB = 'mindtrace-capture-sources';
const CAPTURE_SOURCE_STORE = 'drafts';

function openCaptureSourceDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('Browser storage is unavailable.')); return; }
    const request = indexedDB.open(CAPTURE_SOURCE_DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(CAPTURE_SOURCE_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open capture storage.'));
  });
}

async function readCaptureSources() {
  const db = await openCaptureSourceDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(CAPTURE_SOURCE_STORE, 'readonly').objectStore(CAPTURE_SOURCE_STORE).get('active');
    request.onsuccess = () => { db.close(); resolve(Array.isArray(request.result) ? request.result : []); };
    request.onerror = () => { db.close(); reject(request.error || new Error('Could not restore capture files.')); };
  });
}

async function writeCaptureSources(pages) {
  const db = await openCaptureSourceDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CAPTURE_SOURCE_STORE, 'readwrite');
    if (pages.length) tx.objectStore(CAPTURE_SOURCE_STORE).put(pages, 'active');
    else tx.objectStore(CAPTURE_SOURCE_STORE).delete('active');
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error('Could not save capture files.')); };
  });
}

async function transformCaptureImage(dataUrl, rotation, crop) {
  if (!rotation && !crop) return dataUrl;
  const image = new Image(); image.src = dataUrl; await image.decode();
  const angle = ((rotation % 360) + 360) % 360;
  const swap = angle === 90 || angle === 270;
  const width = swap ? image.height : image.width;
  const height = swap ? image.width : image.height;
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d');
  context.translate(width / 2, height / 2); context.rotate(angle * Math.PI / 180);
  const cropWidth = crop ? image.width / 1.25 : image.width;
  const cropHeight = crop ? image.height / 1.25 : image.height;
  context.drawImage(image, (image.width - cropWidth) / 2, (image.height - cropHeight) / 2, cropWidth, cropHeight, -image.width / 2, -image.height / 2, image.width, image.height);
  return canvas.toDataURL('image/jpeg', 0.88);
}

function readCaptureDraft() {
  try {
    const value = sessionStorage.getItem(CAPTURE_DRAFT_KEY);
    return value ? JSON.parse(value) : {};
  } catch {
    return {};
  }
}

function writeCaptureDraft(draft) {
  try {
    sessionStorage.setItem(CAPTURE_DRAFT_KEY, JSON.stringify({ ...draft, updatedAt: Date.now() }));
  } catch {
    // The analysis result is also held in memory; storage can be unavailable in private browsing.
  }
}

export function CaptureStudioPage() {
  const [initialDraft] = useState(readCaptureDraft);
  const queryClient = useQueryClient();
  const aiUsageQuery = useQuery({ queryKey: ['student-ai-image-usage'], queryFn: studentApi.aiImageUsage, staleTime: 15000 });
  const navigate = useNavigate();
  const chapters = useAppStore((s) => s.chapters);
  const addMistake = useAppStore((s) => s.addMistake);
  const pushToast = useAppStore((s) => s.pushToast);

  // Image State
  const [imageSrc, setImageSrc] = useState(null);
  const [sourcePages, setSourcePages] = useState([]);
  const [selectedPages, setSelectedPages] = useState(Array.isArray(initialDraft.selectedPages) ? initialDraft.selectedPages : []);
  const [sourcePagesReady, setSourcePagesReady] = useState(false);
  const [fileName, setFileName] = useState(initialDraft.fileName || '');
  const [origSizeKb, setOrigSizeKb] = useState(initialDraft.origSizeKb || 0);
  const [rotation, setRotation] = useState(0);
  const [cropped, setCropped] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);
  const saveRequestRef = useRef(initialDraft.saveRequest || null);

  // Form State
  const [subjectId, setSubjectId] = useState(initialDraft.subjectId || '');
  const [chapterId, setChapterId] = useState(initialDraft.chapterId || '');
  const [manualChapter, setManualChapter] = useState(initialDraft.manualChapter || '');
  const [question, setQuestion] = useState(initialDraft.question || '');
  const [studentAnswer, setStudentAnswer] = useState(initialDraft.studentAnswer || '');
  const [correctAnswer, setCorrectAnswer] = useState(initialDraft.correctAnswer || '');
  const [category, setCategory] = useState(initialDraft.category || '');
  const [source, setSource] = useState(initialDraft.source || '');

  // AI analysis state
  const [processing, setProcessing] = useState(Boolean(initialDraft.processing));
  const [ocrMeta, setOcrMeta] = useState(initialDraft.ocrMeta || (initialDraft.aiResult ? { warning: 'Restored your previous analysis draft.' } : null));
  const [aiResult, setAiResult] = useState(initialDraft.aiResult || null);
  const [reviewQuestions, setReviewQuestions] = useState(initialDraft.reviewQuestions || initialDraft.aiResult?.questions || []);
  const [explanationLanguage, setExplanationLanguage] = useState(initialDraft.explanationLanguage || 'English');
  const [saving, setSaving] = useState(false);

  const filteredChapters = chapters.filter((c) => c.subjectId === subjectId);
  const hasOfficialSyllabus = chapters.length > 0;
  const availableSubjectIds = hasOfficialSyllabus
    ? [...new Set(chapters.map((chapter) => chapter.subjectId))]
    : SUBJECTS.map((subject) => subject.id);

  useEffect(() => {
    writeCaptureDraft({
      fileName, origSizeKb, subjectId, chapterId, manualChapter, question, studentAnswer, correctAnswer,
      category, source, processing, ocrMeta, aiResult, explanationLanguage,
      selectedPages, saveRequest: saveRequestRef.current, reviewQuestions,
    });
  }, [fileName, origSizeKb, subjectId, chapterId, manualChapter, question, studentAnswer, correctAnswer, category, source, processing, ocrMeta, aiResult, explanationLanguage, selectedPages, reviewQuestions]);

  useEffect(() => {
    let active = true;
    readCaptureSources().then((pages) => {
      if (!active) return;
      setSourcePages(pages);
      const restoredSelection = (Array.isArray(initialDraft.selectedPages) ? initialDraft.selectedPages : []).filter((index) => index >= 0 && index < pages.length).slice(0, 3);
      setSelectedPages(restoredSelection);
      setImageSrc(pages[restoredSelection[0] ?? 0]?.dataUrl || null);
    }).catch(() => {}).finally(() => { if (active) setSourcePagesReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (sourcePagesReady) writeCaptureSources(sourcePages).catch(() => {});
  }, [sourcePages, sourcePagesReady]);

  useEffect(() => {
    const markInterrupted = () => {
      if (processing) {
        writeCaptureDraft({
          fileName, origSizeKb, subjectId, chapterId, manualChapter, question, studentAnswer, correctAnswer,
          category, source, processing: false, aiResult, explanationLanguage,
          ocrMeta: { warning: 'The page was refreshed during analysis. Your draft is saved; run analysis again.', progress: null },
        });
      }
    };
    window.addEventListener('pagehide', markInterrupted);
    return () => window.removeEventListener('pagehide', markInterrupted);
  }, [processing, fileName, origSizeKb, subjectId, chapterId, manualChapter, question, studentAnswer, correctAnswer, category, source, aiResult, explanationLanguage]);

  // If this page is reopened while a request is still running in the previous
  // component instance, pick up its result as soon as that request checkpoints it.
  useEffect(() => {
    if (!processing) return undefined;
    const timer = window.setInterval(() => {
      const draft = readCaptureDraft();
      if (draft.processing) return;
      setQuestion(draft.question || '');
      setStudentAnswer(draft.studentAnswer || '');
      setCorrectAnswer(draft.correctAnswer || '');
      setSubjectId(draft.subjectId || '');
      setChapterId(draft.chapterId || '');
      setManualChapter(draft.manualChapter || '');
      setCategory(draft.category || '');
      setSource(draft.source || '');
      setAiResult(draft.aiResult || null);
      setOcrMeta(draft.ocrMeta || null);
      setProcessing(false);
    }, 700);
    return () => window.clearInterval(timer);
  }, [processing]);

  const loadImageFile = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    if (files.some((file) => file.size > 20 * 1024 * 1024)) { pushToast({ title: 'File too large', message: 'Each file must be 20 MB or smaller.', tone: 'warning' }); return; }
    try {
      const pages = [];
      for (const file of files) {
        if (file.type.startsWith('image/')) {
          const url = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
          const image = new Image(); image.src = url; await image.decode();
          const canvas = document.createElement('canvas'); const scale = Math.min(1, 2200 / Math.max(image.width, image.height)); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
          canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
          pages.push({ name: file.name, dataUrl: canvas.toDataURL('image/jpeg', 0.88), kind: 'image' });
        } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          const pdf = await getDocument({ data: new Uint8Array(await file.arrayBuffer()), useWorkerFetch: false, isEvalSupported: false }).promise;
          try {
            if (pdf.numPages > 30) throw new Error(`${file.name} has more than 30 pages. Split it before uploading.`);
            for (let n = 1; n <= pdf.numPages; n += 1) {
              const page = await pdf.getPage(n);
              const viewport = page.getViewport({ scale: 1.4 });
              const canvas = document.createElement('canvas');
              canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
              const context = canvas.getContext('2d', { alpha: false });
              if (!context) throw new Error(`Could not prepare the canvas for ${file.name}, page ${n}.`);
              context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
              const renderTask = page.render({ canvas, canvasContext: context, viewport, background: '#ffffff' });
              await renderTask.promise;
              pages.push({ name: `${file.name} · page ${n}`, dataUrl: canvas.toDataURL('image/jpeg', 0.82), kind: 'pdf' });
              page.cleanup();
              canvas.width = 0; canvas.height = 0;
            }
          } finally { await pdf.destroy(); }
        } else throw new Error(`${file.name}: upload an image or PDF.`);
      }
      if (sourcePages.length + pages.length > 30) throw new Error('A capture supports up to 30 image/PDF pages.');
      const offset = sourcePages.length; const combined = [...sourcePages, ...pages];
      setSourcePages(combined);
      setSelectedPages((selected) => {
        const next = selected.slice(0, 3);
        pages.forEach((page, index) => { if ((page.kind === 'image' || (!next.length && page.kind === 'pdf')) && next.length < 3) next.push(offset + index); });
        return next;
      });
      setImageSrc(pages.find((page) => page.kind === 'image')?.dataUrl || combined[0]?.dataUrl || null);
      setFileName([...files.map((file) => file.name)].join(', ')); setOrigSizeKb((size) => size + Math.round(files.reduce((sum, file) => sum + file.size, 0) / 1024));
      setAiResult(null); setCorrectAnswer(''); setCategory(''); setRotation(0); setCropped(false);
      setOcrMeta({ warning: 'Select up to 3 images or PDF pages for vision analysis.' });
    } catch (error) { pushToast({ title: 'Could not read file', message: error.message, tone: 'warning' }); }
  };

  const moveSourcePage = (from, delta) => {
    const to = from + delta;
    if (to < 0 || to >= sourcePages.length) return;
    setSourcePages((items) => { const next = [...items]; [next[from], next[to]] = [next[to], next[from]]; return next; });
    setSelectedPages((items) => items.map((index) => index === from ? to : index === to ? from : index));
  };

  const removeSourcePage = (index) => {
    const removed = sourcePages[index];
    const nextPages = sourcePages.filter((_, pageIndex) => pageIndex !== index);
    const nextSelection = selectedPages.filter((item) => item !== index).map((item) => item > index ? item - 1 : item);
    setSourcePages(nextPages);
    setSelectedPages(nextSelection);
    if (imageSrc === removed?.dataUrl) setImageSrc(nextPages[nextSelection[0] ?? 0]?.dataUrl || null);
    setAiResult(null);
  };

  const toggleSelectedPage = (index) => {
    const next = selectedPages.includes(index) ? selectedPages.filter((item) => item !== index) : [...selectedPages, index];
    setSelectedPages(next);
    if (next.includes(index)) setImageSrc(sourcePages[index]?.dataUrl || imageSrc);
    else if (imageSrc === sourcePages[index]?.dataUrl) setImageSrc(sourcePages[next[0] ?? 0]?.dataUrl || null);
    setAiResult(null);
  };

  const runAiPreview = async () => {
    if (sourcePages.length && !selectedPages.length) {
      pushToast({ title: 'Select a page', message: 'Choose at least one image or PDF page to analyze.', tone: 'warning' }); return;
    }
    if (!question.trim() && !imageSrc) {
      pushToast({ title: 'Question required', message: 'Upload an image or enter question text before running analysis.', tone: 'warning' });
      return;
    }
    const draftBeforeAnalysis = {
      fileName, origSizeKb, subjectId, chapterId, manualChapter, question, studentAnswer, correctAnswer,
      category, source, explanationLanguage, aiResult,
    };
    setProcessing(true);
    writeCaptureDraft({ ...draftBeforeAnalysis, processing: true, ocrMeta: { warning: 'Analysis is running. You can navigate away and return to this draft.', progress: 45 } });
    try {
      if (imageSrc?.startsWith('data:')) {
        setOcrMeta({ warning: 'Analyzing the original image?', progress: 45 });
      }
      const chosen = selectedPages.slice(0, 3).map((index) => sourcePages[index]).filter(Boolean);
      const images = await Promise.all(chosen.map(async ({ name, dataUrl }) => ({ name, imageBase64: (await transformCaptureImage(dataUrl, rotation, cropped)).split(',')[1], mimeType: 'image/jpeg' })));
      if (!images.length && imageSrc?.startsWith('data:')) images.push({ name: fileName, imageBase64: imageSrc.split(',')[1], mimeType: 'image/jpeg' });
      const res = await studentApi.analyzeMistake({
        questionText: question,
        studentAnswer,
        correctAnswer,
        explanationLanguage,
        ...(images.length ? { images } : {}),
      });
      const chapterMatch = chapters.find((chapter) => chapter.id === res.syllabusId);
      if (res.questionText) setQuestion(res.questionText);
      if (res.studentAnswer && !studentAnswer.trim()) setStudentAnswer(res.studentAnswer);
      setCorrectAnswer(res.correctAnswer || '');
      if (chapterMatch) {
        setSubjectId(chapterMatch.subjectId);
        setChapterId(chapterMatch.id);
      } else {
        setSubjectId('');
        setChapterId('');
      }
      setCategory('');
      setAiResult(res);
      const extractedQuestions = (res.questions?.length ? res.questions : [{ questionText: res.questionText, studentAnswer: res.studentAnswer, answerAssessment: res.answerAssessment, correctAnswer: res.correctAnswer, stepByStepSolution: res.stepByStepSolution, conceptExplanation: res.conceptExplanation || res.explanation, diagnosis: res.diagnosis, mistakeTypes: res.mistakeTypes }]).map((item, index) => ({ ...item, id: `question-${index + 1}`, selected: item.answerAssessment !== 'Correct' }));
      setReviewQuestions(extractedQuestions);
      setOcrMeta({ warning: `Analysis complete in ${res.analysisDurationMs || 0} ms.`, progress: 100 });
      writeCaptureDraft({
        ...draftBeforeAnalysis,
        question: res.questionText || question,
        studentAnswer: res.studentAnswer || studentAnswer,
        correctAnswer: res.correctAnswer || '',
        subjectId: chapterMatch?.subjectId || '',
        chapterId: chapterMatch?.id || '',
        category: '',
        aiResult: res,
        reviewQuestions: extractedQuestions,
        processing: false,
        ocrMeta: { warning: `Analysis complete in ${res.analysisDurationMs || 0} ms.`, progress: 100 },
      });
      await queryClient.invalidateQueries({ queryKey: ['student-ai-image-usage'] });
    pushToast({
      title: 'AI analysis complete',
      message: 'Your question was analyzed successfully.',
      tone: 'success',
    });
  } catch (error) {
    const warning = error.message || 'Analysis could not be completed. Please try again.';
    setOcrMeta({ warning, progress: null });
    writeCaptureDraft({ ...draftBeforeAnalysis, processing: false, ocrMeta: { warning, progress: null } });
    pushToast({ title: 'Analysis unavailable', message: warning, tone: 'warning' });
  } finally {
    setProcessing(false);
  }
};

const handleSave = async (e) => {
  e.preventDefault();
  if (!question.trim()) {
    pushToast({ title: 'Missing question', message: 'Provide question text before saving.', tone: 'warning' });
    return;
  }
  if (!aiResult) {
    pushToast({ title: 'Run AI analysis first', message: 'Review the generated answer, explanation, and diagnosis before saving.', tone: 'warning' });
    return;
  }
  if (!category) {
    pushToast({ title: 'Choose a mistake reason', message: 'Select one reason before saving this record.', tone: 'warning' });
    return;
  }
  if (!correctAnswer.trim() || !aiResult.stepByStepSolution?.trim() || !aiResult.explanation.trim() || !aiResult.diagnosis.trim()) {
    pushToast({ title: 'Complete the AI review', message: 'Add a correct answer, solution steps, explanation, and diagnosis before saving.', tone: 'warning' });
    return;
  }
  setSaving(true);
  const chObj = chapters.find((c) => c.id === chapterId);
  const selectedSubject = SUBJECTS.find((subject) => subject.id === subjectId);
  const chapterName = chObj?.name || (!hasOfficialSyllabus ? manualChapter.trim() : '');
  if ((!chObj && hasOfficialSyllabus) || !selectedSubject || !chapterName) {
    setSaving(false);
    pushToast({ title: 'Choose a chapter', message: 'Select an official chapter or enter the chapter name for this subject.', tone: 'warning' });
    return;
  }
  try {
    const selectedSources = selectedPages.slice(0, 3).map((index) => sourcePages[index]).filter(Boolean);
    const fingerprint = JSON.stringify([question, studentAnswer, correctAnswer, chapterId, category, selectedSources.map((item) => item.name)]);
    if (saveRequestRef.current?.fingerprint !== fingerprint) saveRequestRef.current = { fingerprint, key: crypto.randomUUID() };
    writeCaptureDraft({ fileName, origSizeKb, subjectId, chapterId, manualChapter, question, studentAnswer, correctAnswer, category, source, explanationLanguage, aiResult, selectedPages, saveRequest: saveRequestRef.current });
    const saved = await studentApi.createMistake({
      idempotencyKey: saveRequestRef.current.key,
      ...(chObj?.id ? { syllabusId: chObj.id } : {}),
      manualChapterEntry: !hasOfficialSyllabus,
      subject: chObj?.subject || selectedSubject.name,
      chapter: chapterName,
      questionText: question.trim(),
      studentAnswer: studentAnswer.trim(),
      correctAnswer: correctAnswer.trim(),
      options: aiResult.options || [],
      equations: aiResult.equations || [],
      diagramDescription: aiResult.diagramDescription || '',
      uncertaintyFlags: aiResult.uncertaintyFlags || [],
      mistakeTypes: aiResult.mistakeTypes || [],
      stepByStepSolution: aiResult.stepByStepSolution || '',
      conceptExplanation: aiResult.conceptExplanation || aiResult.explanation || '',
      diagnosis: aiResult.diagnosis.trim(),
      explanation: aiResult.explanation.trim(),
      explanationLanguage,
      source: source.trim(),
      category: MISTAKE_REASONS.find((reason) => reason.id === category)?.apiValue || 'concept_gap',
      ...(selectedSources.length ? { images: selectedSources.map(({ name, dataUrl }) => ({ name, imageBase64: dataUrl.split(',')[1], mimeType: 'image/jpeg' })) } : imageSrc?.startsWith('data:') ? { imageBase64: imageSrc.split(',')[1], mimeType: 'image/jpeg' } : {}),
    });
    const created = addMistake({
      id: saved._id,
      subjectId,
      chapterId: saved.syllabusId || chapterId || chapterName,
      topic: saved.chapter,
      question: saved.questionText || question.trim(),
      studentAnswer: saved.studentAnswer || studentAnswer.trim() || 'Not recorded',
      correctAnswer: saved.correctAnswer || correctAnswer.trim() || 'Verify reference solution',
      answerAssessment: saved.answerAssessment || aiResult.answerAssessment || 'Unclear',
      category,
      severity: category === 'CONCEPTUAL_GAP' ? 'HIGH' : 'MEDIUM',
      source: source.trim() || 'Capture Studio',
      diagnosis: saved.diagnosis || saved.explanation,
      explanation: saved.explanation || '',
      stepByStepSolution: saved.stepByStepSolution || '',
      relatedConcepts: [saved.chapter],
    });
    try { sessionStorage.removeItem(CAPTURE_DRAFT_KEY); } catch { /* Draft storage may be unavailable. */ }
    await writeCaptureSources([]).catch(() => {});
    saveRequestRef.current = null;
    navigate(`/app/mistakes/${created.id}`);
  } catch (error) {
    pushToast({ title: 'Could not save mistake', message: error.message, tone: 'error' });
  } finally { setSaving(false); }
};

const compressedEstimate = origSizeKb ? Math.max(24, Math.round(origSizeKb * (cropped ? 0.34 : 0.48))) : 0;
const saveRequirements = [
  !aiResult && 'Run analysis first',
  hasOfficialSyllabus ? (!chapterId && 'select the syllabus chapter') : (!manualChapter.trim() && 'enter the chapter name'),
  !category && 'choose one mistake reason',
  !correctAnswer.trim() && 'add the correct answer',
  !aiResult?.stepByStepSolution?.trim() && 'complete the solution steps',
  !aiResult?.explanation?.trim() && 'complete the concept explanation',
  !aiResult?.diagnosis?.trim() && 'complete the diagnosis',
].filter(Boolean);

return (
  <div className="space-y-5">
    <PageHeader
      eyebrow="CAPTURE / STUDIO"
      badge={<Badge tone="cyan" dot>MULTIMODAL VISION AI</Badge>}
      title="Mistake Capture Studio"
      description="Upload a question image for vision analysis. Your draft and generated review stay available when you navigate away and return in this tab."
    />

    <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left: Image Ingestion & Manipulation */}
      <div className="xl:col-span-5 space-y-4">
        <ConsolePanel
          code="IMG-01"
          title="Visual Source & Pre-Processing"
          subtitle="Images · PDFs · select, reorder, and analyze up to 3 pages"
        >
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              loadImageFile(e.dataTransfer.files);
            }}
            className={cn(
              'border border-dashed transition-colors p-5 text-center relative min-h-[240px] flex flex-col items-center justify-center bg-void/60',
              dragActive ? 'border-signal bg-signal/5' : 'border-line-strong'
            )}
          >
            {imageSrc ? (
              <div className="w-full space-y-3">
                <div className="overflow-hidden border border-line bg-navy-950 flex items-center justify-center h-56 relative">
                  <img
                    src={imageSrc}
                    alt="Uploaded question preview"
                    className="max-h-full max-w-full object-contain transition-transform duration-200"
                    style={{
                      transform: `rotate(${rotation}deg) scale(${cropped ? 1.25 : 1})`,
                    }}
                  />
                  {processing && (
                    <div className="absolute inset-0 bg-navy-950/60 flex items-center justify-center font-mono text-xs text-cyan-intel">
                      Analyzing image with Vision AI…
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <Button size="xs" variant="subtle" onClick={() => { setRotation((r) => (r + 90) % 360); setAiResult(null); }}>
                      <RotateCw className="w-3 h-3" /> Rotate {rotation}°
                    </Button>
                    <Button size="xs" variant={cropped ? 'primary' : 'subtle'} onClick={() => { setCropped((c) => !c); setAiResult(null); }}>
                      <Crop className="w-3 h-3" /> {cropped ? 'Cropped' : 'Crop Focus'}
                    </Button>
                  </div>
                    <button
                    type="button"
                    onClick={() => {
                      setImageSrc(null);
                      setSourcePages([]);
                      setSelectedPages([]);
                      setFileName('');
                      setOcrMeta(null);
                    }}
                    className="text-ink-muted hover:text-status-error p-1"
                    aria-label="Clear image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-line font-mono text-[10px] text-ink-muted">
                  <span className="truncate flex items-center gap-1.5"><FileImage className="w-3 h-3" /> {fileName}</span>
                  <span className="text-status-success shrink-0">
                    {origSizeKb} KB → ~{compressedEstimate} KB est.
                  </span>
                </div>
                {sourcePages.length > 0 && <div className="max-h-48 space-y-1 overflow-auto text-left">{sourcePages.map((page, index) => <div key={`${page.name}-${index}`} className="flex items-center gap-2 rounded border border-line px-2 py-1 text-xs"><input type="checkbox" checked={selectedPages.includes(index)} disabled={!selectedPages.includes(index) && selectedPages.length >= 3} onChange={() => toggleSelectedPage(index)} aria-label={`Include ${page.name}`} /><button type="button" className="min-w-0 flex-1 truncate text-left text-ink-secondary hover:text-ink" onClick={() => setImageSrc(page.dataUrl)}>{page.name}</button><button type="button" disabled={index === 0} onClick={() => moveSourcePage(index, -1)} aria-label={`Move ${page.name} earlier`} className="rounded p-1 text-ink-muted disabled:opacity-30"><ArrowUp className="h-3 w-3" /></button><button type="button" disabled={index === sourcePages.length - 1} onClick={() => moveSourcePage(index, 1)} aria-label={`Move ${page.name} later`} className="rounded p-1 text-ink-muted disabled:opacity-30"><ArrowDown className="h-3 w-3" /></button><button type="button" onClick={() => removeSourcePage(index)} aria-label={`Remove ${page.name}`} className="rounded p-1 text-ink-muted hover:text-status-error"><X className="h-3 w-3" /></button></div>)}</div>}
              </div>
            ) : (
              <div className="space-y-3">
                <UploadCloud className="w-8 h-8 text-ink-muted mx-auto" />
                <div>
                  <p className="text-sm font-medium text-ink">Drop question photo here</p>
                  <p className="text-[11px] text-ink-muted mt-0.5">Select an image or PDF from your device</p>
                </div>
                <div className="flex items-center justify-center pt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf,.pdf"
                    multiple
                    className="hidden"
                    onChange={(e) => { loadImageFile(e.target.files); e.target.value = ''; }}
                    disabled={!sourcePagesReady}
                  />
                  <Button size="sm" variant="subtle" disabled={!sourcePagesReady} onClick={() => fileInputRef.current?.click()}>
                    {sourcePagesReady ? 'Add Images or PDF' : 'Restoring source…'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {ocrMeta && (
            <div className="mt-3 border border-cyan-intel/35 bg-cyan-intel/10 p-3 space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-cyan-intel">
                IMAGE STATUS
              </div>
              <p className="text-[11px] text-ink-secondary">{ocrMeta.warning}</p>
              {ocrMeta.progress != null && <div className="mt-2 h-1 overflow-hidden bg-void"><div className="h-full bg-signal transition-all" style={{ width: `${ocrMeta.progress}%` }} /></div>}
            </div>
          )}
          <div className="mt-3 flex justify-end">
            <Button size="sm" variant="primary" disabled={processing || (!imageSrc && !question.trim()) || (sourcePages.length > 0 && selectedPages.length === 0)} onClick={runAiPreview}>
              <Sparkles className="w-3.5 h-3.5" /> {processing ? 'Analyzing…' : 'Run Analysis'}
            </Button>
          </div>
        </ConsolePanel>

        {/* AI Analysis Preview Panel */}
        <ConsolePanel
          tick
          code="AI-PREVIEW"
          title="AI Question Analysis"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-[11px] text-ink-muted">
            <span>{aiUsageQuery.isLoading ? 'Checking AI usage…' : aiUsageQuery.isError ? 'Daily five-scan limit is still enforced by the server.' : aiUsageQuery.data?.unlimited ? `Unlimited analysis · ${aiUsageQuery.data.used} analyzed today` : `${aiUsageQuery.data.remaining} of ${aiUsageQuery.data.limit} image scans left today`}</span>
            <label className="flex items-center gap-2">Explanation
              <select aria-label="Explanation language" className="rounded border border-line bg-elevated px-2 py-1 text-ink" value={explanationLanguage} onChange={(event) => { setExplanationLanguage(event.target.value); setAiResult(null); setCategory(''); }}>
                <option>English</option><option>Hinglish</option>
              </select>
            </label>
          </div>
          {aiResult ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <Badge tone={aiResult.syllabusMatched ? 'success' : 'warning'}>{aiResult.syllabusMatched ? `${aiResult.subject} · ${aiResult.chapter}` : 'Select chapter manually'}</Badge>
                <Badge tone={aiResult.answerAssessment === 'Incorrect' ? 'error' : aiResult.answerAssessment === 'Unclear' ? 'warning' : 'success'}>{aiResult.answerAssessment || 'Unclear'}</Badge>
                <span className="text-cyan-intel">AI analysis ? {aiResult.explanationLanguage} ? {aiResult.analysisDurationMs || 0} ms</span>
              </div>
              <p className="text-[11px] text-ink-secondary leading-relaxed">Review the extracted question text below before saving it to your notebook.</p>
              {aiResult.pipelineWarnings?.map((warning, index) => <p key={index} className="text-[11px] text-status-warning">{warning}</p>)}
              {aiResult.uncertaintyFlags?.map((warning, index) => <p key={index} className="text-[11px] text-status-warning">Extraction note: {warning}</p>)}
              {aiResult.mistakeTypes?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {aiResult.mistakeTypes.map((type) => <Badge key={type} tone="signal">{type}</Badge>)}
                </div>
              )}
              {aiResult.explanation && <p className="text-xs text-ink leading-relaxed border-t border-line pt-2">{aiResult.explanation}</p>}
              <div className="border-t border-line pt-3 text-[11px] text-ink-secondary">
                <p className="font-semibold text-ink">Next: review → map syllabus → choose mistake reason → save</p>
                <p className="mt-1">Saving opens the mistake detail. The record is also available in Mistake Notebook and Today&apos;s Fix.</p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-ink-muted leading-relaxed">
              Add an image or question text, then click <strong className="text-ink">Run Analysis</strong>. Vision AI extracts the question, reads your handwritten answer, and writes a diagnosis. You choose the mistake reason below.
            </p>
          )}
        </ConsolePanel>
      </div>

      <div className="xl:col-span-7">
        <ConsolePanel code="AI-REVIEW" title="Review AI capture" subtitle="Add question text manually or review the AI extraction before saving.">
          <div className="space-y-4">
            {reviewQuestions.length > 0 && <div className="space-y-3">
              <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-ink">Question review queue</h3><span className="text-xs text-ink-muted">{reviewQuestions.length} extracted · {reviewQuestions.filter((item) => item.selected).length} marked to save</span></div>
              {reviewQuestions.map((item, index) => <article key={item.id || index} className="rounded-xl border border-line bg-elevated/40 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2"><span className="font-mono text-[10px] text-cyan-intel">QUESTION {String(index + 1).padStart(2, '0')}</span><div className="flex items-center gap-2"><Badge tone={item.answerAssessment === 'Incorrect' ? 'error' : item.answerAssessment === 'Partially Correct' ? 'warning' : item.answerAssessment === 'Correct' ? 'success' : 'neutral'}>{item.answerAssessment || 'Unclear'}</Badge><label className="flex items-center gap-1.5 text-xs text-ink-secondary"><input type="checkbox" checked={Boolean(item.selected)} onChange={(event) => setReviewQuestions((items) => items.map((row, rowIndex) => rowIndex === index ? { ...row, selected: event.target.checked } : row))} /> Save to notebook</label></div></div>
                <textarea aria-label={`Question ${index + 1} extracted text`} rows={3} className={inputClass} value={item.questionText || ''} onChange={(event) => setReviewQuestions((items) => items.map((row, rowIndex) => rowIndex === index ? { ...row, questionText: event.target.value } : row))} />
                {item.studentAnswer && <p className="text-xs text-ink-muted"><strong className="text-ink-secondary">Student answer:</strong> {item.studentAnswer}</p>}
                {item.diagnosis && <p className="text-xs text-ink-secondary">{item.diagnosis}</p>}
              </article>)}
            </div>}
            <div>
              <label className={labelClass}>Question text</label>
              <textarea rows={4} value={question} onChange={(event) => { setQuestion(event.target.value); setAiResult(null); setCorrectAnswer(''); setCategory(''); }} className={inputClass} placeholder="Paste or type the question, or upload a photo and run analysis." />
            </div>
            <div>
              <label className={labelClass}>Your answer <span className="normal-case tracking-normal text-ink-muted">· optional</span></label>
              <textarea rows={2} value={studentAnswer} onChange={(event) => { setStudentAnswer(event.target.value); setAiResult(null); setCorrectAnswer(''); setCategory(''); }} className={inputClass} placeholder="What did you write or choose? You can leave this blank." />
            </div>

            {!aiResult ? (
              <div className="border border-line bg-elevated/50 px-4 py-3 text-xs text-ink-muted">
                Upload or capture a question image to extract its contents, review your answer, and get a step-by-step explanation.
              </div>
            ) : (
              <div className="space-y-4 border-t border-line pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="label-tech text-cyan-intel">AI analysis · {aiResult.explanationLanguage}</div>
                    <p className="mt-1 text-xs text-ink-muted">Check the generated content and change the syllabus mapping if needed.</p>
                  </div>
                  <Badge tone={aiResult.syllabusMatched ? 'success' : 'warning'}>{aiResult.syllabusMatched ? 'Syllabus match' : 'Choose chapter'}</Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Subject</label>
                    <select value={subjectId} onChange={(event) => { const next = event.target.value; setSubjectId(next); setChapterId(chapters.find((chapter) => chapter.subjectId === next)?.id || ''); setManualChapter(''); }} className={inputClass}>
                      <option value="">Select syllabus subject</option>
                      {availableSubjectIds.map((id) => { const subject = SUBJECTS.find((item) => item.id === id); return <option key={id} value={id}>{subject?.name || chapters.find((chapter) => chapter.subjectId === id)?.subject || id}</option>; })}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Chapter</label>
                    {hasOfficialSyllabus ? (
                      <select value={chapterId} onChange={(event) => setChapterId(event.target.value)} className={inputClass} disabled={!filteredChapters.length}>
                        <option value="">{filteredChapters.length ? 'Select syllabus chapter' : 'No chapters for this subject'}</option>
                        {filteredChapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.name}</option>)}
                      </select>
                    ) : (
                      <input value={manualChapter} onChange={(event) => setManualChapter(event.target.value)} className={inputClass} placeholder="Enter the chapter from your syllabus" maxLength={160} />
                    )}
                  </div>
                </div>
                {!hasOfficialSyllabus && (
                  <p role="status" className="text-[11px] text-status-warning">
                    No official chapter options are loaded here. Choose the subject and enter the chapter name; the server will still link it if it matches your official syllabus.
                  </p>
                )}

                <div>
                  <label className={labelClass}>AI-generated correct answer</label>
                  <textarea rows={3} value={correctAnswer} onChange={(event) => setCorrectAnswer(event.target.value)} className={inputClass} placeholder="AI-generated correct answer" />
                </div>
                {!!aiResult.options?.length && <div className="text-xs text-ink-secondary"><strong>Extracted options:</strong> {aiResult.options.join(' · ')}</div>}
                {!!aiResult.equations?.length && <div className="text-xs text-ink-secondary"><strong>Extracted equations:</strong> {aiResult.equations.join(' · ')}</div>}
                {!!aiResult.diagramDescription && <div className="text-xs text-ink-secondary"><strong>Diagram description:</strong> {aiResult.diagramDescription}</div>}
                <div>
                  <label className={labelClass}>Step-by-step solution</label>
                  <textarea rows={4} value={aiResult.stepByStepSolution || ''} onChange={(event) => setAiResult((current) => ({ ...current, stepByStepSolution: event.target.value }))} className={inputClass} placeholder="Step-by-step solution" />
                </div>
                <div>
                  <label className={labelClass}>Underlying concept explanation</label>
                  <textarea rows={3} value={aiResult.conceptExplanation || aiResult.explanation} onChange={(event) => setAiResult((current) => ({ ...current, explanation: event.target.value, conceptExplanation: event.target.value }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>AI diagnosis preview <span className="normal-case tracking-normal text-ink-muted">· editable</span></label>
                  <textarea rows={3} value={aiResult.diagnosis} onChange={(event) => setAiResult((current) => ({ ...current, diagnosis: event.target.value }))} className={inputClass} />
                </div>

                <fieldset>
                  <legend className={labelClass}>Why did you get this wrong? <span className="normal-case tracking-normal text-ink-muted">Choose one</span></legend>
                  <div role="radiogroup" aria-label="Mistake reason" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MISTAKE_REASONS.map((reason) => (
                      <label key={reason.id} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${category === reason.id ? 'border-signal bg-signal/10 text-signal ring-1 ring-signal/50' : 'border-line bg-elevated text-ink-secondary hover:border-line-strong hover:text-ink'}`}>
                        <input
                          type="radio"
                          name="mistakeReason"
                          value={reason.id}
                          checked={category === reason.id}
                          onChange={() => setCategory(reason.id)}
                          className="h-4 w-4 shrink-0 accent-cyan-400"
                        />
                        <span>{reason.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label className={labelClass}>Source / test sheet <span className="normal-case tracking-normal text-ink-muted">· optional</span></label>
                  <input value={source} onChange={(event) => setSource(event.target.value)} className={inputClass} placeholder="e.g. Mock Test 2, page 4" maxLength={200} />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <span className="text-[11px] text-ink-muted">
                {saveRequirements.length
                  ? <>To save: {saveRequirements.join(', ')}.</>
                  : <>Ready to save. It will appear in your notebook and Today&apos;s Fix.</>}
              </span>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => navigate('/app/mistakes')}>Cancel</Button>
                <Button type="submit" variant="primary" size="md" disabled={saving || processing || !aiResult || !category || (hasOfficialSyllabus ? !chapterId : !manualChapter.trim()) || !correctAnswer.trim() || !aiResult?.stepByStepSolution?.trim() || !aiResult?.explanation?.trim() || !aiResult?.diagnosis?.trim()}>
                  <CheckCircle2 className="w-4 h-4" /> {saving ? 'Saving…' : 'Save to notebook'}
                </Button>
              </div>
            </div>
          </div>
        </ConsolePanel>
      </div>
    </form>
  </div>
);
}
