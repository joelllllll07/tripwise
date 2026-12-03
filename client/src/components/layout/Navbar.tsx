import { NavLink } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

const links = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore' },
  { to: '/trips', label: 'My Trips' },
  { to: '/budget', label: 'Budget' },
  { to: '/saved', label: 'Saved' },
]

export default function Navbar() {
  return (
    <header className="bg-white shadow-sm">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
        <span className="mr-auto text-xl font-bold">TripWise</span>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => (isActive ? 'font-semibold text-teal' : 'text-muted')}
          >
            {link.label}
          </NavLink>
        ))}
        <button onClick={() => supabase.auth.signOut()} className="rounded-lg bg-teal px-3 py-1.5 text-white">
          Log out
        </button>
      </nav>
    </header>
  )
}