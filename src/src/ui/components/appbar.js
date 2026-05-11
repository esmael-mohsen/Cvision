const NAV_ITEMS = [
  { key: 'jobs', href: '/jobs.html', label: 'Jobs', icon: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>' },
  { key: 'applications', href: '/applications.html', label: 'Applications', icon: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>' },
  { key: 'profile', href: '/profile.html', label: 'Profile', icon: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>' },
]

function getNavLinkClassName(isActive) {
  const baseClassName = 'relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-300 overflow-hidden group'
  if (isActive) {
    return `${baseClassName} bg-cyan-500/15 text-cyan-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] border border-cyan-500/30`
  }
  return `${baseClassName} text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 border border-transparent hover:border-slate-700/50`
}

export function renderAuthAppBar({ container, active = null } = {}) {
  if (!container) return
  const navLinksMarkup = NAV_ITEMS.map((item) => {
    const isActive = item.key === active
    return `
      <a href="${item.href}" class="${getNavLinkClassName(isActive)}">
        ${isActive ? '<div class="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-emerald-500/10 opacity-50"></div>' : ''}
        <span class="relative z-10 flex items-center gap-1.5 sm:gap-2">
          ${item.icon}
          <span class="hidden sm:inline">${item.label}</span>
        </span>
      </a>
    `
  }).join('')

  container.innerHTML = `
    <header class="sticky top-6 z-50 mx-auto w-full max-w-6xl animate-slide-down px-2 sm:px-0">
      <div class="flex items-center justify-between rounded-[2rem] border border-white/10 bg-slate-950/80 px-6 py-4 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-xl supports-[backdrop-filter]:bg-slate-950/60 ring-1 ring-white/5">
        <a href="/jobs.html" class="group flex items-center gap-3 transition-transform hover:scale-105 active:scale-95">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-500 shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-shadow">
            <svg class="h-6 w-6 text-slate-950" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span class="text-xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-300">
            CVision
          </span>
        </a>
        <nav class="flex items-center gap-1 sm:gap-2" aria-label="Main">
          ${navLinksMarkup}
        </nav>
      </div>
    </header>
  `
}
