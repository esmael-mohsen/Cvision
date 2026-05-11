import './style.css'
import { bindLogoutAction, getCurrentRole } from './auth/auth-service'
import { getSupabaseHost } from './lib/supabaseClient'
import { getCurrentSession } from './services/supabaseApi'

const appRoot = document.querySelector('#app')

appRoot.innerHTML = `
<div class="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100 selection:bg-cyan-500/30">
  <div class="pointer-events-none absolute inset-0 mix-blend-screen" aria-hidden="true">
    <div class="absolute -top-20 -left-20 h-96 w-96 rounded-full bg-cyan-500/20 blur-[100px] animate-blob"></div>
    <div class="absolute top-1/2 -right-20 h-96 w-96 rounded-full bg-emerald-500/20 blur-[100px] animate-blob" style="animation-delay: 2s;"></div>
    <div class="absolute bottom-0 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-indigo-500/20 blur-[100px] animate-blob" style="animation-delay: 4s;"></div>
    
    <!-- Fine grid pattern -->
    <div class="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
  </div>

  <header class="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6 animate-fade-in">
    <div class="flex items-center gap-3">
      <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 shadow-lg shadow-cyan-500/20">
        <svg class="h-6 w-6 text-slate-950" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      </div>
      <div>
        <p class="text-sm font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-300">CVision</p>
        <p class="text-[10px] uppercase tracking-wider text-slate-400">AI Hiring Workspace</p>
      </div>
    </div>

    <div class="flex items-center gap-3 text-sm font-medium">
      <a href="/login.html" class="rounded-xl px-4 py-2 transition hover:text-cyan-400 hover:bg-white/5 backdrop-blur-md hidden sm:block">Login</a>
      <a href="/signup.html" class="rounded-xl bg-white/10 border border-white/10 px-4 py-2 shadow-lg backdrop-blur-md transition hover:bg-white/20">Signup</a>
      <button id="main-logout-button" type="button" class="hidden rounded-xl bg-rose-500/90 hover:bg-rose-400 px-4 py-2 font-semibold text-white shadow-lg shadow-rose-500/20 backdrop-blur-md transition">
        Logout
      </button>
    </div>
  </header>

  <main class="relative z-10 mx-auto w-full max-w-7xl px-6 pb-24 pt-12 lg:pt-20">
    <section class="grid min-h-[60vh] w-full items-center gap-12 lg:grid-cols-2">
      <div class="max-w-2xl animate-slide-up">
        <div class="inline-flex items-center rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-sm text-cyan-300 backdrop-blur-md mb-6">
          <span class="flex h-2 w-2 rounded-full bg-cyan-400 mr-2 animate-pulse"></span>
          CVision Platform
        </div>
        <h1 class="text-5xl font-bold tracking-tight sm:text-7xl lg:text-[5rem] lg:leading-[1.1]">
          Hire smarter<br/>with <span class="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400">AI clarity</span>.
        </h1>
        <p class="mt-6 max-w-xl text-lg leading-8 text-slate-300">
          Transform scattered CVs into a structured, AI-assisted hiring pipeline. CVision gives your team role-based access to securely review and track every candidate.
        </p>

        <div class="mt-10 flex flex-wrap items-center gap-4">
          <a id="primary-cta" href="/signup.html" class="group relative inline-flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-8 py-4 font-bold text-slate-950 transition duration-300 hover:scale-105 hover:shadow-[0_0_40px_rgba(6,182,212,0.4)]">
            <span class="absolute right-0 -mt-12 h-32 w-8 translate-x-12 rotate-12 bg-white opacity-20 transition-all duration-1000 ease-out group-hover:-translate-x-40"></span>
            Create your account
          </a>
          <a id="secondary-cta" href="/login.html" class="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900/50 px-8 py-4 font-semibold text-slate-100 backdrop-blur-md transition duration-300 hover:bg-slate-800 hover:border-cyan-500/50">
            Login
          </a>
        </div>

        <div class="mt-8 flex items-center gap-4 text-sm text-slate-400">
          <div class="flex -space-x-2">
            <div class="h-8 w-8 rounded-full border-2 border-slate-900 bg-emerald-500"></div>
            <div class="h-8 w-8 rounded-full border-2 border-slate-900 bg-cyan-500"></div>
            <div class="h-8 w-8 rounded-full border-2 border-slate-900 bg-indigo-500"></div>
          </div>
          <p id="session-status" class="animate-pulse">Checking session status...</p>
        </div>
      </div>

      <div class="relative w-full rounded-[2rem] border border-white/10 bg-white/5 p-2 shadow-2xl backdrop-blur-xl animate-slide-in-right sm:p-4">
        <div class="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-emerald-500/5 rounded-[2rem]"></div>
        <div class="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/80 shadow-inner">
          <div class="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-3">
            <div class="h-3 w-3 rounded-full bg-rose-500"></div>
            <div class="h-3 w-3 rounded-full bg-amber-500"></div>
            <div class="h-3 w-3 rounded-full bg-emerald-500"></div>
            <div class="ml-4 h-5 w-48 rounded-md bg-white/10"></div>
          </div>
          <div class="p-6">
            <div class="space-y-4">
              <div class="h-4 w-1/3 rounded bg-slate-800"></div>
              <div class="h-8 w-full rounded-xl bg-slate-800/50 border border-slate-700/50"></div>
              <div class="h-8 w-5/6 rounded-xl bg-slate-800/50 border border-slate-700/50"></div>
              <div class="h-8 w-4/6 rounded-xl bg-slate-800/50 border border-slate-700/50"></div>
            </div>
            <div class="mt-8 flex gap-4">
              <div class="h-10 w-24 rounded-lg bg-cyan-500/20 border border-cyan-500/30"></div>
              <div class="h-10 w-24 rounded-lg bg-emerald-500/20 border border-emerald-500/30"></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="mt-32">
      <div class="text-center animate-slide-up" style="animation-delay: 0.2s;">
        <h2 class="text-3xl font-bold tracking-tight sm:text-4xl">Why choose CVision?</h2>
        <p class="mt-4 text-lg text-slate-400">Designed to organize chaos into clarity.</p>
      </div>

      <div class="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <article class="group relative rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-md transition hover:border-emerald-500/30 hover:bg-white/10 animate-slide-up" style="animation-delay: 0.3s;">
          <div class="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h3 class="text-xl font-semibold text-white">Shorter hiring cycles</h3>
          <p class="mt-4 leading-relaxed text-slate-400">From signup to application review, every step is organized in one seamless flow saving your team hours per day.</p>
        </article>

        <article class="group relative rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-md transition hover:border-amber-500/30 hover:bg-white/10 animate-slide-up" style="animation-delay: 0.4s;">
           <div class="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/20 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 class="text-xl font-semibold text-white">Role-based access</h3>
          <p class="mt-4 leading-relaxed text-slate-400">Candidate and admin experiences stay tightly separated with clear route guards and enforced security rules.</p>
        </article>

        <article class="group relative rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-md transition hover:border-cyan-500/30 hover:bg-white/10 animate-slide-up sm:col-span-2 lg:col-span-1" style="animation-delay: 0.5s;">
           <div class="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20 group-hover:bg-cyan-500 group-hover:text-slate-950 transition-colors">
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 class="text-xl font-semibold text-white">Total pipeline visibility</h3>
          <p class="mt-4 leading-relaxed text-slate-400">Track application status, verification, and access context explicitly so you never lose candidates.</p>
        </article>
      </div>
    </section>

    <section class="mt-32 rounded-[2.5rem] bg-gradient-to-b from-white/5 to-transparent p-8 sm:p-16 border border-white/10 shadow-2xl backdrop-blur-sm relative overflow-hidden">
      <!-- Decor -->
      <div class="absolute right-0 top-0 -mt-20 -mr-20 h-64 w-64 rounded-full bg-cyan-500/20 blur-[80px]"></div>
      
      <div class="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
        <div class="max-w-xl">
          <h2 class="text-3xl font-bold tracking-tight text-white mb-4">Core platform features</h2>
          <p class="text-lg text-slate-400 mb-8">Everything you need to move fast and stay organized.</p>
          
          <ul class="space-y-5">
            <li class="flex items-start">
              <div class="mt-1 mr-4 flex-shrink-0 h-6 w-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                 <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
              </div>
              <div>
                <strong class="text-white block mb-1">Account verification flow</strong>
                <span class="text-slate-400 text-sm">Signup with email verification guidance and clear onboarding path.</span>
              </div>
            </li>
            <li class="flex items-start">
              <div class="mt-1 mr-4 flex-shrink-0 h-6 w-6 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                 <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
              </div>
              <div>
                <strong class="text-white block mb-1">Guarded application routes</strong>
                <span class="text-slate-400 text-sm">Protected pages perfectly redirect unauthenticated users securely.</span>
              </div>
            </li>
            <li class="flex items-start">
              <div class="mt-1 mr-4 flex-shrink-0 h-6 w-6 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                 <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
              </div>
              <div>
                <strong class="text-white block mb-1">Supabase-backed auth</strong>
                <span class="text-slate-400 text-sm">Session-aware UI connected directly to your fast backend.</span>
              </div>
            </li>
          </ul>
        </div>
        
        <div class="w-full md:w-auto">
          <div class="rounded-2xl border border-white/10 bg-slate-950 p-6 shadow-xl w-full max-w-sm">
             <h4 class="text-sm font-semibold text-slate-300 mb-4">Host Connection Info</h4>
             <div class="rounded-xl bg-slate-900 border border-slate-800 p-4 font-mono text-xs text-emerald-400 flex items-center gap-3">
               <span class="relative flex h-3 w-3">
                 <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                 <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
               </span>
               <span class="truncate">${getSupabaseHost()}</span>
             </div>
          </div>
        </div>
      </div>
    </section>
  </main>
  
  <footer class="border-t border-white/10 bg-slate-950 py-10 text-center">
    <p class="text-sm text-slate-500">&copy; 2026 CVision Inc. Built for you.</p>
  </footer>
</div>
`

