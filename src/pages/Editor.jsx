import { useRef, useEffect, useCallback } from 'react'
import useEditorStore, { marshalFiles, unmarshalFiles } from '../store/editorStore'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { projectsAPI, challengesAPI, runnerAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import CodeMirror, { oneDark } from '@uiw/react-codemirror'
import { python } from '@codemirror/lang-python'
import { javascript } from '@codemirror/lang-javascript'
import { html } from '@codemirror/lang-html'
import { cpp } from '@codemirror/lang-cpp'
import { java } from '@codemirror/lang-java'
import { execute } from '../services/runner'
import { transpileArabic, ARABIC_SAMPLE, KEYWORD_REFERENCE } from '../services/arabicLang'

function buildPreviewHTML(files) {
  if (!files || files.length === 0) return null
  const cssFiles = files.filter(f => /\.css$/.test(f.name))
  const htmlFile = files.find(f => /\.html?$/.test(f.name))
  const jsFiles  = files.filter(f => /\.[jt]sx?$/.test(f.name))
  const allCSS   = cssFiles.map(f => f.code).join('\n')

  // Pure HTML project — inline CSS & JS into the HTML file
  if (htmlFile) {
    let html = htmlFile.code
    if (allCSS) html = html.replace('</head>', `<style>\n${allCSS}\n</style>\n</head>`)
    jsFiles.forEach(jf => {
      html = html.replace('</body>', `<script>\n${jf.code}\n</script>\n</body>`)
    })
    return html
  }

  if (jsFiles.length === 0) return null

  const processedCode = jsFiles.map(f =>
    f.code
      // Remove ALL import statements (single-line: import X from 'y', import './y', import {X} from 'y')
      .replace(/^import\s+(?:(?:[\w*{},\s]+)\s+from\s+)?['"`][^'"`]+['"`]\s*;?[ \t]*$/gm, '')
      // Remove export default function/class — keep the declaration
      .replace(/^export\s+default\s+(function|class)(\s)/gm, '$1$2')
      // Remove standalone "export default X" — assign to __DefaultExport
      .replace(/^export\s+default\s+/gm, 'var __DefaultExport = ')
      // Remove export keyword from named declarations
      .replace(/^export\s+((?:async\s+)?function|class|const|let|var)\s/gm, '$1 ')
  ).join('\n\n')

  const mainMatch = processedCode.match(/function\s+(App|Main|Index|Home|Root)\b/)
  const mainComp  = mainMatch ? mainMatch[1] : '__DefaultExport'

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    *{box-sizing:border-box}
    #__loader{display:flex;flex-direction:column;align-items:center;justify-content:center;
      height:100vh;gap:12px;font-family:sans-serif;color:#888;background:#fff}
    #__loader span{font-size:32px;animation:spin 1s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}
    ${allCSS}
  </style>
</head>
<body>
  <div id="root">
    <div id="__loader">
      <span>⚛</span>
      <p style="margin:0;font-size:14px">جارٍ تحميل التطبيق...</p>
      <p style="margin:0;font-size:11px;opacity:0.6">قد يستغرق التحميل الأول 3-5 ثوانٍ</p>
    </div>
  </div>
  <script>
    // React Router v5/v6 polyfill — makes all routes visible in preview
    var BrowserRouter  = function(p){return p.children||null;};
    var HashRouter     = BrowserRouter;
    var MemoryRouter   = BrowserRouter;
    var Router         = BrowserRouter;
    var Routes         = function(p){return p.children||null;};
    var Switch         = Routes;
    var Route          = function(p){return p.element||p.children||null;};
    var Redirect       = function(){return null;};
    var Navigate       = function(){return null;};
    var Outlet         = function(){return null;};
    var Link           = function(p){return React.createElement('a',{href:'#',className:p.className,style:p.style,onClick:function(e){e.preventDefault();p.onClick&&p.onClick(e);}},p.children);};
    var NavLink        = Link;
    var useNavigate    = function(){return function(){};};
    var useLocation    = function(){return{pathname:'/',search:'',hash:'',state:null};};
    var useParams      = function(){return{};};
    var useRouteMatch  = function(){return{url:'/',path:'/',params:{}};};
    var useHistory     = function(){return{push:function(){},replace:function(){},goBack:function(){}};};
    var useSearchParams= function(){return[{get:function(){return null;}},function(){}];};
    var createBrowserRouter=function(){return{};};
    var RouterProvider =BrowserRouter;
  </script>
  <script id="__app-source" type="text/plain">
const {
  useState, useEffect, useCallback, useRef, useMemo,
  useReducer, useContext, createContext, Fragment, forwardRef
} = React;

${processedCode}
  </script>
  <script>
    function showError(title, detail) {
      document.getElementById('root').innerHTML =
        '<div style="padding:16px;font-family:monospace;direction:ltr">' +
        '<div style="color:#dc2626;font-weight:bold;margin-bottom:8px">⚠ ' + title + '</div>' +
        '<pre style="color:#7f1d1d;font-size:11px;white-space:pre-wrap;background:#fef2f2;' +
        'padding:12px;border-radius:6px;overflow:auto">' + detail + '</pre></div>';
    }

    window.addEventListener('load', function() {
      try {
        var src = document.getElementById('__app-source').textContent;
        var result = Babel.transform(src, {
          presets: ['react'],
          filename: 'app.jsx',
        });
        // Run inside a Function that returns the main component
        // (new Function creates isolated scope — must return comp from inside)
        var fn = new Function(
          result.code +
          '\\nreturn(typeof App!=="undefined"?App:typeof __DefaultExport!=="undefined"?__DefaultExport:null);'
        );
        var comp = fn();
        if (!comp) { showError('Component not found', 'لم يُعثر على مكوّن رئيسي (App / export default)'); return; }
        ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(comp));
      } catch(e) {
        showError(
          e instanceof SyntaxError ? 'Syntax Error — الكود فيه خطأ نحوي' : 'Runtime Error',
          e.toString() + (e.stack ? '\\n\\n' + e.stack : '')
        );
      }
    });
  </script>
</body>
</html>`
}

// Flaticon Uicons helper
const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
// Flaticon Brands helper
const FiBrand = ({ n, size = 14, color, style: s }) => (
  <i className={`fi fi-brands-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
import { useLang } from '../context/LangContext'
import { useToast } from '../components/Toast'
import AIAssistant from '../components/AIAssistant'

const SAMPLES = {
  arabic: ARABIC_SAMPLE,
  python: `# مرحباً بك في كود عربي
# برنامج حساب الأعداد الأولية

def is_prime(n):
    """تحقق إذا كان الرقم عدداً أولياً"""
    if n < 2:
        return False
    for i in range(2, int(n**0.5) + 1):
        if n % i == 0:
            return False
    return True

def find_primes(limit):
    primes = [n for n in range(2, limit+1) if is_prime(n)]
    return primes

limit = 50
primes = find_primes(limit)
print(f"الأعداد الأولية حتى {limit}:")
print(primes)
print(f"الإجمالي: {len(primes)}")`,

  javascript: `// مرحباً بك في كود عربي
class TaskManager {
  constructor() {
    this.tasks = [];
    this.nextId = 1;
  }

  addTask(title, priority = 'medium') {
    const task = { id: this.nextId++, title, priority, done: false };
    this.tasks.push(task);
    console.log(\`[+] تمت إضافة: "\${title}"\`);
    return task;
  }

  complete(id) {
    const t = this.tasks.find(t => t.id === id);
    if (t) { t.done = true; console.log(\`>> مكتمل: "\${t.title}"\`); }
  }

  list() {
    console.log('\\n-- قائمة المهام:');
    this.tasks.forEach(t =>
      console.log(\`\${t.done?'[x]':'[ ]'} [\${t.id}] \${t.title}\`));
  }
}

const m = new TaskManager();
m.addTask('تعلم React.js', 'high');
m.addTask('بناء API', 'medium');
m.complete(1);
m.list();`,

  html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>صفحة عربية</title>
  <style>
    body {
      font-family: 'Cairo', sans-serif;
      background: linear-gradient(135deg, #09070A, #181420);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #F5EDDC;
    }
    .card {
      background: rgba(24,20,32,0.92);
      border: 1px solid rgba(212,175,55,0.25);
      border-radius: 20px;
      padding: 40px;
      text-align: center;
    }
    h1 { color: #D4AF37; }
  </style>
</head>
<body>
  <div class="card">
    <h1>مرحباً بالعالم!</h1>
    <p>أول صفحة ويب عربية رائعة</p>
  </div>
</body>
</html>`,

  cpp: `// مرحباً بك في كود عربي
#include <iostream>
using namespace std;

struct Node {
    int data;
    Node* left;
    Node* right;
    Node(int v) : data(v), left(nullptr), right(nullptr) {}
};

class BST {
public:
    Node* root = nullptr;

    Node* insert(Node* n, int v) {
        if (!n) return new Node(v);
        if (v < n->data) n->left  = insert(n->left, v);
        else             n->right = insert(n->right, v);
        return n;
    }

    void inorder(Node* n) {
        if (!n) return;
        inorder(n->left);
        cout << n->data << " ";
        inorder(n->right);
    }

    void insert(int v) { root = insert(root, v); }
    void print()       { inorder(root); cout << endl; }
};

int main() {
    BST tree;
    for (int v : {50,30,70,20,40,60,80}) tree.insert(v);
    cout << "الشجرة مرتبة: ";
    tree.print();
    cout << "[OK] تم البناء بنجاح!" << endl;
    return 0;
}`,

  java: `// مرحباً بك في كود عربي
public class Main {
    interface Shape {
        double area();
        double perimeter();
        String name();
    }

    static class Circle implements Shape {
        double r;
        Circle(double r) { this.r = r; }
        public double area()      { return Math.PI * r * r; }
        public double perimeter() { return 2 * Math.PI * r; }
        public String name()      { return "دائرة"; }
    }

    static class Rectangle implements Shape {
        double w, h;
        Rectangle(double w, double h) { this.w=w; this.h=h; }
        public double area()      { return w * h; }
        public double perimeter() { return 2 * (w + h); }
        public String name()      { return "مستطيل"; }
    }

    public static void main(String[] args) {
        Shape[] shapes = { new Circle(5), new Rectangle(4,6) };
        for (Shape s : shapes)
            System.out.printf("%s → مساحة: %.2f | محيط: %.2f%n",
                s.name(), s.area(), s.perimeter());
    }
}`
}


const LANG_NAMES = { arabic:'عربي', python:'Python', javascript:'JavaScript', html:'HTML/CSS', cpp:'C++', java:'Java' }
const LANG_EXT   = { arabic:'py', python:'py', javascript:'js', html:'html', cpp:'cpp', java:'java' }
const LANG_BASE  = { arabic:'main', python:'main', javascript:'index', html:'index', cpp:'main', java:'Main' }
const LANG_COLOR = { arabic:'#D4AF37', python:'#3B82F6', javascript:'#F59E0B', html:'#F97316', cpp:'#A897C8', java:'#EF4444' }
const LANG_ICON_CMP = {
  arabic:     <span style={{fontSize:12,lineHeight:1,fontFamily:'Cairo,sans-serif',fontWeight:900,color:'#D4AF37',display:'inline-flex',alignItems:'center'}}>ع</span>,
  python:     <FiBrand n="python"     size={13} />,
  javascript: <FiBrand n="javascript" size={13} />,
  html:       <FiBrand n="html5"      size={13} />,
  cpp:        <Fi      n="code"       size={13} />,
  java:       <FiBrand n="java"       size={13} />,
}
const CM_LANG = { arabic: python(), python: python(), javascript: javascript({ jsx:true }), html: html(), cpp: cpp(), java: java() }

/* marshalFiles / unmarshalFiles imported from editorStore */

export default function Editor() {
  const { t } = useLang()
  const toast = useToast()
  const { isLoggedIn } = useAuth()

  // Check for project opened from Dashboard
  const storedProject = (() => { try { return JSON.parse(sessionStorage.getItem('editorProject') || 'null') } catch { return null } })()
  // Check for challenge opened from Challenges page
  const storedChallenge = (() => { try { return JSON.parse(sessionStorage.getItem('activeChallenge') || 'null') } catch { return null } })()

  // Check for AI-generated code from AICreate page
  const wasAIGenerated = !!sessionStorage.getItem('ai_generated_code')
  const aiRawCode   = sessionStorage.getItem('ai_generated_code') || ''
  const aiPrompt    = sessionStorage.getItem('ai_generated_prompt') || ''

  // Use stored lang; only override if AI returned HTML for a non-HTML project
  const storedAILang = sessionStorage.getItem('ai_generated_lang') || 'javascript'
  const resolveAILang = (code, stored) => {
    if (/<html|<!DOCTYPE/i.test(code) && stored !== 'html') return 'html'
    return stored
  }

  const initLang = storedProject?.language || (wasAIGenerated ? resolveAILang(aiRawCode, storedAILang) : null) || 'python'
  const initProjectId    = storedProject?.id    || null
  const initProjectTitle = storedProject?.title_ar || storedProject?.title_en || null

  // Detect multi-file project saved as JSON blob
  const _storedCode      = storedProject?.code || aiRawCode || ''
  const _restoredFiles   = unmarshalFiles(_storedCode)
  const initCode = _restoredFiles ? _restoredFiles[0]?.code || '' : (_storedCode || SAMPLES[initLang])

  const initAIFile = _restoredFiles
    ? _restoredFiles.map((f, i) => ({ id: i + 1, name: f.name, lang: f.lang, code: f.code }))
    : wasAIGenerated ? [{
        id: 1,
        name: `${LANG_BASE[initLang] || 'main'}.${LANG_EXT[initLang] || 'py'}`,
        lang: initLang,
        code: initCode,
      }] : []

  // If restoring multi-file, activate first file and its language
  const initActiveLang = _restoredFiles ? (_restoredFiles[0]?.lang || initLang) : initLang

  // ── Zustand store (safe selectors) ──────────────
  const files        = useEditorStore(s => Array.isArray(s.files)       ? s.files       : [])
  const openFileIds  = useEditorStore(s => Array.isArray(s.openFileIds) ? s.openFileIds : [])
  const {
    setFiles,
    setOpenFileIds,
    activeFileId, setActiveFileId,
    activeLang, setActiveLang,
    code, setCode,
    projectId, setProjectId,
    projectTitle, setProjectTitle,
    activeChallenge, setActiveChallenge,
    submitting, setSubmitting,
    submitResult, setSubmitResult,
    lines, setLines,
    running, setRunning,
    statusMode, setStatusMode,
    shareOpen, setShareOpen,
    fontSize, setFontSize,
    showAI, setShowAI,
    showPreview, setShowPreview,
    previewSrc, setPreviewSrc,
    previewKey, bumpPreviewKey,
    errorToExplain, setErrorToExplain,
    container, setContainer,
    showSaveModal, setShowSaveModal,
    saveTitle, setSaveTitle,
    saving, setSaving,
    isDirty, setIsDirty,
    publishOpen, setPublishOpen,
    publishStep, setPublishStep,
    showArabicRef, setShowArabicRef,
    handleCodeChange: storeHandleCodeChange,
    switchToFile:     storeSwitchToFile,
    closeTab:         storeCloseTab,
    setProjectFiles,
  } = useEditorStore()

  // Stable container key per Editor mount
  const containerProjectId = useRef(
    initProjectId || `ep${Date.now().toString(36)}`
  ).current

  const execLangRef = useRef('python')   // last executed language (for stdin)
  const stdinRef    = useRef(null)       // terminal input element

  // Bootstrap store once on mount (useLayoutEffect = before paint, safe)
  useEffect(() => {
    const initLines = storedProject
      ? [{ type:'success', text:`→ ${storedProject.title_ar || storedProject.title_en || 'مشروع'}` }]
      : wasAIGenerated
        ? [{ type:'success', text:'تم تحميل الكود المُنشأ بالذكاء الاصطناعي! اضغط ▶ للتشغيل.' }]
        : []
    useEditorStore.setState({
      files:        initAIFile,
      openFileIds:  initAIFile.map(f => f.id),
      activeFileId: (wasAIGenerated || _restoredFiles) ? 1 : null,
      activeLang:   initActiveLang,
      code:         initCode,
      projectId:    initProjectId,
      projectTitle: initProjectTitle,
      activeChallenge: storedChallenge || null,
      lines:        initLines,
      showAI:       wasAIGenerated,
    })
    // Reset UI state on each mount
    useEditorStore.setState({
      running: false, statusMode: 'ready', isDirty: false,
      showPreview: false, previewSrc: '', previewKey: 0,
      showSaveModal: false, saving: false, container: null,
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // setPreviewKey via bump
  const setPreviewKey = () => bumpPreviewKey()
  const termRef    = useRef(null)
  const previewRef = useRef(null)

  // Clear session storage after reading
  useEffect(() => {
    sessionStorage.removeItem('editorProject')
    sessionStorage.removeItem('ai_generated_code')
    sessionStorage.removeItem('ai_generated_lang')
    sessionStorage.removeItem('ai_generated_prompt')
    sessionStorage.removeItem('activeChallenge')
    document.title = t('المحرر – كود عربي','Editor – Arab Code')
    if (wasAIGenerated) toast(t('تم تحميل الكود من الذكاء الاصطناعي!','AI code loaded!'), 'success')
    if (storedChallenge) toast(t(`تحدي: ${storedChallenge.titleAr} — اكتب حلّك واضغط "تقديم"`, `Challenge: ${storedChallenge.titleEn} — Write your solution and click Submit`), 'info', 5000)
  }, [])

  const switchLang = useCallback((lang) => {
    setActiveLang(lang)
    setCode(SAMPLES[lang])
    setActiveFileId(null)
    setLines([{ type:'info', text:`→ ${LANG_NAMES[lang]}` }])
  }, [])

  const switchToFile = useCallback((file) => {
    storeSwitchToFile(file)
    setLines([{ type:'info', text:`→ ${file.name}` }])
  }, [storeSwitchToFile, setLines])

  const handleCodeChange = useCallback((val) => {
    storeHandleCodeChange(val)
  }, [storeHandleCodeChange])

  const closeTab = useCallback((fileId, e) => {
    e.stopPropagation()
    storeCloseTab(fileId)
  }, [storeCloseTab])

  const createFileFromAI = useCallback((newCode, lang) => {
    const id = Date.now()
    setFiles(prev => {
      const count = prev.filter(f => f.lang === lang).length
      const name  = count === 0
        ? `${LANG_BASE[lang]}.${LANG_EXT[lang]}`
        : `${LANG_BASE[lang]}_${count + 1}.${LANG_EXT[lang]}`
      return [...prev, { id, lang, name, icon: LANG_ICON_CMP[lang], code: newCode }]
    })
    setActiveFileId(id)
    setActiveLang(lang)
    setCode(newCode)
    setLines([{ type:'success', text:'تم إنشاء ملف جديد بالذكاء الاصطناعي!' }])
  }, [])

  const createFilesFromAI = useCallback((newFiles) => {
    const base = Date.now()
    const created = newFiles.map((f, i) => ({
      id:   base + i,
      name: f.name,
      lang: f.lang,
      code: f.code,
    }))
    setProjectFiles(created)
    setLines([{ type:'success', text:`✓ تم إنشاء ${created.length} ملفات بالذكاء الاصطناعي` }])
    setIsDirty(true)
    toast(t(`تم إنشاء ${created.length} ملفات!`, `${created.length} files created!`), 'success')
    // auto-open preview if any HTML/JSX
    const hasUI = created.some(f => /\.(html?|jsx?|tsx?)$/.test(f.name))
    if (hasUI) {
      const html = buildPreviewHTML(created)
      if (html) {
        setPreviewSrc(html)
        bumpPreviewKey()
        setShowPreview(true)
      }
    }
  }, [toast, t])

  const runCode = useCallback(async () => {
    if (running) return
    setRunning(true)
    setStatusMode('running')

    const time = new Date().toLocaleTimeString('ar-SA')
    setLines([{ type:'comment', text:`── ${time} ──` }])

    // React/JSX project → open preview, THEN create Docker container with the files
    const isReactProject = files.some(f => /\.jsx$/.test(f.name))
    if (isReactProject) {
      const html = buildPreviewHTML(files)
      if (html) {
        setPreviewSrc(html)
        bumpPreviewKey()
        setShowPreview(true)
      }
      setLines(prev => [...prev, { type:'info', text:'مشروع React — تم فتح المعاينة ←' }])
      // fall through to execute() with html lang so Docker creates the container with the files
    }

    // For HTML: open preview AND create Docker container
    if (activeLang === 'html') {
      setPreviewSrc(files.length > 0 ? (buildPreviewHTML(files) || code) : code)
      bumpPreviewKey()
      setShowPreview(true)
      setLines(prev => [...prev, { type:'info', text:'تم فتح المعاينة ←' }])
    }

    const prompts = {
      arabic:     '$ python main.py  # عربي → Python',
      python:     '$ python main.py',
      javascript: '$ node index.js',
      cpp:        '$ g++ main.cpp -o main && ./main',
      java:       '$ javac Main.java && java Main',
    }
    setLines(prev => [...prev, { type:'prompt', text: prompts[activeLang] || '$ run' }])

    // Transpile Arabic keywords → Python before execution
    // React/JSX → use 'html' exec lang so Docker runs echo (not node) but still creates the container
    const execLang = activeLang === 'arabic' ? 'python'
                   : isReactProject           ? 'html'
                   : activeLang
    execLangRef.current = execLang
    const execCode = activeLang === 'arabic' ? transpileArabic(code) : code

    try {
      // For multi-file projects use all files; otherwise single code string
      const projectFiles = files.length > 0
        ? files.map(f => ({ name: f.name, code: f.id === activeFileId ? execCode : f.code }))
        : null

      const result = await execute(
        execLang,
        execCode,
        (msg)  => setLines(prev => [...prev, { type:'info', text: msg }]),
        (line) => setLines(prev => [...prev, { type: line.type, text: line.text }]),
        projectFiles,
        containerProjectId,
      )
      // Refresh container status after run
      runnerAPI.containerInfo(containerProjectId, execLang)
        .then(r => setContainer(r.data?.container || null))
        .catch(() => {})

      // Python uses streaming via onLine; all others get result lines directly
      if (execLang !== 'python') {
        setLines(prev => [
          ...prev,
          ...result.lines.map(l => ({ type: l.type, text: l.text })),
        ])
      }

      if (result.error) {
        setLines(prev => [...prev, { type:'error', text:'✗ ' + result.error }])
        setStatusMode('error')
      } else if (result.unsupported) {
        setStatusMode('ready')
      } else {
        setLines(prev => [...prev, { type:'success', text:'✓ تم التنفيذ بنجاح' }])
        setStatusMode('success')
      }
    } catch (e) {
      setLines(prev => [...prev, { type:'error', text:'✗ ' + e.message }])
      setStatusMode('error')
    }

    setRunning(false)
  }, [running, activeLang, code])

  const sendStdin = useCallback(async (e) => {
    if (e.key !== 'Enter') return
    const el  = stdinRef.current
    if (!el) return
    const val = el.value
    el.value  = ''
    setLines(prev => [...prev, { type: 'input', text: val }])
    try {
      await runnerAPI.sendStdin(containerProjectId, execLangRef.current, val + '\n')
    } catch {}
  }, [containerProjectId])

  const handlePublish = useCallback(async () => {
    if (publishStep > 0) return
    setPublishStep(1)
    await new Promise(r => setTimeout(r, 1400))
    setPublishStep(2)
    await new Promise(r => setTimeout(r, 1600))
    setPublishStep(3)
  }, [publishStep])

  const resetPublish = () => { setPublishStep(0); setPublishOpen(false) }

  const submitChallenge = useCallback(async () => {
    if (!isLoggedIn) { toast(t('سجّل دخولك أولاً','Please sign in first'), 'warning'); return }
    if (!code.trim())        { toast(t('الكود فارغ','Code is empty'), 'warning'); return }
    if (!activeChallenge?.id){ toast(t('لا يوجد تحدي نشط','No active challenge'), 'warning'); return }
    setSubmitting(true)
    try {
      const { data } = await challengesAPI.submit(activeChallenge.id, { language: activeLang, code })
      const pts = data.points ?? 0
      setSubmitResult({ points: pts, firstSolve: data.firstSolve })
      setActiveChallenge(null)
      if (data.firstSolve) {
        toast(t(`🎉 تم قبول الحل! ربحت ${pts} نقطة`, `🎉 Accepted! You earned ${pts} pts`), 'success', 5000)
        setLines(prev => [...prev, { type:'success', text:`✓ تم القبول | +${pts} نقطة` }])
      } else {
        toast(t('تم القبول (حللته سابقاً)','Accepted (already solved)'), 'success', 3000)
        setLines(prev => [...prev, { type:'success', text:'✓ تم القبول' }])
      }
    } catch (err) {
      const msg = err?.response?.data?.message || t('خطأ في تقديم الحل','Submission failed')
      toast(msg, 'error')
      setLines(prev => [...prev, { type:'error', text:`✗ ${msg}` }])
    } finally {
      setSubmitting(false)
    }
  }, [isLoggedIn, code, activeLang, activeChallenge, toast, t])

  const openSaveModal = useCallback(() => {
    if (!isLoggedIn) { toast(t('سجّل دخولك أولاً','Please sign in first'), 'warning'); return }
    if (!projectId) {
      // First save — ask for a name
      const suggested = projectTitle
        || (files.length > 0 ? files[0].name.replace(/\.\w+$/, '') : '')
        || t(`مشروع ${LANG_NAMES[activeLang]}`, `${LANG_NAMES[activeLang]} Project`)
      setSaveTitle(suggested)
      setShowSaveModal(true)
    } else {
      // Already saved — just update silently
      saveProject()
    }
  }, [isLoggedIn, projectId, projectTitle, files, activeLang, t, toast])

  const saveProject = useCallback(async (titleOverride) => {
    if (!isLoggedIn) { toast(t('سجّل دخولك أولاً','Please sign in first'), 'warning'); return }
    const latestFiles = activeFileId
      ? files.map(f => f.id === activeFileId ? { ...f, code } : f)
      : files
    const saveCode = latestFiles.length > 0 ? marshalFiles(latestFiles) : code
    const saveLang = (() => {
          if (latestFiles.length === 0) return activeLang
          // Detect React project by JSX files
          if (latestFiles.some(f => /\.jsx$/.test(f.name))) return 'react'
          // Otherwise use first file's lang
          return latestFiles[0]?.lang || activeLang
        })()
    if (!saveCode.trim()) { toast(t('الكود فارغ','Code is empty'), 'warning'); return }

    const title = titleOverride
      || projectTitle
      || (latestFiles.length > 0 ? latestFiles[0].name.replace(/\.\w+$/, '') : `مشروع ${LANG_NAMES[activeLang]}`)

    setSaving(true)
    try {
      if (projectId) {
        await projectsAPI.update(projectId, { code: saveCode, titleAr: title, titleEn: title })
      } else {
        const res = await projectsAPI.create({
          titleAr: title, titleEn: title,
          language: saveLang, code: saveCode,
          isPublic: true, aiGenerated: false,
        })
        const created = res.data?.project || res.data
        if (created?.id) { setProjectId(created.id); setProjectTitle(title) }
      }
      setIsDirty(false)
      setShowSaveModal(false)
      toast(t('تم حفظ المشروع! ✓', 'Project saved! ✓'), 'success')
    } catch (err) {
      toast(err?.response?.data?.message || t('خطأ في الحفظ','Save failed'), 'error')
    } finally {
      setSaving(false)
    }
  }, [isLoggedIn, code, activeLang, activeFileId, files, projectId, projectTitle, toast, t])


  // ── Auto-save every 30 seconds ──
  const autoSaveIntervalRef = useRef(null)
  const lastSavedCodeRef    = useRef(code)
  const projectIdRef        = useRef(projectId)
  const projectTitleRef     = useRef(projectTitle)
  const filesRef            = useRef(files)
  useEffect(() => { projectIdRef.current  = projectId  }, [projectId])
  useEffect(() => { projectTitleRef.current = projectTitle }, [projectTitle])
  useEffect(() => { filesRef.current      = files      }, [files])

  useEffect(() => {
    autoSaveIntervalRef.current = setInterval(async () => {
      if (!isLoggedIn) return
      if (!isDirty)   return   // only save when user actually made changes
      const currentFiles = filesRef.current
      // Sync active file's latest code
      const latestFiles = activeFileId
        ? currentFiles.map(f => f.id === activeFileId ? { ...f, code } : f)
        : currentFiles
      const saveCode = latestFiles.length > 0 ? marshalFiles(latestFiles) : code
      if (!saveCode.trim()) return
      if (saveCode === lastSavedCodeRef.current) return
      try {
        const saveLang = (() => {
          if (latestFiles.length === 0) return activeLang
          // Detect React project by JSX files
          if (latestFiles.some(f => /\.jsx$/.test(f.name))) return 'react'
          // Otherwise use first file's lang
          return latestFiles[0]?.lang || activeLang
        })()
        const title    = projectTitleRef.current || (currentFiles.length > 1
          ? t('مشروع متعدد الملفات','Multi-file project')
          : `مشروع ${LANG_NAMES[activeLang]}`)

        if (projectIdRef.current) {
          await projectsAPI.update(projectIdRef.current, { code: saveCode })
        } else {
          const res = await projectsAPI.create({
            titleAr: title, titleEn: title,
            language: saveLang, code: saveCode,
            isPublic: true, aiGenerated: false,
          })
          const created = res.data?.project || res.data
          if (created?.id) { setProjectId(created.id); setProjectTitle(title); projectIdRef.current = created.id }
        }
        lastSavedCodeRef.current = saveCode
        toast(t('تم الحفظ تلقائياً', 'Auto-saved'), 'success')
      } catch {
        // silent — do not interrupt the user on auto-save failure
      }
    }, 30000)
    return () => clearInterval(autoSaveIntervalRef.current)
  }, [isLoggedIn, code, activeLang, activeFileId, files, toast, t])

  useEffect(() => {
    if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight
  }, [lines])

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runCode() }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); openSaveModal() }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [runCode, toast, t])

  return (
    <div className="editor-layout">
      {/* ── Toolbar — Kiro.dev Style ── */}
      <div className="editor-toolbar">

        {/* LEFT: Run + actions */}
        <div style={{ display:'flex', alignItems:'center', gap:4, flexShrink:0 }}>
          <button onClick={runCode} style={{
            display:'flex', alignItems:'center', gap:7,
            background: running
              ? 'linear-gradient(135deg,#D4504A,#C9857D)'
              : 'var(--grad-primary)',
            color: running ? '#fff' : '#0C0A08', padding:'0 18px', height:34, fontSize:'0.82rem', fontWeight:600,
            borderRadius:'var(--r-full)', border:'none',
            boxShadow: running ? '0 2px 12px rgba(212,80,74,0.35)' : '0 2px 12px rgba(212,175,55,0.35)',
            cursor:'pointer', transition:'all 0.2s', letterSpacing:'-0.01em', flexShrink:0,
          }}>
            {running ? <Fi n="stop" size={12}/> : <Fi n="play" size={12}/>}
            {t(running?'إيقاف':'تشغيل', running?'Stop':'Run')}
          </button>

          {/* Save Project button — show when unsaved (no projectId) OR has dirty changes */}
          {isLoggedIn && (!projectId || isDirty) && (files.length > 0 || code.trim()) && (
            <button onClick={openSaveModal} style={{
              display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px',
              background: projectId ? 'transparent' : 'var(--grad-primary)',
              border: projectId ? '1px solid rgba(212,175,55,0.5)' : 'none',
              borderRadius:'var(--r-full)', fontSize:'0.8rem', fontWeight:700,
              color: projectId ? 'var(--clr-primary)' : '#0C0A08',
              cursor:'pointer', animation: projectId ? 'none' : 'pulse 2s ease-in-out infinite',
              transition:'all 0.2s', flexShrink:0,
            }}>
              <Fi n="floppy-disk" size={13} color={projectId ? 'var(--clr-primary)' : '#0C0A08'}/>
              {projectId ? t('حفظ التغييرات','Save Changes') : t('احفظ المشروع','Save Project')}
              {!projectId && <span style={{ width:6, height:6, borderRadius:'50%', background:'#0C0A08', marginInlineStart:2 }}/>}
            </button>
          )}

          {/* Container status badge */}
          {container && (
            <div style={{ display:'flex', alignItems:'center', gap:6, padding:'3px 10px', background:'rgba(0,201,100,0.1)', border:'1px solid rgba(0,201,100,0.3)', borderRadius:'var(--r-full)', fontSize:'0.72rem', color:'#4ade80' }}>
              <span style={{ width:6, height:6, borderRadius:'50%', background:'#4ade80', animation:'blink 2s ease-in-out infinite', display:'inline-block' }}/>
              🐳 {container.id}
              <button
                title={t('إيقاف الحاوية','Stop container')}
                onClick={async () => {
                  await runnerAPI.stopContainer(containerProjectId, activeLang)
                  setContainer(null)
                  toast(t('تم إيقاف الحاوية','Container stopped'), 'info')
                }}
                style={{ background:'none', border:'none', color:'rgba(0,201,100,0.7)', cursor:'pointer', padding:'0 2px', fontSize:'0.75rem', lineHeight:1 }}>
                ✕
              </button>
            </div>
          )}

          <div style={{ width:1, height:20, background:'var(--clr-border)', margin:'0 4px' }} />

          {[
            { icon:<Fi n="floppy-disk" size={14}/>, tip:'Ctrl+S',            action: openSaveModal },
            { icon:<Fi n="code-branch" size={14}/>, tip:t('تفرع','Fork'),    action:()=>toast(t('تم التفرع!','Forked!'),'success') },
            { icon:<Fi n="share"       size={14}/>, tip:t('مشاركة','Share'), action:()=>setShareOpen(true) },
            { icon:<Fi n="download"    size={14}/>, tip:t('تصدير','Export'),  action:() => {
                const activeFile = activeFileId ? files.find(f => f.id === activeFileId) : null
                const filename   = activeFile
                  ? activeFile.name
                  : `${LANG_BASE[activeLang]}.${LANG_EXT[activeLang]}`
                const blob = new Blob([code], { type: 'text/plain;charset=utf-8' })
                const url  = URL.createObjectURL(blob)
                const a    = document.createElement('a')
                a.href = url; a.download = filename
                document.body.appendChild(a); a.click()
                document.body.removeChild(a)
                URL.revokeObjectURL(url)
                toast('تم التصدير', 'success')
              }},
          ].map(({icon,tip,action}) => (
            <button key={tip} title={tip} onClick={action} style={{
              background:'transparent', border:'1px solid transparent',
              borderRadius:'var(--r-sm)', width:32, height:32,
              display:'flex', alignItems:'center', justifyContent:'center',
              color:'var(--clr-text-muted)', cursor:'pointer', transition:'all 0.15s',
            }}
            onMouseEnter={e=>{e.currentTarget.style.background='rgba(255,255,255,0.06)';e.currentTarget.style.color='var(--clr-text-primary)';e.currentTarget.style.borderColor='var(--clr-border)'}}
            onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.color='var(--clr-text-muted)';e.currentTarget.style.borderColor='transparent'}}>
              {icon}
            </button>
          ))}

          {/* Challenge submit button — only shown when a challenge is active */}
          {activeChallenge && (
            <>
              <div style={{ width:1, height:20, background:'var(--clr-border)', margin:'0 4px' }} />
              <button onClick={submitChallenge} disabled={submitting} style={{
                display:'flex', alignItems:'center', gap:6,
                background:'var(--grad-primary)',
                color:'#0C0A08', padding:'0 14px', height:34, fontSize:'0.8rem', fontWeight:700,
                borderRadius:'var(--r-full)', border:'none', cursor:'pointer', flexShrink:0,
                opacity: submitting ? 0.7 : 1,
              }}>
                {submitting
                  ? <><Fi n="spinner" size={12} style={{animation:'spin 0.8s linear infinite'}}/> {t('جارٍ التقديم...','Submitting...')}</>
                  : <><Fi n="paper-plane" size={12}/> {t('تقديم الحل','Submit Solution')}</>
                }
              </button>
              <span style={{ fontSize:'0.75rem', color:'var(--clr-accent)', fontWeight:600, maxWidth:120, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}
                title={activeChallenge.titleAr}>
                {t(activeChallenge.titleAr, activeChallenge.titleEn)}
              </span>
            </>
          )}
        </div>

        {/* CENTER: lang + font */}
        <div style={{ display:'flex', alignItems:'center', gap:8, flex:1, justifyContent:'center' }}>
          <div style={{ display:'flex', alignItems:'center', background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-md)', overflow:'hidden' }}>
            {Object.entries(LANG_NAMES).map(([lang, label]) => (
              <button key={lang} onClick={()=>switchLang(lang)} style={{
                display:'flex', alignItems:'center', gap:5,
                padding:'5px 12px', border:'none',
                background: activeLang===lang ? 'var(--clr-primary-dim)' : 'transparent',
                color: activeLang===lang ? 'var(--clr-primary)' : 'var(--clr-text-muted)',
                fontSize:'0.75rem', fontWeight: activeLang===lang ? 600 : 400,
                cursor:'pointer', transition:'all 0.15s', borderRadius:0,
                borderInlineEnd:'1px solid var(--clr-border)',
              }}>
                <span style={{ color: LANG_COLOR[lang] }}>{LANG_ICON_CMP[lang]}</span>
                {label}
              </button>
            ))}
          </div>

          <div style={{ display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
            <span style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)', fontFamily:'var(--font-code)' }}>{fontSize}px</span>
            <input type="range" min={11} max={20} value={fontSize}
              onChange={e=>setFontSize(+e.target.value)}
              style={{ width:56, accentColor:'var(--clr-primary)' }} />
          </div>
        </div>

        {/* RIGHT: AI + Preview + Publish */}
        <div style={{ display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>

          {/* Arabic keyword reference — only shown when Arabic lang is active */}
          {activeLang === 'arabic' && (
            <button onClick={()=>setShowArabicRef(s=>!s)} style={{
              display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px',
              background: showArabicRef ? 'rgba(212,175,55,0.15)' : 'transparent',
              border:`1px solid ${showArabicRef ? 'rgba(212,175,55,0.4)' : 'var(--clr-border)'}`,
              borderRadius:'var(--r-full)', fontSize:'0.8rem', fontWeight:700,
              color: showArabicRef ? 'var(--clr-primary)' : 'var(--clr-text-muted)',
              cursor:'pointer', transition:'all 0.2s', fontFamily:'Cairo,sans-serif',
            }}>
              <span style={{fontSize:13,fontFamily:'Cairo,sans-serif',fontWeight:900}}>ع</span>
              {t('مرجع الكلمات','Keywords')}
            </button>
          )}

          <button onClick={()=>setShowAI(s=>!s)} style={{
            display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px',
            background: showAI ? 'var(--clr-primary-dim)' : 'transparent',
            border:`1px solid ${showAI ? 'rgba(212,175,55,0.4)' : 'var(--clr-border)'}`,
            borderRadius:'var(--r-full)', fontSize:'0.8rem', fontWeight:600,
            color: showAI ? 'var(--clr-primary)' : 'var(--clr-text-muted)',
            cursor:'pointer', transition:'all 0.2s',
          }}>
            <Fi n="robot" size={14} color={showAI ? 'var(--clr-primary)' : 'var(--clr-text-muted)'}/>
            {t(showAI?'أخفِ AI':'AI', showAI?'Hide AI':'AI')}
          </button>

          <div style={{ display:'flex', alignItems:'center', gap:0, background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-full)', overflow:'hidden' }}>
            <button onClick={()=>setShowPreview(s=>!s)} style={{
              display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px',
              background: showPreview ? 'rgba(240,223,160,0.1)' : 'transparent',
              border:'none', borderInlineEnd:'1px solid var(--clr-border)',
              fontSize:'0.8rem', fontWeight:600,
              color: showPreview ? 'var(--clr-accent)' : 'var(--clr-text-muted)',
              cursor:'pointer', transition:'all 0.2s',
            }}>
              <Fi n="eye" size={13} color={showPreview ? 'var(--clr-accent)' : 'var(--clr-text-muted)'}/>
              {t('معاينة','Preview')}
            </button>
            <button
              title={t('فتح في تاب جديد','Open in new tab')}
              onClick={() => {
                const src = files.length > 0
                  ? (buildPreviewHTML(files) || code)
                  : activeLang === 'html' ? code : previewSrc
                if (!src) { toast(t('لا يوجد محتوى للمعاينة','No preview content'), 'warning'); return }
                const win = window.open('', '_blank')
                if (win) { win.document.open(); win.document.write(src); win.document.close() }
              }}
              style={{
                display:'flex', alignItems:'center', justifyContent:'center',
                width:32, height:34, background:'transparent', border:'none',
                color:'var(--clr-text-muted)', cursor:'pointer', transition:'color 0.2s',
              }}
              onMouseEnter={e => e.currentTarget.style.color='var(--clr-accent)'}
              onMouseLeave={e => e.currentTarget.style.color='var(--clr-text-muted)'}>
              <Fi n="external-link" size={13}/>
            </button>
          </div>

          <button onClick={()=>{setPublishOpen(true);setPublishStep(0)}} style={{
            display:'flex', alignItems:'center', gap:6, height:34, padding:'0 16px',
            background:'var(--grad-primary)', border:'none',
            borderRadius:'var(--r-full)', fontSize:'0.8rem', fontWeight:700, color:'#0C0A08',
            cursor:'pointer', boxShadow:'0 2px 14px rgba(212,175,55,0.4)', transition:'opacity 0.2s',
          }}
          onMouseEnter={e=>e.currentTarget.style.opacity='0.85'}
          onMouseLeave={e=>e.currentTarget.style.opacity='1'}>
            <Fi n="rocket" size={13}/>
            {t('نشر','Publish')}
          </button>
        </div>
      </div>

      {/* Body */}
      <PanelGroup direction="horizontal" style={{ height:'calc(100vh - var(--nav-height) - 52px)' }}>

        {/* ── File Sidebar ── */}
        <Panel id="sidebar" order={1} defaultSize={16} minSize={10} maxSize={28}>
        <aside className="file-sidebar" style={{ height:'100%' }}>
          <div className="sidebar-header">
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <Fi n="folder" size={12} color="var(--clr-primary)"/>
              <span style={{ fontSize:'0.68rem', fontWeight:700, color:'var(--clr-text-muted)', textTransform:'uppercase', letterSpacing:'0.08em' }}>{t('الملفات','Files')}</span>
            </div>
          </div>
          <div className="file-tree">
            <div style={{ padding:'8px 14px 4px', fontSize:'0.68rem', fontWeight:600, color:'var(--clr-text-muted)', display:'flex', alignItems:'center', gap:5 }}>
              <Fi n="folder" size={11} color="var(--clr-primary)"/>{t('مشروعي','My Project')}
            </div>
            {files.length === 0 ? (
              <div style={{ padding:'24px 14px', textAlign:'center', color:'var(--clr-text-muted)' }}>
                <Fi n="robot" size={26} color="var(--clr-primary)" style={{ margin:'0 auto 10px', display:'block', opacity:0.45 }}/>
                <p style={{ fontSize:'0.72rem', lineHeight:1.7, margin:0 }}>
                  {t('اطلب من AI إنشاء ملف','Ask AI to create a file')}<br/>
                  <span style={{ fontSize:'0.68rem', color:'var(--clr-accent)' }}>{t('"اعمل صفحة HTML"','"Make an HTML page"')}</span>
                </p>
              </div>
            ) : (
              files.map(f => (
                <div key={f.id} className={`file-tree-item${activeFileId===f.id?' active':''}`} onClick={()=>switchToFile(f)}>
                  <span style={{ color: LANG_COLOR[f.lang] }}>{LANG_ICON_CMP[f.lang]}</span>
                  <span style={{ fontFamily:'var(--font-code)', fontSize:'0.78rem' }}>{f.name}</span>
                  {activeFileId===f.id && <div style={{ marginInlineStart:'auto', width:6, height:6, borderRadius:'50%', background:'var(--clr-primary)', flexShrink:0 }}/>}
                </div>
              ))
            )}
          </div>
          </aside>
        </Panel>

        <PanelResizeHandle className="panel-handle" />

        {/* ── 2. Editor + Terminal ── */}
        <Panel id="editor" order={2} minSize={25}>
        <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden', background:'var(--clr-bg)' }}>
          {/* Tabs */}
          <div className="tab-bar">
            {files.length === 0 ? (
              <div className="editor-tab active">
                <span style={{ color: LANG_COLOR[activeLang] }}>{LANG_ICON_CMP[activeLang]}</span>
                <span>untitled</span>
              </div>
            ) : (
              openFileIds.map(id => {
                const f = files.find(fi => fi.id === id)
                if (!f) return null
                return (
                  <div key={f.id} className={`editor-tab${activeFileId===f.id?' active':''}`} onClick={()=>switchToFile(f)}
                    style={{ display:'flex', alignItems:'center', gap:5, paddingInlineEnd:6 }}>
                    <span style={{ color: LANG_COLOR[f.lang] }}>{LANG_ICON_CMP[f.lang]}</span>
                    <span>{f.name}</span>
                    <button
                      onClick={e => closeTab(f.id, e)}
                      title={t('إغلاق التاب','Close tab')}
                      style={{ background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', padding:'0 2px', display:'flex', alignItems:'center', lineHeight:1, borderRadius:3, opacity:0.6, transition:'opacity 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.opacity='1'}
                      onMouseLeave={e => e.currentTarget.style.opacity='0.6'}>
                      <Fi n="cross-small" size={12}/>
                    </button>
                  </div>
                )
              })
            )}
          </div>

          {/* Code Area — CodeMirror 6 */}
          <div style={{ flex:1, overflow:'hidden', minHeight:0, direction:'ltr' }}>
            <CodeMirror
              key={activeLang}
              value={code}
              height="100%"
              theme={oneDark}
              extensions={[CM_LANG[activeLang]]}
              onChange={handleCodeChange}
              basicSetup={{
                lineNumbers: true,
                highlightActiveLineGutter: true,
                highlightSpecialChars: true,
                foldGutter: true,
                drawSelection: true,
                dropCursor: true,
                allowMultipleSelections: true,
                indentOnInput: true,
                syntaxHighlighting: true,
                bracketMatching: true,
                closeBrackets: true,
                autocompletion: true,
                rectangularSelection: true,
                crosshairCursor: false,
                highlightActiveLine: true,
                highlightSelectionMatches: true,
                closeBracketsKeymap: true,
                defaultKeymap: true,
                searchKeymap: true,
                historyKeymap: true,
                foldKeymap: true,
                completionKeymap: true,
                lintKeymap: true,
              }}
              style={{ fontSize: fontSize + 'px', height:'100%', fontFamily:"'JetBrains Mono','Fira Code',Consolas,monospace" }}
            />
          </div>

          {/* Terminal */}
          <div className="terminal-panel">
            <div className="terminal-header">
              <Fi n="terminal" size={12} color="var(--clr-text-muted)"/>
              <span style={{ flex:1, fontSize:'0.72rem', fontWeight:600, color:'var(--clr-text-muted)', fontFamily:'var(--font-code)', marginInlineStart:7 }}>
                {t('الطرفية','Terminal')}
              </span>
              {statusMode === 'error' && (
                <button
                  onClick={() => {
                    const errorLine = [...lines].reverse().find(l => l.type === 'error')
                    setErrorToExplain({ text: errorLine?.text || 'خطأ في التشغيل', ts: Date.now() })
                    setShowAI(true)
                  }}
                  style={{ display:'flex', alignItems:'center', gap:5, padding:'3px 10px', fontSize:'0.7rem', fontWeight:600, background:'rgba(212,80,74,0.12)', color:'var(--clr-red)', border:'1px solid rgba(212,80,74,0.3)', borderRadius:'var(--r-full)', cursor:'pointer', transition:'background 0.2s', fontFamily:'inherit', marginInlineEnd:8 }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(212,80,74,0.22)'}
                  onMouseLeave={e => e.currentTarget.style.background='rgba(212,80,74,0.12)'}>
                  <Fi n="robot" size={11} color="var(--clr-red)"/>
                  {t('اشرح الخطأ','Explain Error')}
                </button>
              )}
              <span style={{ fontSize:'0.68rem', color:'var(--clr-text-muted)', fontFamily:'var(--font-code)', opacity:0.6 }}>
                Ctrl+Enter
              </span>
            </div>
            <div className="terminal-body" ref={termRef}>
              {lines.length === 0 && (
                <>
                  <span className="t-success">كود عربي IDE — جاهز</span>
                  <span className="t-comment">اضغط ▶ أو Ctrl+Enter للتشغيل</span>
                </>
              )}
              {lines.map((l, i) => (
                <span key={i} className={`t-${l.type}`}>{l.text || '\u00A0'}</span>
              ))}
              {running && <span className="terminal-cursor" />}
            </div>
            {running && (
              <div className="terminal-input-row">
                <span style={{ color:'var(--clr-primary)', fontFamily:'var(--font-code)', fontSize:'0.85rem', padding:'0 4px' }}>›</span>
                <input
                  ref={stdinRef}
                  className="terminal-stdin"
                  placeholder="اكتب هنا واضغط Enter…"
                  onKeyDown={sendStdin}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  dir="auto"
                />
              </div>
            )}
          </div>

          {/* Status Bar */}
          <div className={`status-bar${statusMode==='success'?' success':statusMode==='running'?' running':''}`}>
            <span style={{display:'flex',alignItems:'center',gap:4}}><i className="fi fi-rr-keyboard" style={{fontSize:11}}/> {LANG_NAMES[activeLang]}</span>
            <span>UTF-8</span>
            <span style={{ flex:1 }} />
            <span>{statusMode==='running' ? t('جارٍ التشغيل...','Running...') : statusMode==='success' ? t('تم التنفيذ','Executed') : t('جاهز','Ready')}</span>
          </div>
        </div>
        </Panel>

        {/* ── 3. Preview Panel ── */}
        {showPreview && (<>
          <PanelResizeHandle className="panel-handle" />
          <Panel id="preview" order={3} defaultSize={24} minSize={15}>
          <div style={{ height:'100%', display:'flex', flexDirection:'column', background:'#0d0f1a' }}>
            {/* Preview Header */}
            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 12px', borderBottom:'1px solid var(--clr-border)', background:'var(--clr-card)', flexShrink:0 }}>
              <div style={{ display:'flex', gap:5 }}>
                <div style={{ width:10, height:10, borderRadius:'50%', background:'#FF5F57' }} />
                <div style={{ width:10, height:10, borderRadius:'50%', background:'#FEBC2E' }} />
                <div style={{ width:10, height:10, borderRadius:'50%', background:'#28C840' }} />
              </div>
              <div style={{ flex:1, display:'flex', alignItems:'center', gap:6, background:'rgba(255,255,255,0.05)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-sm)', padding:'3px 10px', cursor:'text' }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--clr-text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/>
                </svg>
                <span style={{ fontSize:'0.74rem', color:'var(--clr-text-muted)', fontFamily:'var(--font-code)' }}>
                  {activeLang === 'html' ? 'localhost:3000' : t('معاينة المشروع','Project Preview')}
                </span>
              </div>
              <button
                onClick={() => {
                  const src = files.length > 0
                    ? buildPreviewHTML(files)
                    : activeLang === 'html' ? code : null
                  if (src) { setPreviewSrc(src); bumpPreviewKey() }
                }}
                style={{ background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', padding:'3px', borderRadius:'var(--r-sm)', display:'flex', transition:'color 0.2s' }}
                title={t('تحديث','Refresh')}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>
                </svg>
              </button>
              <button
                onClick={() => {
                  const src = previewSrc || (activeLang === 'html' ? code : null)
                  if (!src) return
                  const win = window.open('', '_blank')
                  if (win) { win.document.open(); win.document.write(src); win.document.close() }
                }}
                title={t('فتح في تاب جديد','Open in new tab')}
                style={{ background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', padding:'3px', borderRadius:'var(--r-sm)', display:'flex', transition:'color 0.2s' }}>
                <Fi n="external-link" size={13}/>
              </button>
              <button onClick={() => setShowPreview(false)} style={{ background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', fontSize:'0.9rem', lineHeight:1 }}>✕</button>
            </div>

            {/* Preview Content */}
            {(() => {
              const src = previewSrc || (activeLang === 'html' ? code : null)
              if (src) return (
                <iframe
                  ref={previewRef}
                  key={previewKey}
                  title="Preview"
                  srcDoc={src}
                  sandbox="allow-scripts allow-same-origin allow-modals"
                  style={{ flex:1, border:'none', background:'#fff', width:'100%' }}
                />
              )
              return (
                <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:16, padding:24, color:'var(--clr-text-muted)' }}>
                  <div style={{ width:56, height:56, borderRadius:'50%', background:'rgba(0,201,167,0.1)', border:'1px solid rgba(0,201,167,0.2)', display:'flex', alignItems:'center', justifyContent:'center' }}><i className="fi fi-rr-eye" style={{fontSize:22,color:'var(--clr-primary)'}}/></div>
                  <p style={{ fontSize:'0.88rem', textAlign:'center', lineHeight:1.6 }}>
                    {t('المعاينة المباشرة متاحة لـ HTML وReact.','Live preview for HTML & React projects.')}<br/>
                    <span style={{ color:'var(--clr-primary)', fontWeight:600 }}>{t('اطلب من AI إنشاء مشروع كامل','Ask AI to create a full project')}</span>
                  </p>
                  <button className="btn btn-primary btn-sm" onClick={runCode}>{t('▶ تشغيل الآن','▶ Run Now')}</button>
                </div>
              )
            })()}
          </div>
          </Panel>
        </>)}

        {/* ── 4. AI Assistant Panel ── */}
        {showAI && (<>
          <PanelResizeHandle className="panel-handle" />
          <Panel id="ai" order={4} defaultSize={20} minSize={15}>
          <div style={{ height:'100%', overflow:'hidden', display:'flex', flexDirection:'column', borderInlineStart:'1px solid var(--clr-border)' }}>
            <AIAssistant
              code={code}
              language={activeLang}
              aiPrompt={wasAIGenerated ? aiPrompt : null}
              onCreateFile={createFileFromAI}
              onCreateFiles={createFilesFromAI}
              onClose={() => setShowAI(false)}
              errorToExplain={errorToExplain}
            />
          </div>
          </Panel>
        </>)}

        {/* ── 5. Arabic Keyword Reference Panel ── */}
        {showArabicRef && activeLang === 'arabic' && (<>
          <PanelResizeHandle className="panel-handle" />
          <Panel id="arabic-ref" order={5} defaultSize={16} minSize={13} maxSize={24}>
          <div style={{ height:'100%', display:'flex', flexDirection:'column', background:'var(--clr-surface)', borderInlineStart:'1px solid var(--clr-border)', overflow:'hidden' }}>
            {/* Header */}
            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', borderBottom:'1px solid var(--clr-border)', background:'var(--clr-card)', flexShrink:0 }}>
              <span style={{ width:28, height:28, borderRadius:'var(--r-sm)', background:'var(--clr-primary-dim)', border:'1px solid rgba(212,175,55,0.3)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Cairo,sans-serif', fontWeight:900, fontSize:14, color:'var(--clr-primary)' }}>ع</span>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:'0.85rem', color:'var(--clr-primary)' }}>{t('مرجع الكلمات العربية','Arabic Keywords')}</div>
                <div style={{ fontSize:'0.68rem', color:'var(--clr-text-muted)' }}>{t('كلمات مفتاحية → Python','Keywords → Python')}</div>
              </div>
              <button onClick={() => setShowArabicRef(false)} style={{ background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', padding:4, display:'flex' }}>
                <Fi n="cross-small" size={16}/>
              </button>
            </div>
            {/* Keywords list */}
            <div style={{ flex:1, overflowY:'auto', padding:'8px 0' }}>
              {KEYWORD_REFERENCE.map((kw, i) => (
                <div key={i} style={{ padding:'7px 14px', borderBottom:'1px solid rgba(255,255,255,0.04)', cursor:'pointer', transition:'background 0.1s' }}
                  onClick={() => {
                    navigator.clipboard.writeText(kw.ar)
                    toast(t(`نُسخ: ${kw.ar}`, `Copied: ${kw.ar}`), 'success', 1500)
                  }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(212,175,55,0.05)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:3 }}>
                    <span style={{ fontFamily:'Cairo,sans-serif', fontWeight:800, fontSize:'0.9rem', color:'var(--clr-primary)', direction:'rtl' }}>{kw.ar}</span>
                    <span style={{ fontSize:'0.65rem', color:'var(--clr-text-muted)' }}>→</span>
                    <span style={{ fontFamily:'var(--font-code)', fontSize:'0.78rem', color:'var(--clr-purple)' }}>{kw.en}</span>
                  </div>
                  <div style={{ fontFamily:'var(--font-code)', fontSize:'0.7rem', color:'var(--clr-text-muted)', direction:'ltr', textAlign:'left', opacity:0.8 }}>{kw.example}</div>
                </div>
              ))}
              <div style={{ padding:'12px 14px', fontSize:'0.72rem', color:'var(--clr-text-muted)', lineHeight:1.7, borderTop:'1px solid var(--clr-border)', marginTop:4 }}>
                <div style={{ fontWeight:700, marginBottom:4, color:'var(--clr-text-secondary)' }}>{t('💡 ملاحظة','💡 Note')}</div>
                {t('أسماء المتغيرات والدوال تبقى عربية — Python تدعمها مباشرة.','Variable & function names stay Arabic — Python supports them natively.')}
              </div>
            </div>
          </div>
          </Panel>
        </>)}

      </PanelGroup>

      {/* Publish Modal — Replit style */}
      {publishOpen && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', backdropFilter:'blur(6px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2100 }}
          onClick={e => e.target===e.currentTarget && resetPublish()}>
          <div style={{ background:'var(--clr-card)', border:'1px solid rgba(110,64,201,0.35)', borderRadius:'var(--r-lg)', padding:'0', width:'92%', maxWidth:500, boxShadow:'0 24px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(110,64,201,0.15)', animation:'fadeInUp 0.28s ease', overflow:'hidden' }}>
            {/* Modal Header */}
            <div style={{ background:'linear-gradient(135deg,rgba(110,64,201,0.25),rgba(155,89,182,0.15))', borderBottom:'1px solid rgba(110,64,201,0.2)', padding:'20px 24px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <div style={{ width:36, height:36, borderRadius:'var(--r-sm)', background:'linear-gradient(135deg,#6E40C9,#9B59B6)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2L12 16M12 2l-4 5M12 2l4 5"/><path d="M4 20h16"/>
                  </svg>
                </div>
                <div>
                  <h3 style={{ margin:0, fontSize:'1rem', fontWeight:700 }}>{t('نشر المشروع','Publish Project')}</h3>
                  <p style={{ margin:0, fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>{t('انشر تطبيقك للعالم','Deploy your app to the world')}</p>
                </div>
              </div>
              <button onClick={resetPublish} style={{ background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', fontSize:'1.1rem' }}>✕</button>
            </div>

            <div style={{ padding:'24px' }}>
              {publishStep === 0 && (
                <>
                  {/* Deploy options */}
                  <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:20 }}>
                    {[
                      { fi:'globe',   title: t('موقع ثابت','Static Site'), desc: t('HTML/CSS/JS بدون خادم','HTML/CSS/JS — no server'), active: activeLang === 'html', color:'var(--clr-accent)' },
                      { fi:'browser', title: t('تطبيق ويب','Web App'),    desc: t('خادم Node.js مُدار','Managed Node.js server'),   color:'var(--clr-purple)' },
                      { fi:'lock',    title: t('مخصص','Custom'), desc: t('Docker وغيره','Docker & more'), disabled: true, color:'var(--clr-text-muted)' },
                    ].map((opt, i) => (
                      <div key={i} style={{ display:'flex', alignItems:'center', gap:14, padding:'12px 16px', borderRadius:'var(--r-sm)', border:`1px solid ${opt.active ? 'rgba(212,175,55,0.4)' : 'var(--clr-border)'}`, background: opt.active ? 'rgba(212,175,55,0.07)' : 'rgba(212,175,55,0.02)', opacity: opt.disabled ? 0.4 : 1, cursor: opt.disabled ? 'not-allowed' : 'pointer', transition:'all 0.2s' }}>
                        <div style={{ width:36, height:36, borderRadius:'var(--r-sm)', background:'rgba(255,255,255,0.06)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                          <i className={`fi fi-rr-${opt.fi}`} style={{fontSize:16,color:opt.color}}/>
                        </div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:'0.88rem', fontWeight:600, display:'flex', alignItems:'center', gap:6 }}>
                            {opt.title}
                            {opt.active && <span style={{ fontSize:'0.65rem', padding:'1px 7px', background:'var(--clr-primary-dim)', color:'var(--clr-primary)', borderRadius:'var(--r-full)', fontWeight:700 }}>{t('مُوصى','Recommended')}</span>}
                          </div>
                          <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)', marginTop:2 }}>{opt.desc}</div>
                        </div>
                        {opt.active && (
                          <div style={{ width:18, height:18, borderRadius:'50%', background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#0C0A08" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={handlePublish}
                    style={{ width:'100%', padding:'11px', background:'var(--grad-primary)', border:'none', borderRadius:'var(--r-sm)', color:'#0C0A08', fontSize:'0.9rem', fontWeight:700, cursor:'pointer', fontFamily:'inherit', boxShadow:'0 4px 20px rgba(212,175,55,0.35)', transition:'transform 0.2s, box-shadow 0.2s' }}
                    onMouseEnter={e => { e.currentTarget.style.transform='translateY(-1px)'; e.currentTarget.style.boxShadow='0 6px 26px rgba(212,175,55,0.5)' }}
                    onMouseLeave={e => { e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='0 4px 20px rgba(212,175,55,0.35)' }}>
                    <i className="fi fi-rr-rocket" style={{fontSize:14}}/> {t('نشر الآن','Deploy Now')}
                  </button>
                </>
              )}

              {(publishStep === 1 || publishStep === 2) && (
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:20, padding:'12px 0' }}>
                  <div style={{ position:'relative', width:64, height:64 }}>
                    <div style={{ position:'absolute', inset:0, borderRadius:'50%', border:'3px solid rgba(212,175,55,0.15)' }} />
                    <div style={{ position:'absolute', inset:0, borderRadius:'50%', border:'3px solid transparent', borderTopColor:'var(--clr-primary)', animation:'spin 0.9s linear infinite' }} />
                    <span style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <i className={`fi fi-rr-${publishStep === 1 ? 'hammer' : 'rocket'}`} style={{fontSize:22, color:'var(--clr-primary)'}}/>
                    </span>
                  </div>
                  <div style={{ textAlign:'center' }}>
                    <p style={{ fontWeight:700, marginBottom:4 }}>{publishStep === 1 ? t('جارٍ البناء...','Building...') : t('جارٍ النشر...','Deploying...')}</p>
                    <p style={{ fontSize:'0.8rem', color:'var(--clr-text-muted)' }}>{publishStep === 1 ? t('تحضير ملفات المشروع','Preparing project files') : t('رفع التطبيق إلى السحابة','Uploading app to cloud')}</p>
                  </div>
                  {/* Step indicators */}
                  <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                    {[t('بناء','Build'), t('نشر','Deploy'), t('مباشر','Live')].map((s, i) => (
                      <div key={i} style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <div style={{ width:8, height:8, borderRadius:'50%', background: i < publishStep ? 'var(--clr-primary)' : i === publishStep - 1 ? 'var(--clr-primary-dark)' : 'var(--clr-border)', transition:'background 0.4s' }} />
                        <span style={{ fontSize:'0.72rem', color: i < publishStep ? 'var(--clr-primary)' : 'var(--clr-text-muted)' }}>{s}</span>
                        {i < 2 && <div style={{ width:20, height:1, background:'var(--clr-border)' }} />}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {publishStep === 3 && (
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:16, padding:'8px 0' }}>
                  <div style={{ width:64, height:64, borderRadius:'50%', background:'rgba(130,191,138,0.12)', border:'2px solid rgba(130,191,138,0.35)', display:'flex', alignItems:'center', justifyContent:'center', animation:'fadeInUp 0.4s ease' }}>
                    <i className="fi fi-ss-check-circle" style={{fontSize:28,color:'var(--clr-green)'}}/>
                  </div>
                  <div style={{ textAlign:'center' }}>
                    <h4 style={{ margin:'0 0 6px', color:'var(--clr-green)' }}>{t('تم النشر بنجاح!','Published Successfully!')}</h4>
                    <p style={{ fontSize:'0.8rem', color:'var(--clr-text-muted)', margin:'0 0 16px' }}>{t('مشروعك الآن متاح للجميع','Your project is now live for everyone')}</p>
                  </div>
                  <div style={{ width:'100%', display:'flex', gap:8, background:'rgba(130,191,138,0.06)', border:'1px solid rgba(130,191,138,0.25)', borderRadius:'var(--r-sm)', padding:'10px 12px', alignItems:'center' }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--clr-green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 010 20"/></svg>
                    <span style={{ flex:1, fontSize:'0.78rem', fontFamily:'var(--font-code)', color:'var(--clr-green)' }}>kodarabi.com/p/my-project</span>
                    <button onClick={() => { navigator.clipboard.writeText('https://kodarabi.com/p/my-project'); toast(t('تم النسخ!','Copied!'), 'success') }}
                      style={{ background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', fontSize:'0.75rem', fontFamily:'inherit', display:'flex', alignItems:'center', gap:4 }}>
                      📋 {t('نسخ','Copy')}
                    </button>
                  </div>
                  <button onClick={resetPublish} style={{ width:'100%', padding:'10px', background:'var(--clr-primary-dim)', border:'1px solid rgba(212,175,55,0.3)', borderRadius:'var(--r-sm)', color:'var(--clr-primary)', fontSize:'0.88rem', fontWeight:600, cursor:'pointer', fontFamily:'inherit' }}>
                    {t('إغلاق','Close')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Save Project Modal */}
      {showSaveModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(6px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2200 }}
          onClick={e => e.target===e.currentTarget && setShowSaveModal(false)}>
          <div style={{ background:'var(--clr-card)', border:'1px solid rgba(212,175,55,0.3)', borderRadius:'var(--r-lg)', padding:32, width:'90%', maxWidth:420, boxShadow:'var(--shadow-lg)', animation:'fadeInUp 0.25s ease' }}>
            {/* Header */}
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:24 }}>
              <div style={{ width:38, height:38, borderRadius:'var(--r-sm)', background:'var(--grad-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <Fi n="floppy-disk" size={17} color="#0C0A08"/>
              </div>
              <div>
                <div style={{ fontWeight:700, fontSize:'1rem' }}>{t('حفظ المشروع','Save Project')}</div>
                <div style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)' }}>
                  {files.length > 0
                    ? t(`${files.length} ملفات`, `${files.length} files`)
                    : t('ملف واحد','Single file')}
                  {' · '}{LANG_NAMES[activeLang]}
                </div>
              </div>
              <button onClick={() => setShowSaveModal(false)} style={{ marginInlineStart:'auto', background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', padding:4, display:'flex' }}>
                <Fi n="cross-small" size={18}/>
              </button>
            </div>

            {/* Title input */}
            <label style={{ fontSize:'0.78rem', fontWeight:600, color:'var(--clr-text-secondary)', display:'block', marginBottom:8 }}>
              {t('اسم المشروع','Project Name')}
            </label>
            <input
              className="input"
              value={saveTitle}
              onChange={e => setSaveTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && saveTitle.trim() && saveProject(saveTitle.trim())}
              placeholder={t('اكتب اسم المشروع...','Enter project name...')}
              autoFocus
              style={{ width:'100%', marginBottom:20 }}
            />

            {/* Files preview */}
            {files.length > 0 && (
              <div style={{ background:'var(--clr-surface)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-sm)', padding:'10px 14px', marginBottom:20 }}>
                <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)', marginBottom:6 }}>{t('الملفات المشمولة:','Included files:')}</div>
                {files.map((f, i) => (
                  <div key={i} style={{ display:'flex', alignItems:'center', gap:6, fontSize:'0.76rem', padding:'3px 0' }}>
                    <Fi n="file-code" size={11} color="var(--clr-primary)"/>
                    <span style={{ fontFamily:'var(--font-code)', color:'var(--clr-text-secondary)' }}>{f.name}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={() => setShowSaveModal(false)}
                className="btn btn-ghost" style={{ flex:1 }}>
                {t('إلغاء','Cancel')}
              </button>
              <button
                onClick={() => saveTitle.trim() && saveProject(saveTitle.trim())}
                disabled={!saveTitle.trim() || saving}
                className="btn btn-primary" style={{ flex:2, opacity: (!saveTitle.trim()||saving)?0.6:1 }}>
                {saving
                  ? <><Fi n="spinner" size={13} style={{animation:'spin 0.8s linear infinite'}}/> {t('جارٍ الحفظ...','Saving...')}</>
                  : <><Fi n="floppy-disk" size={13}/> {t('حفظ','Save')}</>
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {shareOpen && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2000 }}
          onClick={e => e.target===e.currentTarget && setShareOpen(false)}>
          <div style={{ background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-lg)', padding:40, width:'90%', maxWidth:480, boxShadow:'var(--shadow-lg), var(--shadow-glow)', animation:'fadeInUp 0.3s ease' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
              <h3 style={{display:'flex',alignItems:'center',gap:8}}><i className="fi fi-rr-share" style={{fontSize:16,color:'var(--clr-primary)'}}/>{t('مشاركة المشروع','Share Project')}</h3>
              <button onClick={() => setShareOpen(false)} style={{ background:'none', border:'none', color:'var(--clr-text-secondary)', cursor:'pointer', display:'flex' }}><i className="fi fi-rr-cross-small" style={{fontSize:18}}/></button>
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <input className="input" readOnly value="https://kodarabi.com/project/abc123" />
              <button className="btn btn-primary btn-sm" onClick={() => { navigator.clipboard.writeText('https://kodarabi.com/project/abc123'); toast(t('تم النسخ!','Copied!'), 'success') }}>
                {t('نسخ','Copy')}
              </button>
            </div>
            <div style={{ borderTop:'1px solid var(--clr-border)', margin:'20px 0 12px' }} />
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              {[
                { label:'Twitter', icon:<i className="fi fi-brands-twitter" style={{fontSize:13}}/> },
                { label:'WhatsApp', icon:<i className="fi fi-brands-whatsapp" style={{fontSize:13}}/> },
                { label:'LinkedIn', icon:<i className="fi fi-brands-linkedin" style={{fontSize:13}}/> },
              ].map(s => (
                <button key={s.label} className="btn btn-ghost btn-sm" style={{display:'flex',alignItems:'center',gap:5}} onClick={() => toast(t('تم!','Done!'), 'info')}>{s.icon} {s.label}</button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
