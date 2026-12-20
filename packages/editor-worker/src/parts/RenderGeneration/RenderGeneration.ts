// Counts renders per editor instance. A render request that was sent while the
// count is unchanged has not run yet, so it will render the latest editor state.
const generations = new WeakMap<object, number>()

export const get = (lifecycle: object): number => {
  return generations.get(lifecycle) ?? 0
}

export const increment = (lifecycle: object | undefined): void => {
  if (lifecycle) {
    generations.set(lifecycle, get(lifecycle) + 1)
  }
}