const sessionStatus = document.querySelector('#session-status')
const logoutButton = document.querySelector('#main-logout-button')
const primaryCta = document.querySelector('#primary-cta')
const secondaryCta = document.querySelector('#secondary-cta')

function setAnonymousState() {
  sessionStatus.textContent = 'Welcome! Choose Login or Signup to continue.'
  logoutButton.classList.add('hidden')

  primaryCta.href = '/signup.html'
  primaryCta.textContent = 'Create your account'
  secondaryCta.href = '/login.html'
  secondaryCta.textContent = 'Login'
}

function setAuthenticatedState(email, role = null) {
  const isAdmin = role === 'admin'
  const destination = '/applications.html'

  sessionStatus.textContent = isAdmin
    ? `Signed in as ${email} on the client portal. Open your workspace or profile.`
    : `Signed in as ${email}. Open your workspace.`
  logoutButton.classList.remove('hidden')

  primaryCta.href = destination
  primaryCta.textContent = 'Open my applications'
  secondaryCta.href = '/profile.html'
  secondaryCta.textContent = 'Open profile'
}

bindLogoutAction({
  button: logoutButton,
  redirectTo: '/index.html',
})

getCurrentSession()
  .then(async ({ data, error }) => {
    if (error || !data?.session) {
      setAnonymousState()
      return
    }

    let role = null
    try {
      const roleResult = await getCurrentRole(data.session.user?.id)
      role = roleResult?.data?.role ?? null
    } catch {
      role = null
    }

    setAuthenticatedState(data.session.user.email, role)
  })
  .catch(() => {
    setAnonymousState()
  })
