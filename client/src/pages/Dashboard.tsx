import EmptyState from '../components/common/EmptyState'

export default function Dashboard({ name }: { name: string }) {
  return (
    <>
      <h1 className="text-3xl font-bold">Welcome, {name}</h1>
      <p className="mt-2 text-muted">Plan smarter. Spend better. Travel further.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <EmptyState title="Upcoming trips" message="Trip creation is coming soon." />
        <EmptyState title="Budget overview" message="Expense tracking is coming soon." />
      </div>
    </>
  )
}