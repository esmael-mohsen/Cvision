export function renderEmptyState({
  title = 'No jobs available yet',
  message = 'Check back shortly for new opportunities.',
} = {}) {
  const wrapper = document.createElement('section')

  wrapper.className =
    'rounded-2xl border border-white/10 bg-white/5 p-6 text-center backdrop-blur-xl'

  wrapper.innerHTML = `
    <h2 class="text-xl font-semibold text-white">${title}</h2>
    <p class="mt-2 text-sm text-slate-400">${message}</p>
  `

  return wrapper
}
