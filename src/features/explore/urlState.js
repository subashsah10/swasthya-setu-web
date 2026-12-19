export function selectLocalityInUrl(params, name) {
  const next = new URLSearchParams(params)
  if (name) next.set('locality', name)
  else next.delete('locality')
  return next
}
