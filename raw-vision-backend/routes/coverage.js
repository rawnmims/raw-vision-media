const express = require('express')
const { Resend } = require('resend')
const { createClient } = require('@supabase/supabase-js')

const router = express.Router()
const resend = new Resend(process.env.RESEND_API_KEY)
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

const TO = process.env.COVERAGE_TO_EMAIL || 'raw.nmims@gmail.com'
const FROM = process.env.RESEND_FROM || 'RAW Vision Media <onboarding@resend.dev>'

const FIELDS = [
  'event_name', 'committee', 'venue', 'date', 'event_time', 'expected_crowd',
  'contact_person', 'email', 'phone', 'coverage_type', 'special_requirements',
]
const REQUIRED = [
  'event_name', 'committee', 'venue', 'date', 'event_time',
  'contact_person', 'email', 'phone', 'coverage_type',
]

const validators = {
  contact_person: v => /^[a-zA-Z\s]+$/.test(v),
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  phone: v => /^[\d\s]+$/.test(v),
  committee: v => /^[a-zA-Z0-9.\-\s]+$/.test(v),
}

const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const fmtTime = t => {
  const [h, m] = String(t).split(':')
  const hr = Number(h)
  return Number.isNaN(hr) ? t : `${hr % 12 || 12}:${m} ${hr < 12 ? 'AM' : 'PM'}`
}

const buildEmail = d => {
  const rows = [
    ['Event Name', d.event_name],
    ['Organizing Committee', d.committee],
    ['Venue', d.venue],
    ['Event Date', d.date],
    ['Event Time', fmtTime(d.event_time)],
    ['Expected Crowd Size', d.expected_crowd || '—'],
    ['Contact Person', d.contact_person],
    ['Contact Email', d.email],
    ['Contact Number', d.phone],
    ['Coverage Type', d.coverage_type],
    ['Special Requirements', d.special_requirements || '—'],
  ]
  const html = `
    <h2>New Coverage Request</h2>
    <table cellpadding="8" style="border-collapse:collapse;font-family:sans-serif;font-size:14px">
      ${rows.map(([k, v]) =>
        `<tr><td style="border:1px solid #ddd;background:#f6f6f6"><b>${k}</b></td>` +
        `<td style="border:1px solid #ddd">${esc(v)}</td></tr>`).join('')}
    </table>`
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n')
  return { html, text }
}

router.post('/', async (req, res) => {
  const body = req.body || {}
  const data = {}
  for (const f of FIELDS) data[f] = typeof body[f] === 'string' ? body[f].trim().slice(0, 1000) : ''

  const missing = REQUIRED.filter(f => !data[f])
  if (missing.length) return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` })

  for (const [f, ok] of Object.entries(validators)) {
    if (data[f] && !ok(data[f])) return res.status(400).json({ error: `Invalid value for ${f}.` })
  }

  // 1. Save to Supabase
  const { error: dbError } = await supabase.from('coverage_requests').insert(data)
  if (dbError) {
    console.error('Supabase insert failed:', dbError)
    return res.status(500).json({ error: 'Could not save your request. Please try again.' })
  }

  // 2. Email via Resend (already saved, so a failure here isn't fatal)
  let emailSent = true
  try {
    const { html, text } = buildEmail(data)
    const { error: mailError } = await resend.emails.send({
      from: FROM,
      to: [TO],
      replyTo: data.email,
      subject: `New Coverage Request: ${data.event_name.replace(/[\r\n]+/g, ' ')}`,
      html,
      text,
    })
    if (mailError) throw mailError
  } catch (err) {
    emailSent = false
    console.error('Resend email failed:', err)
  }

  res.status(201).json({ success: true, emailSent })
})

module.exports = router