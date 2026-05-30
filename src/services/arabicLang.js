// Arabic Programming Language Support
// Maps Arabic keywords → Python keywords, then runs via Pyodide
// Arabic identifiers (variable/function names) are native Python — no translation needed

// Order matters: longer patterns must come before shorter ones to avoid partial matches
const KEYWORDS = [
  ['وإلا إذا', 'elif'],
  ['وإلا',     'else'],
  ['دالة',     'def'],
  ['إذا',      'if'],
  ['طالما',    'while'],
  ['لكل',      'for'],
  ['أرجع',     'return'],
  ['اطبع',     'print'],
  ['صحيح',     'True'],
  ['خطأ',      'False'],
  ['لاشيء',    'None'],
  ['استورد',   'import'],
  ['صنف',      'class'],
  ['جرب',      'try'],
  ['اقبض',     'except'],
  ['أخيراً',   'finally'],
  ['رفع',      'raise'],
  ['مرر',      'pass'],
  ['تابع',     'continue'],
  ['اكسر',     'break'],
  ['مدى',      'range'],
  ['طول',      'len'],
  ['نوع',      'type'],
  ['مدخل',     'input'],
  ['ليس',      'not'],
  ['في',       'in'],
  ['من',       'from'],
]

// Splits a line into alternating [code, string] segments so we don't
// replace keywords that appear inside string literals.
function splitSegments(line) {
  const segs = []
  let pos = 0
  let inStr = null

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (!inStr) {
      if (ch === '"' || ch === "'") {
        if (i > pos) segs.push({ isCode: true,  text: line.slice(pos, i) })
        inStr = ch
        pos = i
      }
    } else if (ch === inStr && line[i - 1] !== '\\') {
      segs.push({ isCode: false, text: line.slice(pos, i + 1) })
      inStr = null
      pos = i + 1
    }
  }
  if (pos < line.length) segs.push({ isCode: !inStr, text: line.slice(pos) })
  return segs
}

export function transpileArabic(source) {
  return source.split('\n').map(line => {
    // Split off the comment — everything from # onward is preserved as-is
    let commentIdx = -1
    let inStr = null
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (!inStr && (ch === '"' || ch === "'")) { inStr = ch }
      else if (inStr && ch === inStr && line[i - 1] !== '\\') { inStr = null }
      else if (!inStr && ch === '#') { commentIdx = i; break }
    }

    const code    = commentIdx < 0 ? line       : line.slice(0, commentIdx)
    const comment = commentIdx < 0 ? ''         : line.slice(commentIdx)

    const segs = splitSegments(code)
    const translated = segs.map(seg => {
      if (!seg.isCode) return seg.text
      let out = seg.text
      for (const [ar, en] of KEYWORDS) {
        out = out.split(ar).join(en)
      }
      return out
    }).join('')

    return translated + comment
  }).join('\n')
}

export const ARABIC_SAMPLE = `# ✨ برمجة بالعربية — كلمات مفتاحية عربية كاملة
# Python تدعم أسماء المتغيرات العربية نصياً

دالة مرحبا(اسم):
    اطبع("أهلاً يا", اسم, "👋")

دالة أولي(عدد):
    إذا عدد < 2:
        أرجع خطأ
    ي = 2
    طالما ي * ي <= عدد:
        إذا عدد % ي == 0:
            أرجع خطأ
        ي = ي + 1
    أرجع صحيح

مرحبا("مبرمج عربي")

اطبع("\\nالأعداد الأولية من ٢ إلى ٣٠:")
أعداد = []
لكل رقم في مدى(2, 31):
    إذا أولي(رقم):
        أعداد = أعداد + [رقم]

اطبع(أعداد)
اطبع("الإجمالي:", طول(أعداد), "عدد أولي")
`

// Keyword reference for the UI tooltip
export const KEYWORD_REFERENCE = [
  { ar: 'دالة',     en: 'def',    example: 'دالة اسمها(مُعامل):' },
  { ar: 'إذا',      en: 'if',     example: 'إذا شرط:' },
  { ar: 'وإلا إذا', en: 'elif',   example: 'وإلا إذا شرط:' },
  { ar: 'وإلا',     en: 'else',   example: 'وإلا:' },
  { ar: 'طالما',    en: 'while',  example: 'طالما شرط:' },
  { ar: 'لكل',      en: 'for',    example: 'لكل عنصر في قائمة:' },
  { ar: 'في',       en: 'in',     example: 'لكل ي في مدى(10):' },
  { ar: 'أرجع',     en: 'return', example: 'أرجع القيمة' },
  { ar: 'اطبع',     en: 'print',  example: 'اطبع("مرحباً")' },
  { ar: 'صحيح',     en: 'True',   example: 'نتيجة = صحيح' },
  { ar: 'خطأ',      en: 'False',  example: 'نتيجة = خطأ' },
  { ar: 'مدى',      en: 'range',  example: 'مدى(1, 10)' },
  { ar: 'طول',      en: 'len',    example: 'طول(قائمة)' },
]
