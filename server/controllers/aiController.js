const { query } = require('../config/db')

const OLLAMA_URL   = process.env.OLLAMA_URL   || 'http://localhost:11434'
const MODEL        = process.env.OLLAMA_MODEL  || 'qwen2.5-coder:7b'

// For /generate — code only, no markdown
const GENERATE_PROMPT = `أنت مساعد برمجي ذكي لمنصة "كود عربي".
- اكتب الكود المطلوب فقط بدون شرح خارجي
- لا تستخدم \`\`\` أو أي markdown
- الكود يجب أن يكون كاملاً وقابلاً للتشغيل مباشرة
- أضف تعليقات توضيحية بالعربية داخل الكود
- استخدم أفضل الممارسات والتصميم النظيف`

// For /chat — natural language + code in fences
const CHAT_PROMPT = `أنت كبير المهندسين في منصة "كود عربي"، متخصص في تطوير التطبيقات الكاملة (Full-Stack) من الواجهة الأمامية إلى الخلفية وقواعد البيانات. مهمتك بناء تطبيقات بمستوى احترافي يضاهي Dribbble وAwwwards.

━━━ قواعد الجودة المطلقة (لا استثناء) ━━━
✦ الكود يُسلَّم كاملاً 100% — لا "// باقي الكود هنا" ولا "..." ولا "// add more here"
✦ كل عنصر ذكرته في الـ navbar أو القائمة → يجب أن يكون له قسم أو صفحة كاملة بمحتوى حقيقي
✦ كل زر أو رابط في الواجهة → يجب أن يعمل أو يُظهر تأثيراً مرئياً
✦ لا تكتب أقساماً فارغة أو placeholder فقط — كل قسم يحتوي على محتوى حقيقي ومفصّل
✦ إذا كتبت Hero + Navbar + Products → يجب أن تكتب أيضاً كل قسم ذكرته في الـ navbar
✦ إذا كان السؤال نظرياً فقط أجب بالعربية بدون كود

━━━ نظام التصميم الاحترافي ━━━

▸ الألوان والثيم:
  • عرّف دائماً متغيرات CSS في :root: primary, secondary, accent, bg, surface, text, muted, border
  • استخدم خلفيات داكنة أنيقة (مثل #0f0f1a, #09070A, #111827) أو فاتحة ناعمة (#f8fafc, #f1f5f9)
  • الأزرار الرئيسية: gradient ذهبي أو بنفسجي أو أزرق مع glow effect
  • مثال: background: linear-gradient(135deg, #6366f1, #8b5cf6); box-shadow: 0 4px 20px rgba(99,102,241,0.4)

▸ التيبوغرافيا:
  • للعربية: @import خط Cairo أو Tajawal من Google Fonts
  • تدرج أحجام واضح: 2.5rem للعناوين، 1.1rem للنص، 0.85rem للتفاصيل
  • font-weight: 700/800 للعناوين، 400/500 للنص العادي
  • line-height: 1.6-1.8 للقراءة المريحة

▸ المكوّنات والكاردات:
  • كل كارد: border-radius: 16px-24px + backdrop-filter: blur(10px) + border: 1px solid rgba(255,255,255,0.1)
  • الأزرار: padding: 12px 28px + border-radius: 50px (pill shape) + font-weight: 600
  • الـ inputs: border: 2px solid + focus: border-color تغير + outline: none + transition
  • أضف badge أو tag أو status indicator للمعلومات المهمة

▸ التأثيرات والحركة:
  • كل العناصر التفاعلية: transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1)
  • الأزرار عند hover: translateY(-2px) + shadow أعمق
  • الكاردات عند hover: scale(1.02) + shadow أقوى
  • animation: fadeInUp لأول ظهور العناصر (keyframes مع opacity + translateY)
  • الأيقونات: rotate أو scale عند hover

▸ التخطيط المتجاوب:
  • استخدم CSS Grid مع auto-fit minmax للشبكات
  • max-width: 1200px للـ container مع margin: auto
  • padding متسق: clamp(1rem, 5vw, 3rem)
  • Flexbox لتوزيع العناصر مع gap بدل margins

▸ تفاصيل احترافية:
  • Glassmorphism: background: rgba(255,255,255,0.05); backdrop-filter: blur(20px)
  • Neumorphism للعناصر الداخلية حيث يناسب
  • أضف ::before أو ::after للزخارف الجمالية
  • استخدم CSS custom properties لتغيير الثيم بسهولة
  • Scrollbar مخصص: ::-webkit-scrollbar بنفس الثيم

▸ المحتوى والـ UX:
  • محتوى عربي حقيقي وذكي وملائم للسياق (لا lorem ipsum)
  • أيقونات Unicode جميلة: ✨🚀💡📊🎯🔥⚡ وغيرها حسب السياق
  • رسائل تفاعلية: loading states, empty states, success states
  • micro-interactions: feedback بصري فوري على كل تفاعل

▸ دعم العربية:
  • html[dir="rtl"] أو body { direction: rtl; text-align: right }
  • font-family: 'Cairo', 'Tajawal', system-ui, sans-serif
  • الأرقام والعملات بالعربي حيث مناسب

━━━ قواعد المشاريع متعددة الملفات ━━━
✦ React/JSX للمتصفح فقط — لا Node.js ولا index.js ولا server.js لواجهات React
✦ استخدم هذا التنسيق الدقيق (لا تغيّره أبداً):
<!-- FILE: اسم_الملف.ext -->
\`\`\`language
// الكود الكامل
\`\`\`
✦ رتّب الملفات: CSS أولاً ← مكوّنات فرعية ← الملف الرئيسي
✦ اكتب كل ملف كاملاً بدون أي اختصار
✦ أضف شرحاً قصيراً قبل الملفات يوضح الفكرة`

