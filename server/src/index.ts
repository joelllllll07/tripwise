import cors from 'cors'
import express, { type ErrorRequestHandler } from 'express'
import { env } from './config/env.js'
import { healthRoutes } from './routes/healthRoutes.js'

const app = express()

app.use(cors({ origin: env.CLIENT_URL }))
app.use(express.json())

app.use('/api/health', healthRoutes)

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err)
  const status = typeof err.status === 'number' ? err.status : 500
  res.status(status).json({ error: status < 500 ? 'Bad request' : 'Internal server error' })
}
app.use(errorHandler)

app.listen(env.PORT, (error) => {
  if (error) throw error
  console.log(`API running at http://localhost:${env.PORT}`)
})
