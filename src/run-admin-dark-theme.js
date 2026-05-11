const fs = require('fs');

const adminFiles = ['admin-dashboard.html', 'admin-jobs.html', 'admin-applications.html', 'admin-users.html', 'admin-application-details.html'];

const layoutHead = (activePage) => `
<body class="bg-slate-950 text-slate-100 font-sans h-screen overflow-hidden flex selection:bg-amber-500/30">
    <!-- Background Effects -->
    <div class="pointer-events-none absolute inset-0 mix-blend-screen z-0" aria-hidden="true">
        <div class="absolute -bottom-20 left-20 h-[500px] w-[500px] rounded-full bg-amber-500/10 blur-[120px] animate-blob"></div>
        <div class="absolute top-[-100px] -right-20 h-[500px] w-[500px] rounded-full bg-rose-500/10 blur-[120px] animate-blob" style="animation-delay: 2s;"></div>
        <div class="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:32px_32px]"></div>
    </div>

    <!-- Modern Admin Sidebar (Glassmorphism) -->
    <aside class="w-64 bg-slate-900/60 border-r border-white/5 shadow-2xl shadow-amber-900/20 backdrop-blur-2xl flex flex-col justify-between shrink-0 hidden md:flex relative z-10 animate-fade-in">
        <div class="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent opacity-30"></div>
        <div>
            <div class="h-20 flex items-center px-8 border-b border-white/5">
                <span class="text-2xl font-extrabold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-rose-400 flex items-center gap-3">
                    <svg class="h-7 w-7 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                    Portal
                </span>
            </div>
            <nav class="p-5 space-y-3 mt-4">
                <a href="/admin-dashboard.html" class="flex items-center gap-3 px-4 py-3.5 rounded-[1rem] text-sm font-medium transition-all duration-300 \${activePage === 'dashboard' ? 'border border-amber-500/40 bg-amber-500/10 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)]' : 'border border-transparent text-slate-400 hover:border-amber-500/20 hover:text-amber-200 hover:bg-slate-800/50'}">
                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/> </svg>
                    Dashboard
                </a>
                <a href="/admin-jobs.html" class="flex items-center gap-3 px-4 py-3.5 rounded-[1rem] text-sm font-medium transition-all duration-300 \${activePage === 'jobs' ? 'border border-amber-500/40 bg-amber-500/10 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)]' : 'border border-transparent text-slate-400 hover:border-amber-500/20 hover:text-amber-200 hover:bg-slate-800/50'}">
                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                    Jobs Manager
                </a>
                <a href="/admin-applications.html" class="flex items-center gap-3 px-4 py-3.5 rounded-[1rem] text-sm font-medium transition-all duration-300 \${activePage === 'applications' ? 'border border-amber-500/40 bg-amber-500/10 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)]' : 'border border-transparent text-slate-400 hover:border-amber-500/20 hover:text-amber-200 hover:bg-slate-800/50'}">
                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                    Applications
                </a>
                <a href="/admin-users.html" class="flex items-center gap-3 px-4 py-3.5 rounded-[1rem] text-sm font-medium transition-all duration-300 \${activePage === 'users' ? 'border border-amber-500/40 bg-amber-500/10 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)]' : 'border border-transparent text-slate-400 hover:border-amber-500/20 hover:text-amber-200 hover:bg-slate-800/50'}">
                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                    Users
                </a>
            </nav>
        </div>
        <div class="p-6 border-t border-white/5">
            <button id="logout-btn" class="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-rose-400 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 hover:text-rose-300 hover:shadow-[0_0_15px_rgba(243,62,100,0.2)] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 focus:ring-offset-slate-950">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                Sign Out
            </button>
        </div>
    </aside>

    <!-- Main View area -->
    <div class="flex-1 flex flex-col h-screen overflow-hidden relative z-10 animate-fade-in">
        <header class="h-20 shrink-0 flex items-center justify-between px-8 bg-slate-950/40 backdrop-blur-md border-b border-white/5 z-20">
            <div class="md:hidden flex items-center">
                 <span class="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-rose-400 tracking-wider">CVision Portal</span>
            </div>
            
            <div class="hidden md:flex items-center text-sm font-medium text-slate-400 p-2 rounded-xl bg-slate-900/50 border border-white/5 shadow-inner">
                <span class="px-3 text-amber-300 capitalize">\${activePage}</span> <span class="text-slate-600">/</span> <span class="px-3 text-slate-300">Overview</span>
            </div>

            <div class="flex items-center gap-5 ml-auto">
                <div class="h-10 w-10 border border-amber-500/30 bg-amber-500/10 text-amber-400 rounded-[12px] flex items-center justify-center font-bold shadow-lg shadow-amber-900/20 ring-2 ring-slate-950 cursor-pointer hover:bg-amber-500/20 transition-all">
                    A
                </div>
            </div>
        </header>

        <main class="flex-1 overflow-y-auto px-4 py-8 sm:px-10 space-y-8 scroll-smooth pb-20">
`;