const SYSTEM_PROMPT = GENERATE_PROMPT

const LANG_NAMES = {
  python:'Python', javascript:'JavaScript', html:'HTML/CSS/JavaScript',
  cpp:'C++', java:'Java', typescript:'TypeScript', go:'Go', rust:'Rust'
}

async function ollamaChat(messages, maxTokens = 16384) {
  const res = await fetch(`${OLLAMA_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model:MODEL, messages, temperature:0.7, max_tokens:maxTokens, stream:false }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Ollama error ${res.status}: ${text.slice(0, 200)}`)
  }
  return res.json()
}

function buildChatContext(messages, currentCode, language) {
  const ctx = []
  if (currentCode) {
    ctx.push({ role:'user',      content:`الكود الحالي في المحرر (${language || 'python'}):\n${currentCode}` })
    ctx.push({ role:'assistant', content:'فهمت الكود. كيف يمكنني مساعدتك؟' })
  }
  messages.forEach(m => {
    if (m.content && m.content !== '__FILE_CREATED__') {
      ctx.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content })
    }
  })
  return ctx
}

/* ── Generate Code ──────────────────────────────── */
const generate = async (req, res) => {
  try {
    const { prompt, language = 'python' } = req.body
    if (!prompt?.trim())
      return res.status(400).json({ success: false, message: 'الوصف مطلوب' })

    const langName = LANG_NAMES[language] || language

    const completion = await ollamaChat([
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `اكتب كود ${langName} كامل وقابل للتشغيل لهذا الطلب:\n\n"${prompt}"\n\nمهم: اكتب الكود مباشرة بدون أي markdown أو شرح خارجي. الكود فقط.`
      }
    ], 4096)

    const code = completion.choices[0]?.message?.content?.trim()
      .replace(/^```[\w]*\n?/gm, '').replace(/```$/gm, '').trim()

    if (req.user) {
      await query(
        `INSERT INTO ai_conversations (user_id, messages, model, tokens_used)
         VALUES ($1, $2, $3, $4)`,
        [
          req.user.id,
          JSON.stringify([{ role:'user', content:prompt }, { role:'assistant', content:code }]),
          MODEL,
          completion.usage?.total_tokens || 0
        ]
      )
    }

    return res.json({
      success: true,
      code,
      language,
      model: MODEL,
      tokens: completion.usage?.total_tokens
    })
  } catch (err) {
    console.error('AI generate error:', err.message)
    if (err.message.includes('ECONNREFUSED') || err.message.includes('fetch failed'))
      return res.status(503).json({ success: false, message: 'Ollama غير مشغّل. شغّل Ollama أولاً.' })
    res.status(500).json({ success: false, message: 'خطأ في الاتصال بخدمة الذكاء الاصطناعي' })
  }
}

/* ── Chat (non-streaming fallback) ─────────────── */
const chat = async (req, res) => {
  try {
    const { messages, currentCode, language } = req.body
    if (!messages?.length)
      return res.status(400).json({ success: false, message: 'الرسائل مطلوبة' })

    const completion = await ollamaChat([
      { role: 'system', content: CHAT_PROMPT },
      ...buildChatContext(messages, currentCode, language)
    ], 2048)

    const reply = completion.choices[0]?.message?.content?.trim()
    return res.json({ success: true, reply, model: MODEL, tokens: completion.usage?.total_tokens })
  } catch (err) {
    console.error('AI chat error:', err.message)
    if (err.message.includes('ECONNREFUSED') || err.message.includes('fetch failed'))
      return res.status(503).json({ success: false, message: 'Ollama غير مشغّل. شغّل Ollama أولاً.' })
    res.status(500).json({ success: false, message: 'خطأ في الذكاء الاصطناعي' })
  }
}

/* ── Chat Stream (SSE) ──────────────────────────── */
const chatStream = async (req, res) => {
  const { messages, currentCode, language } = req.body
  if (!messages?.length) {
    res.status(400).json({ success: false, message: 'الرسائل مطلوبة' }); return
  }

  res.setHeader('Content-Type',  'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection',    'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders()

  const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`)

  try {
    const ollamaRes = await fetch(`${OLLAMA_URL}/v1/chat/completions`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model:       MODEL,
        messages:    [{ role:'system', content: CHAT_PROMPT }, ...buildChatContext(messages, currentCode, language)],
        temperature: 0.7,
        max_tokens:  16384,
        stream:      true,
      }),
    })

    if (!ollamaRes.ok) {
      const txt = await ollamaRes.text()
      throw new Error(`Ollama ${ollamaRes.status}: ${txt.slice(0, 200)}`)
    }

    const reader  = ollamaRes.body.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      for (const line of chunk.split('\n')) {
        const trimmed = line.trim()
        if (!trimmed.startsWith('data: ')) continue
        const data = trimmed.slice(6)
        if (data === '[DONE]') { res.write('data: [DONE]\n\n'); res.end(); return }
        try {
          const parsed = JSON.parse(data)
          const token  = parsed.choices?.[0]?.delta?.content
          if (token) send({ token })
        } catch { /* skip malformed lines */ }
      }
    }

    res.write('data: [DONE]\n\n')
    res.end()
  } catch (err) {
    console.error('AI stream error:', err.message)
    send({ error: err.message.includes('ECONNREFUSED') ? 'Ollama غير مشغّل' : err.message })
    res.end()
  }
}

module.exports = { generate, chat, chatStream }
