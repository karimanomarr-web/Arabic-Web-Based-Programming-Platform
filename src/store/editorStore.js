import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

const FILES_KEY = '__kf1__'

export function marshalFiles(files) {
  return JSON.stringify({ [FILES_KEY]: files.map(f => ({ name: f.name, lang: f.lang, code: f.code })) })
}

export function unmarshalFiles(raw) {
  if (!raw || !raw.startsWith(`{"${FILES_KEY}`)) return null
  try {
    const p   = JSON.parse(raw)
    const arr = p?.[FILES_KEY]
    if (Array.isArray(arr) && arr.length > 0) return arr
  } catch {}
  return null
}

const useEditorStore = create(devtools(
  (set, get) => ({

    /* ── Files ─────────────────────────────────── */
    files:       [],
    openFileIds: [],
    activeFileId: null,
    activeLang:  'python',
    code:        '',

    setFiles:       (files)       => set({ files: Array.isArray(files) ? files : [] }, false, 'setFiles'),
    setOpenFileIds: (ids)         => set({ openFileIds: Array.isArray(ids) ? ids : [] }, false, 'setOpenFileIds'),
    setActiveFileId:(id)          => set({ activeFileId: id }, false, 'setActiveFileId'),
    setActiveLang:  (lang)        => set({ activeLang: lang }, false, 'setActiveLang'),
    setCode:        (code)        => set({ code, isDirty: true }, false, 'setCode'),

    // Switch to file (opens tab if not open)
    switchToFile: (file) => set(s => ({
      openFileIds:  s.openFileIds.includes(file.id) ? s.openFileIds : [...s.openFileIds, file.id],
      activeFileId: file.id,
      activeLang:   file.lang,
      code:         file.code,
    }), false, 'switchToFile'),

    // Close tab only (file stays in sidebar)
    closeTab: (fileId) => set(s => {
      const remaining = s.openFileIds.filter(id => id !== fileId)
      if (fileId !== s.activeFileId) return { openFileIds: remaining }
      const idx     = s.openFileIds.indexOf(fileId)
      const nextId  = remaining[Math.min(idx, remaining.length - 1)] ?? null
      const next    = nextId ? s.files.find(f => f.id === nextId) : null
      return {
        openFileIds:  remaining,
        activeFileId: nextId,
        activeLang:   next?.lang  ?? s.activeLang,
        code:         next?.code  ?? '',
      }
    }, false, 'closeTab'),

    // Handle code edit — keep files array in sync
    handleCodeChange: (val) => set(s => ({
      code:    val,
      isDirty: true,
      files:   s.activeFileId
        ? s.files.map(f => f.id === s.activeFileId ? { ...f, code: val } : f)
        : s.files,
    }), false, 'handleCodeChange'),

    // Replace all files (from AI multi-file generation)
    setProjectFiles: (created) => set({
      files:        created,
      openFileIds:  created.map(f => f.id),
      activeFileId: created[0]?.id  ?? null,
      activeLang:   created[0]?.lang ?? 'python',
      code:         created[0]?.code ?? '',
      isDirty:      true,
    }, false, 'setProjectFiles'),

    /* ── Project ────────────────────────────────── */
    projectId:    null,
    projectTitle: null,
    isDirty:      false,

    setProjectId:    (id)    => set({ projectId: id },    false, 'setProjectId'),
    setProjectTitle: (title) => set({ projectTitle: title }, false, 'setProjectTitle'),
    setIsDirty:      (v)     => set({ isDirty: v },       false, 'setIsDirty'),

    /* ── Terminal ───────────────────────────────── */
    lines:      [],
    running:    false,
    statusMode: 'ready',

    setLines:      (fn)    => set(s => ({ lines: typeof fn === 'function' ? fn(s.lines) : fn }), false, 'setLines'),
    setRunning:    (v)     => set({ running: v },    false, 'setRunning'),
    setStatusMode: (mode)  => set({ statusMode: mode }, false, 'setStatusMode'),

    /* ── UI panels ──────────────────────────────── */
    showAI:       false,
    showPreview:  false,
    previewSrc:   '',
    previewKey:   0,
    showArabicRef: false,
    fontSize:     14,
    shareOpen:    false,
    publishOpen:  false,
    publishStep:  0,
    showSaveModal: false,
    saveTitle:    '',
    saving:       false,

    setShowAI:       (v)    => set({ showAI: v },       false, 'setShowAI'),
    setShowPreview:  (v)    => set({ showPreview: v },  false, 'setShowPreview'),
    setPreviewSrc:   (src)  => set({ previewSrc: src }, false, 'setPreviewSrc'),
    bumpPreviewKey:  ()     => set(s => ({ previewKey: s.previewKey + 1 }), false, 'bumpPreviewKey'),
    setShowArabicRef:(v)    => set({ showArabicRef: v }, false, 'setShowArabicRef'),
    setFontSize:     (n)    => set({ fontSize: n },     false, 'setFontSize'),
    setShareOpen:    (v)    => set({ shareOpen: v },    false, 'setShareOpen'),
    setPublishOpen:  (v)    => set({ publishOpen: v },  false, 'setPublishOpen'),
    setPublishStep:  (n)    => set({ publishStep: n },  false, 'setPublishStep'),
    setShowSaveModal:(v)    => set({ showSaveModal: v }, false, 'setShowSaveModal'),
    setSaveTitle:    (v)    => set({ saveTitle: v },    false, 'setSaveTitle'),
    setSaving:       (v)    => set({ saving: v },       false, 'setSaving'),

    /* ── Container ──────────────────────────────── */
    container: null,
    setContainer: (c) => set({ container: c }, false, 'setContainer'),

    /* ── Error explain ──────────────────────────── */
    errorToExplain: null,
    setErrorToExplain: (e) => set({ errorToExplain: e }, false, 'setErrorToExplain'),

    /* ── Challenge ──────────────────────────────── */
    activeChallenge: null,
    submitting:      false,
    submitResult:    null,
    setActiveChallenge: (c) => set({ activeChallenge: c }, false, 'setActiveChallenge'),
    setSubmitting:      (v) => set({ submitting: v },      false, 'setSubmitting'),
    setSubmitResult:    (r) => set({ submitResult: r },    false, 'setSubmitResult'),
  }),
  { name: 'EditorStore' }
))

export default useEditorStore
