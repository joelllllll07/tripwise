type Props = { title: string; message: string }

export default function EmptyState({ title, message }: Props) {
  return (
    <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-muted">{message}</p>
    </div>
  )
}