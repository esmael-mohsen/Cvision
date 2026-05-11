const SEARCH_FILTER_FORM_ID = 'jobs-filter-form'

function readFilters(form) {
  return {
    query: String(form.querySelector('#jobs-search')?.value || '').trim(),      
    location: String(form.querySelector('#jobs-location')?.value || '').trim(), 
    jobType: String(form.querySelector('#jobs-type')?.value || '').trim(),      
    remoteOnly: Boolean(form.querySelector('#jobs-remote')?.checked),
  }
}

function createDebounced(fn, delayMs) {
  let timeoutId = null
  return {
    run() {
      if (timeoutId) clearTimeout(timeoutId)
      timeoutId = setTimeout(() => {
        timeoutId = null
        fn()
      }, delayMs)
    },
    cancel() {
      if (timeoutId) {
        clearTimeout(timeoutId)
        timeoutId = null
      }
    },
  }
}

export function renderSearchFilter({ container, initialFilters = {} } = {}) {   
  if (!container) return null

  container.innerHTML = `
    <form id="${SEARCH_FILTER_FORM_ID}" class="grid gap-4 md:grid-cols-12" novalidate>
      
      <!-- Search Input -->
      <div class="relative md:col-span-4 group">
        <div class="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
          <svg class="w-5 h-5 text-slate-500 group-focus-within:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
        </div>
        <input id="jobs-search" name="query" type="search" placeholder="Search title or company" class="w-full rounded-2xl border border-white/10 bg-slate-900/40 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-500 outline-none backdrop-blur-xl transition-all focus:border-cyan-500/50 focus:bg-slate-900/80 focus:ring-4 focus:ring-cyan-500/20 hover:border-white/20" />
      </div>

      <!-- Location Input -->
      <div class="relative md:col-span-3 group">
        <div class="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
          <svg class="w-5 h-5 text-slate-500 group-focus-within:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
        </div>
        <input id="jobs-location" name="location" type="text" placeholder="Location" class="w-full rounded-2xl border border-white/10 bg-slate-900/40 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-500 outline-none backdrop-blur-xl transition-all focus:border-cyan-500/50 focus:bg-slate-900/80 focus:ring-4 focus:ring-cyan-500/20 hover:border-white/20" />
      </div>

      <!-- Type Select -->
      <div class="relative md:col-span-3 group">
        <div class="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
          <svg class="w-5 h-5 text-slate-500 group-focus-within:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
        </div>
        <select id="jobs-type" name="jobType" class="w-full appearance-none rounded-2xl border border-white/10 bg-slate-900/40 py-3.5 pl-11 pr-10 text-sm text-white outline-none backdrop-blur-xl transition-all focus:border-cyan-500/50 focus:bg-slate-900/80 focus:ring-4 focus:ring-cyan-500/20 hover:border-white/20">
          <option value="" class="bg-slate-900">Any type</option>
          <option value="FULL_TIME" class="bg-slate-900">Full-time</option>
          <option value="PART_TIME" class="bg-slate-900">Part-time</option>
          <option value="CONTRACT" class="bg-slate-900">Contract</option>
          <option value="INTERNSHIP" class="bg-slate-900">Internship</option>
        </select>
        <div class="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
          <svg class="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
        </div>
      </div>

      <!-- Controls -->
      <div class="flex items-center justify-between gap-3 md:col-span-2">
        <label class="group relative flex cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-slate-900/40 p-3.5 backdrop-blur-xl transition-all hover:bg-slate-800/80 hover:border-cyan-500/30 flex-1">
          <input id="jobs-remote" name="remoteOnly" type="checkbox" class="peer sr-only" />
          <div class="flex items-center gap-2">
            <div class="flex h-5 w-5 items-center justify-center rounded border border-slate-600 bg-slate-800 transition-colors peer-checked:border-cyan-500 peer-checked:bg-cyan-500 peer-focus:ring-2 peer-focus:ring-cyan-500/30">
              <svg class="h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>
            </div>
            <span class="text-sm font-medium text-slate-300 group-hover:text-cyan-100">Remote</span>
          </div>
        </label>

        <button id="jobs-reset-filters" type="button" title="Reset Filters" class="group flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-slate-900/40 text-slate-400 backdrop-blur-xl transition-all hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-400 active:scale-95">
          <svg class="h-5 w-5 transition-transform group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
        </button>
        <button type="submit" class="hidden">Submit</button>
      </div>
    </form>
  `

  const form = container.querySelector(`#${SEARCH_FILTER_FORM_ID}`)
  if (!form) return null

  form.querySelector('#jobs-search').value = String(initialFilters.query || '') 
  form.querySelector('#jobs-location').value = String(initialFilters.location || '')
  form.querySelector('#jobs-type').value = String(initialFilters.jobType || '') 
  form.querySelector('#jobs-remote').checked = Boolean(initialFilters.remoteOnly)

  return form
}

export function setupSearchFilter({ form, onChange, debounceMs = 250 } = {}) {  
  if (!form || typeof onChange !== 'function') return () => {}

  const searchInput = form.querySelector('#jobs-search')
  const locationInput = form.querySelector('#jobs-location')
  const typeSelect = form.querySelector('#jobs-type')
  const remoteCheckbox = form.querySelector('#jobs-remote')
  const resetButton = form.querySelector('#jobs-reset-filters')
  const debouncedOnChange = createDebounced(() => onChange(readFilters(form)), debounceMs)

  const emitFilters = () => onChange(readFilters(form))

  const handleSubmit = (event) => {
    event.preventDefault()
    debouncedOnChange.cancel()
    emitFilters()
  }

  const handleReset = () => {
    form.reset()
    debouncedOnChange.cancel()
    emitFilters()
  }

  const handleTextInput = () => debouncedOnChange.run()
  const handleFacetChange = () => {
    debouncedOnChange.cancel()
    emitFilters()
  }

  form.addEventListener('submit', handleSubmit)
  if (searchInput) searchInput.addEventListener('input', handleTextInput)
  if (locationInput) locationInput.addEventListener('input', handleTextInput)
  if (typeSelect) typeSelect.addEventListener('change', handleFacetChange)
  if (remoteCheckbox) remoteCheckbox.addEventListener('change', handleFacetChange)
  if (resetButton) resetButton.addEventListener('click', handleReset)

  return () => {
    debouncedOnChange.cancel()
    form.removeEventListener('submit', handleSubmit)
    if (searchInput) searchInput.removeEventListener('input', handleTextInput)
    if (locationInput) locationInput.removeEventListener('input', handleTextInput)
    if (typeSelect) typeSelect.removeEventListener('change', handleFacetChange)
    if (remoteCheckbox) remoteCheckbox.removeEventListener('change', handleFacetChange)
    if (resetButton) resetButton.removeEventListener('click', handleReset)
  }
}
