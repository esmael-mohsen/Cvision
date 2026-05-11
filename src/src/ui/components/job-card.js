export function renderJobCard(job = {}, options = {}) {
  const article = document.createElement('article')
  
  article.className = 'group relative flex flex-col justify-between overflow-hidden rounded-[2rem] border border-white/5 bg-slate-900/40 p-6 sm:p-8 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-cyan-900/20 hover:border-cyan-500/30 supports-[backdrop-filter]:bg-slate-900/20 backdrop-blur-3xl'

  const title = job.title || 'Untitled role'
  const company = job.company || 'Unknown company'
  const location = job.location || 'Location not specified'
  const jobType = job.job_type || 'Type not specified'
  const id = job.id || ''
  const salary = job.salary || 'Competitive'
  const onOpenDetails = typeof options.onOpenDetails === 'function' ? options.onOpenDetails : null

  // Job Type Color
  let typeColor = 'text-cyan-300 bg-cyan-500/10 border-cyan-500/20'
  if (jobType.toLowerCase().includes('part')) typeColor = 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'
  if (jobType.toLowerCase().includes('contract')) typeColor = 'text-purple-300 bg-purple-500/10 border-purple-500/20'

  article.innerHTML = `
    <!-- Top Gradient Effect On Hover -->
    <div class="absolute inset-0 -z-10 bg-gradient-to-br from-cyan-500/0 via-transparent to-emerald-500/0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
    <div class="absolute -top-24 -right-24 -z-10 h-48 w-48 rounded-full bg-cyan-500/10 blur-[60px] transition-all duration-500 group-hover:bg-cyan-500/20"></div>

    <div class="flex items-start justify-between gap-4">
      <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-slate-800/80 shadow-inner group-hover:border-cyan-500/30 transition-colors">
        <svg class="h-6 w-6 text-slate-300 group-hover:text-cyan-400 group-hover:scale-110 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
        </svg>
      </div>
      <span class="inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide backdrop-blur-md ${typeColor}">
        ${jobType}
      </span>
    </div>

    <div class="mt-6 flex flex-col grow">
      <h2 class="text-xl font-bold tracking-tight text-white transition-colors group-hover:text-cyan-300 line-clamp-2">${title}</h2>
      <div class="mt-2 flex items-center gap-2 text-sm text-slate-400 font-medium">
        <span>${company}</span>
      </div>

      <div class="mt-4 flex flex-wrap gap-3 gap-y-2 text-sm text-slate-400">
        <span class="flex items-center gap-1.5 rounded-lg bg-white/5 px-2 py-1 border border-white/5">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
          <span class="truncate max-w-[150px]">${location}</span>
        </span>
      </div>
    </div>

    <a href="/job-details.html?id=${encodeURIComponent(id)}" data-action="open-job-details" data-job-id="${encodeURIComponent(id)}" class="mt-8 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 transition-all duration-300 hover:bg-cyan-500 hover:border-cyan-400 hover:text-slate-950 focus:outline-none focus:ring-4 focus:ring-cyan-500/30 group-hover:shadow-[0_0_20px_rgba(6,182,212,0.3)]">
      <span>View details</span>
      <svg class="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
    </a>
  `

  if (onOpenDetails) {
    const openDetailsAction = article.querySelector('[data-action="open-job-details"]')
    if (openDetailsAction) {
      openDetailsAction.addEventListener('click', (event) => {
        event.preventDefault()
        onOpenDetails(id)
      })
    }
  }

  return article
}
