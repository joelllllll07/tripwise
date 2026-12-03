import { Router } from 'express'

export const healthRoutes = Router()

healthRoutes.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'tripwise-api', time: new Date().toISOString() })
})
