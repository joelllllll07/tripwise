import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '../lib/api'

type Status = 'checking' | 'online' | 'offline'

const messages: Record<Status, string> = {
  checking: 'Checking the API…',
  online: 'API connected',
  offline: 'API unreachable. Is the server running?',
}

export default function Landing() {
  const [status, setStatus] = useState<Status>('checking')

  const check = useCallback(() => {
    apiGet<{ status: string }>('/health')
      .then(() => setStatus('online'))
      .catch(() => setStatus('offline'))
  }, [])

  useEffect(check, [check])

  function retry() {
    setStatus('checking')
    check()
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
      <h1 className="text-5xl font-bold">TripWise</h1>
      <p className="mt-3 text-lg text-muted">Plan smarter. Spend better. Travel further.</p>

      <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
        <p role="status" className={status === 'online' ? 'text-teal' : 'text-muted'}>
          {messages[status]}
        </p>
        {status === 'offline' && (
          <button onClick={retry} className="mt-4 rounded-lg bg-teal px-4 py-2 text-white">
            Retry
          </button>
        )}
      </div>
    </main>
  )
}
