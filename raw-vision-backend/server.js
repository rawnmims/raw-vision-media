require('dotenv').config()
const express = require('express')
const cors = require('cors')
const rateLimit = require('express-rate-limit')

const app = express()
app.set('trust proxy', 1)
app.use(cors({ origin: (process.env.FRONTEND_URL || '').split(',').map(s => s.trim()) }))
app.use(express.json())

app.get('/health', (_req, res) => res.send('ok'))
app.use('/api/coverage-requests',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }),
  require('./routes/coverage'))

const PORT = process.env.PORT || 4000
app.listen(PORT, () => console.log(`Listening on ${PORT}`))