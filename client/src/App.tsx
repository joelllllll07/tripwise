import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import EmptyState from './components/common/EmptyState'
import Navbar from './components/layout/Navbar'
import { supabase } from './lib/supabase'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, current) => {
      setSession(current)
      setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (loading) return <p className="p-6 text-muted">Loading…</p>

  if (!session) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
        <h1 className="text-5xl font-bold">TripWise</h1>
        <p className="mt-3 text-lg text-muted">Plan smarter. Spend better. Travel further.</p>
        <Auth />
      </main>
    )
  }

  const name = session.user.user_metadata.full_name || session.user.email

  const soon = (title: string) => <EmptyState title={title} message="This page is coming soon." />

  return (
    <BrowserRouter>
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <Routes>
          <Route path="/" element={<Dashboard name={name} />} />
          <Route path="/explore" element={soon('Explore')} />
          <Route path="/trips" element={soon('My Trips')} />
          <Route path="/budget" element={soon('Budget')} />
          <Route path="/saved" element={soon('Saved')} />
          <Route path="*" element={<EmptyState title="Page not found" message="Check the address." />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}