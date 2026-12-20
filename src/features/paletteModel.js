export function filterPaletteCommands(commands, query) {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return commands
  return commands.filter((command) => `${command.label} ${command.keywords || ''}`.toLocaleLowerCase().includes(needle))
}
