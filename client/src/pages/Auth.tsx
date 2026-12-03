import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

const input = 'w-full rounded-lg border border-slate-200 px-3 py-2'

export default function Auth() {
  const [isSignup, setIsSignup] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    setBusy(true)
    setMessage('')

    const { data, error } = isSignup
      ? await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: String(form.get('fullName')) } },
        })
      : await supabase.auth.signInWithPassword({ email, password })

    if (error) setMessage(error.message)
    else if (!data.session) setMessage('Check your email to confirm your account, then log in.')
    setBusy(false)
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{isSignup ? 'Create account' : 'Log in'}</h2>
      {isSignup && <input name="fullName" placeholder="Full name" required className={input} />}
      <input name="email" type="email" placeholder="Email" required className={input} />
      <input name="password" type="password" placeholder="Password" minLength={6} required className={input} />
      <button disabled={busy} className="w-full rounded-lg bg-teal py-2 text-white disabled:opacity-50">
        {busy ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}
      </button>
      {message && <p role="alert" className="text-sm text-muted">{message}</p>}
      <button type="button" onClick={() => { setIsSignup(!isSignup); setMessage('') }} className="text-sm text-teal">
        {isSignup ? 'Already have an account? Log in' : 'New here? Create an account'}
      </button>
    </form>
  )
}