const layoutEnd = (scriptPath) => `
        </main>
    </div>
    <script type="module" src="${scriptPath}"></script>
</body>
`;

adminFiles.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    let activePage = file.replace('admin-', '').replace('.html', '');
    if (activePage === 'application-details') activePage = 'applications';

    // We only want to replace the BODY content.
    let m = content.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    let s = content.match(/<script type="module" src="([^"]+)"><\/script>/i);
    let modalMatch = content.match(/<\/main>([\s\S]*?)<script type="module"/i);

    if (m && s) {
        let insideMain = m[1];
        let scriptPath = s[1];

        // Perform transformations on insideMain to switch from light slate to dark amber/glassmorphism
        
        // 1. Headings
        insideMain = insideMain.replace(/<h1 class="text-3xl font-extrabold text-slate-900 tracking-tight(.*?)">/g, '<h1 class="text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 sm:text-5xl$1">');

        // 2. Cards (like Dashboard metrics)
        insideMain = insideMain.replace(/bg-white shadow-sm ring-1 ring-slate-200 hover:shadow-md transition-shadow rounded-2xl overflow-hidden/g, 'relative rounded-[2rem] border border-white/10 bg-slate-900/50 hover:bg-slate-900/70 shadow-lg shadow-amber-900/10 backdrop-blur-xl overflow-hidden transition-all duration-300 hover:scale-[1.02]');
        insideMain = insideMain.replace(/<dt class="text-sm font-medium text-slate-500 truncate">/g, '<dt class="text-sm font-medium text-amber-200/70 tracking-wide uppercase truncate">');
        insideMain = insideMain.replace(/<div class="text-lg font-medium text-slate-900" id="(.*?)">/g, '<div class="text-3xl font-bold text-white mt-1" id="$1">');
        
        // Replace metric icons backgrounds with glowing ones
        insideMain = insideMain.replace(/bg-blue-500/g, 'bg-cyan-500 border border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.4)]');
        insideMain = insideMain.replace(/bg-green-500/g, 'bg-emerald-500 border border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)]');
        insideMain = insideMain.replace(/bg-purple-500/g, 'bg-violet-500 border border-violet-400 shadow-[0_0_15px_rgba(139,92,246,0.4)]');
        insideMain = insideMain.replace(/bg-yellow-500/g, 'bg-amber-500 border border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.4)]');

        // 3. Tables Container
        insideMain = insideMain.replace(/bg-white shadow-sm ring-1 ring-slate-200 sm:rounded-2xl overflow-hidden my-4/g, 'relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900/50 shadow-2xl backdrop-blur-xl my-6');
        
        // 4. Tables styling
        insideMain = insideMain.replace(/<table class="min-w-full divide-y divide-slate-200"/g, '<table class="min-w-full divide-y divide-white/5"');
        insideMain = insideMain.replace(/<thead class="bg-slate-50"/g, '<thead class="bg-white/5"');
        insideMain = insideMain.replace(/<th class="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-widest bg-slate-50\/50">/g, '<th class="px-6 py-5 text-left text-xs font-bold text-slate-300 uppercase tracking-widest">');
        insideMain = insideMain.replace(/<th class="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase tracking-widest bg-slate-50\/50">/g, '<th class="px-6 py-5 text-right text-xs font-bold text-slate-300 uppercase tracking-widest">');
        insideMain = insideMain.replace(/<tbody class="bg-white divide-y divide-slate-200"/g, '<tbody class="divide-y divide-white/5"');

        // 5. Buttons
        insideMain = insideMain.replace(/inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow focus:ring-4 focus:ring-blue-500\/20 transition-all/g, 'inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold rounded-xl text-slate-900 bg-gradient-to-r from-amber-400 to-amber-500 hover:to-amber-400 shadow-lg shadow-amber-500/30 hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(245,158,11,0.5)] focus:ring-2 focus:ring-amber-400 focus:ring-offset-2 focus:ring-offset-slate-900 transition-all');

        // 6. Text styling inside Main (for application-details etc)
        // General text color shifts
        insideMain = insideMain.replace(/text-slate-900/g, 'text-slate-100');
        insideMain = insideMain.replace(/text-slate-700/g, 'text-slate-300');
        insideMain = insideMain.replace(/text-slate-600/g, 'text-slate-400');
        insideMain = insideMain.replace(/bg-white/g, 'bg-slate-900/60 backdrop-blur-md');
        insideMain = insideMain.replace(/bg-slate-50/g, 'bg-slate-800/40');
        insideMain = insideMain.replace(/border-slate-200/g, 'border-white/10');
        insideMain = insideMain.replace(/border-slate-300/g, 'border-white/10');

        let modalContent = '';
        if (modalMatch && modalMatch[1].trim().length > 0) {
            modalContent = modalMatch[1];
            // Fix modals for dark mode
            modalContent = modalContent.replace(/bg-slate-900\/60 backdrop-blur-sm/g, 'bg-slate-950/80 backdrop-blur-md');
            modalContent = modalContent.replace(/p-6 md:p-8 w-11\/12 md:max-w-2xl shadow-2xl rounded-2xl bg-white border border-slate-200 transform transition-all mt-4/gi, 'p-8 w-11/12 md:max-w-2xl shadow-2xl shadow-amber-900/20 rounded-[2.5rem] bg-slate-900/90 border border-white/10 backdrop-blur-2xl transform transition-all mt-10');
            modalContent = modalContent.replace(/text-slate-900/g, 'text-white');
            modalContent = modalContent.replace(/text-slate-700/g, 'text-slate-300');
            modalContent = modalContent.replace(/border-slate-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all py-2.5/g, 'border-white/10 rounded-xl bg-slate-950/50 text-slate-100 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all py-3 px-4 shadow-inner placeholder-slate-500');
            // Reset to native input styling logic.
            modalContent = modalContent.replace(/<input(.*?)class="(.*?)"/gi, '<input$1class="block w-full rounded-xl border border-white/10 bg-slate-950/50 py-3 px-4 text-sm text-white outline-none transition-all focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 hover:border-white/20 shadow-inner placeholder-slate-500"');
            modalContent = modalContent.replace(/<textarea(.*?)class="(.*?)"/gi, '<textarea$1class="block w-full rounded-xl border border-white/10 bg-slate-950/50 py-3 px-4 text-sm text-white outline-none transition-all focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 hover:border-white/20 shadow-inner placeholder-slate-500"');
            modalContent = modalContent.replace(/<select(.*?)class="(.*?)"/gi, '<select$1class="block w-full rounded-xl border border-white/10 bg-slate-950/50 py-3 px-4 text-sm text-white outline-none transition-all focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 hover:border-white/20 shadow-inner placeholder-slate-500"');
            
            // Buttons in modal
            modalContent = modalContent.replace(/bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-sm font-semibold py-2.5 px-5 transition-colors/g, 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 rounded-xl hover:to-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)] hover:shadow-[0_0_20px_rgba(245,158,11,0.5)] font-bold py-3 px-6 transition-all hover:scale-[1.02]');
            modalContent = modalContent.replace(/bg-slate-100 text-slate-300 rounded-xl hover:bg-slate-200 shadow-sm font-semibold py-2.5 px-5 transition-colors/g, 'bg-white/5 text-slate-300 rounded-xl hover:bg-white/10 border border-white/10 shadow-sm font-semibold py-3 px-6 transition-all');
        }

        let newBody = layoutHead(activePage) + insideMain + "\\n" + modalContent + "\\n" + layoutEnd(scriptPath);

        // Strip old body completely!
        content = content.replace(/<body[^>]*>([\\s\\S]*)<\/body>/gi, newBody);
        
        fs.writeFileSync(file, content, 'utf8');
        console.log('Processed', file);
    }
});
