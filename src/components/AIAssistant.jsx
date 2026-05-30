import { useState, useRef, useEffect } from 'react'
const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
import { useLang } from '../context/LangContext'
import { useToast } from '../components/Toast'
import { aiAPI } from '../services/api'

const QUICK_AR = ['اشرح هذا الكود', 'أصلح الأخطاء', 'حسّن الأداء', 'اعمل صفحة HTML', 'اكتب اختبارات']
const QUICK_EN = ['Explain this code', 'Fix bugs', 'Improve performance', 'Make an HTML page', 'Write tests']

const LANG_EXT  = { python:'py', javascript:'js', html:'html', cpp:'cpp', java:'java' }
const LANG_BASE = { python:'main', javascript:'index', html:'index', cpp:'main', java:'Main' }

function detectLang(code) {
  if (/<html|<!DOCTYPE/i.test(code))          return 'html'
  if (/#include\s*<|int\s+main\s*\(/.test(code)) return 'cpp'
  if (/public\s+class\s+\w+|System\.out/.test(code)) return 'java'
  if (/\bdef \w+\s*\(|\bprint\s*\(/.test(code))  return 'python'
  return 'javascript'
}

const LANG_FROM_EXT = {
  js:'javascript', jsx:'javascript', ts:'javascript', tsx:'javascript', mjs:'javascript',
  py:'python', html:'html', htm:'html', css:'html', svg:'html',
  cpp:'cpp', cc:'cpp', cxx:'cpp', h:'cpp', hpp:'cpp',
  java:'java',
}

function langFromFilename(name) {
  const ext = name.split('.').pop().toLowerCase()
  return LANG_FROM_EXT[ext] || 'javascript'
}

function extractMultipleFiles(reply) {
  const parts = reply.split(/<!--\s*FILE:\s*/)
  if (parts.length < 3) return null
  const files = []
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i]
    const nameEnd = part.indexOf(' -->')
    if (nameEnd === -1) continue
    const name = part.slice(0, nameEnd).trim()
    const rest = part.slice(nameEnd + 4).trim()
    const fenceMatch = rest.match(/^```[\w]*\n?([\s\S]*?)```/)
    const code = fenceMatch ? fenceMatch[1].trim() : rest.split(/<!--\s*FILE:/)[0].trim()
    if (name && code) files.push({ name, lang: langFromFilename(name), code })
  }
  return files.length >= 2 ? files : null
}

function extractFromReply(reply) {
  // Extract markdown code block
  const match = reply.match(/```[\w]*\n?([\s\S]*?)```/)
  if (match) {
    const codePart = match[1].trim()
    const textPart = reply.replace(/```[\w]*\n?[\s\S]*?```/g, '').trim()
    return { codePart, textPart }
  }
  // No markdown fence — check if entire reply looks like code
  const looksLikeCode = /^(def |function |class |#include|public class|<!DOCTYPE|const |let |var |import )/.test(reply.trim())
  if (looksLikeCode) return { codePart: reply.trim(), textPart: '' }
  // Inline code patterns without fences
  const hasCode = /def \w+\s*\(|function \w+\s*\(|class \w+\s*[\{:]|#include\s*<|public class \w+|<html/.test(reply)
  if (hasCode) return { codePart: reply.trim(), textPart: '' }
  return { codePart: null, textPart: reply }
}

export default function AIAssistant({ code, language, aiPrompt, onCreateFile, onCreateFiles, onClose, errorToExplain }) {
  const { t, lang } = useLang()
  const toast = useToast()

  const initMsg = aiPrompt
    ? (lang === 'ar'
        ? `تم تحميل الكود الذي أنشأته! 🎉\n\nطلبك كان: "${aiPrompt}"\n\nيمكنني شرح الكود، تحسينه، إصلاح أي أخطاء، أو إضافة ميزات جديدة. اسألني ما تريد!`
        : `Your AI-generated code is loaded! 🎉\n\nYour request was: "${aiPrompt}"\n\nI can explain the code, improve it, fix bugs, or add new features. Ask me anything!`)
    : (lang === 'ar'
        ? 'أهلاً! أنا مساعدك الذكي. يمكنني شرح الكود، إصلاح الأخطاء، وكتابة ميزات جديدة.'
        : "Hi! I'm your AI assistant. I can explain code, fix bugs, and write new features.")

  const [messages, setMessages] = useState([{ role:'assistant', content: initMsg }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const chatBoxRef = useRef(null)
  const inputRef   = useRef(null)

  useEffect(() => {
    const el = chatBoxRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  const sendMessage = async (text) => {
    const userText = (text || input).trim()
    if (!userText || loading) return
    setInput('')

    const userMsg = { role:'user', content: userText }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    const history = [...messages, userMsg].map(m => ({ role: m.role, content: m.content }))
    const streamId = `s_${Date.now()}`
    let streamed = ''

    // Add streaming placeholder
    setMessages(prev => [...prev, { role:'assistant', content:'', streamId, streaming:true }])

    await aiAPI.chatStream(
      history, code, language,

      // onToken — append each character to the bubble
      (token) => {
        streamed += token
        setMessages(prev => prev.map(m =>
          m.streamId === streamId ? { ...m, content: streamed } : m
        ))
      },

      // onDone — split code vs text, create file(s) if needed
      () => {
        setLoading(false)
        inputRef.current?.focus()

        // Multi-file project?
        const multiFiles = extractMultipleFiles(streamed)
        if (multiFiles && onCreateFiles) {
          const textPart = streamed.slice(0, streamed.indexOf('<!-- FILE:')).trim()
          onCreateFiles(multiFiles)
          setMessages(prev => [
            ...prev.filter(m => m.streamId !== streamId),
            ...(textPart ? [{ role:'assistant', content: textPart }] : []),
            { role:'assistant', content:'__FILES_CREATED__', files: multiFiles },
          ])
          return
        }

        const { codePart, textPart } = extractFromReply(streamed)
        if (codePart && onCreateFile) {
          const lang     = detectLang(codePart)
          const fileName = `${LANG_BASE[lang] || 'file'}.${LANG_EXT[lang] || 'txt'}`
          onCreateFile(codePart, lang)
          setMessages(prev => [
            ...prev.filter(m => m.streamId !== streamId),
            ...(textPart ? [{ role:'assistant', content: textPart }] : []),
            { role:'assistant', content:'__FILE_CREATED__', lang, fileName },
          ])
        } else {
          setMessages(prev => prev.map(m =>
            m.streamId === streamId ? { ...m, streaming: false, streamId: undefined } : m
          ))
        }
      },

      // onError
      (errMsg) => {
        setLoading(false)
        inputRef.current?.focus()
        setMessages(prev => [
          ...prev.filter(m => m.streamId !== streamId),
          { role:'assistant', content:errMsg, isError:true },
        ])
      }
    )
  }

  useEffect(() => {
    if (!errorToExplain) return
    const clean = errorToExplain.text.replace(/^✗\s*/, '')
    sendMessage(lang === 'ar'
      ? `اشرح هذا الخطأ باللغة العربية وكيفية إصلاحه:\n\`\`\`\n${clean}\n\`\`\``
      : `Explain this error in Arabic and how to fix it:\n\`\`\`\n${clean}\n\`\`\``
    )
  }, [errorToExplain]) // eslint-disable-line react-hooks/exhaustive-deps

  const quickPrompts = lang === 'ar' ? QUICK_AR : QUICK_EN

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', background:'var(--clr-surface)' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 16px', borderBottom:'1px solid var(--clr-border)', background:'var(--clr-card)', flexShrink:0 }}>
        <div style={{ width:32, height:32, borderRadius:'var(--r-sm)', background:'var(--grad-primary)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
          <Fi n="robot" size={16} color="#0C0A08"/>
        </div>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:700, fontSize:'0.88rem' }}>{t('مساعد الذكاء الاصطناعي','AI Assistant')}</div>
        </div>
        <button onClick={onClose} style={{ background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', padding:4, display:'flex' }}>
          <Fi n="cross-small" size={16}/>
        </button>
      </div>

      {/* Quick Prompts */}
      <div style={{ display:'flex', gap:6, padding:'8px 12px', borderBottom:'1px solid var(--clr-border)', overflowX:'auto', flexShrink:0 }}>
        {quickPrompts.map((p,i) => (
          <button key={i} onClick={() => sendMessage(p)}
            style={{ padding:'5px 12px', background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-full)', fontSize:'0.75rem', fontWeight:600, color:'var(--clr-text-secondary)', cursor:'pointer', whiteSpace:'nowrap', transition:'all var(--t-normal)', fontFamily:'inherit' }}
            onMouseEnter={e => { e.target.style.borderColor='var(--clr-primary)'; e.target.style.color='var(--clr-primary)' }}
            onMouseLeave={e => { e.target.style.borderColor='var(--clr-border)'; e.target.style.color='var(--clr-text-secondary)' }}>
            {p}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div ref={chatBoxRef} style={{ flex:1, overflowY:'auto', padding:14, display:'flex', flexDirection:'column', gap:12, scrollBehavior:'smooth' }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ display:'flex', flexDirection:'column', alignItems: msg.role==='user'?'flex-end':'flex-start' }}>
            {msg.content === '__FILES_CREATED__' ? (
              <div style={{ padding:'10px 14px', background:'rgba(130,191,138,0.08)', border:'1px solid rgba(130,191,138,0.25)', borderRadius:'var(--r-md)', maxWidth:'95%' }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                  <Fi n="check-circle" solid size={16} color="var(--clr-green)"/>
                  <span style={{ fontSize:'0.82rem', fontWeight:700, color:'var(--clr-green)' }}>
                    {t(`تم إنشاء ${msg.files?.length} ملفات في المحرر!`, `${msg.files?.length} files created in editor!`)}
                  </span>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
                  {msg.files?.map((f, i) => (
                    <div key={i} style={{ display:'flex', alignItems:'center', gap:6, fontSize:'0.72rem', color:'var(--clr-text-muted)', fontFamily:'var(--font-code)' }}>
                      <Fi n="file-code" size={11} color="var(--clr-primary)"/>
                      {f.name}
                    </div>
                  ))}
                </div>
              </div>
            ) : msg.content === '__FILE_CREATED__' ? (
              <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', background:'rgba(130,191,138,0.08)', border:'1px solid rgba(130,191,138,0.25)', borderRadius:'var(--r-md)', maxWidth:'95%' }}>
                <Fi n="check-circle" solid size={18} color="var(--clr-green)"/>
                <div>
                  <div style={{ fontSize:'0.82rem', fontWeight:700, color:'var(--clr-green)' }}>
                    {t('تم إنشاء الملف في المحرر!','File created in editor!')}
                  </div>
                  <div style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)', fontFamily:'var(--font-code)', marginTop:2 }}>
                    {msg.fileName}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{
                maxWidth:'90%', padding:'10px 14px', borderRadius:'var(--r-md)',
                background: msg.role==='user' ? 'var(--grad-primary)' : msg.isError ? 'rgba(212,80,74,0.1)' : 'var(--clr-card)',
                border: msg.role==='user' ? 'none' : msg.isError ? '1px solid rgba(212,80,74,0.25)' : '1px solid var(--clr-border)',
                color: msg.role==='user' ? '#0C0A08' : 'var(--clr-text-primary)',
                fontSize:'0.85rem', lineHeight:1.7, whiteSpace:'pre-wrap', wordBreak:'break-word'
              }}>
                {msg.isError && <Fi n="cross-circle" solid size={13} color="var(--clr-red)" style={{marginInlineEnd:6}}/>}
                {msg.content || (msg.streaming ? '' : '…')}
                {msg.streaming && (
                  <span style={{ display:'inline-block', width:2, height:'1em', background:'var(--clr-primary)', marginInlineStart:2, verticalAlign:'text-bottom', animation:'blink 0.8s step-end infinite' }} />
                )}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-md)', width:'fit-content' }}>
            {[0,1,2].map(i => <div key={i} style={{ width:7, height:7, borderRadius:'50%', background:'var(--clr-primary)', animation:'blink 1.2s ease-in-out infinite', animationDelay:`${i*0.2}s` }} />)}
            <span style={{ fontSize:'0.78rem', color:'var(--clr-text-muted)' }}>{t('يفكر...','Thinking...')}</span>
          </div>
        )}
      </div>

      {/* Input */}
      <div style={{ padding:'10px 14px', borderTop:'1px solid var(--clr-border)', background:'var(--clr-card)', flexShrink:0 }}>
        <div style={{ display:'flex', gap:8, alignItems:'flex-end' }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
            placeholder={t('اسأل المساعد... (Enter للإرسال)','Ask AI... (Enter to send)')}
            rows={2}
            style={{ flex:1, background:'var(--clr-surface)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-sm)', color:'var(--clr-text-primary)', fontSize:'0.85rem', padding:'10px 12px', resize:'none', outline:'none', fontFamily:'inherit', lineHeight:1.6, transition:'border-color var(--t-normal)' }}
            onFocus={e => e.target.style.borderColor='var(--clr-primary)'}
            onBlur={e => e.target.style.borderColor='var(--clr-border)'}
          />
          <button className="btn btn-primary btn-icon" onClick={() => sendMessage()} disabled={loading || !input.trim()}
            style={{ padding:'10px 14px', flexShrink:0, opacity: (!input.trim()||loading)?0.5:1, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Fi n="paper-plane" size={15} color="#fff"/>
          </button>
        </div>
      </div>
    </div>
  )
}
