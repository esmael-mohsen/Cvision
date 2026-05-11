const fs = require('fs');
const path = require('path');

// 1. admin-jobs.html
let jobsHtml = fs.readFileSync('admin-jobs.html', 'utf8');

jobsHtml = jobsHtml.replace(
    /<div class="relative rounded-\[2rem\] border border-white\/5[\s\S]*?<\/table>\s*<\/div>/,
    `<div id="jobs-list" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6 w-full mt-10 pb-10">\n                  <!-- Cards injected by jobs.js -->\n              </div>`
);

jobsHtml = jobsHtml.replace(
    /<div id="job-modal".*?>[\s\S]*?<div class="mt-3 text-left relative z-10">/i,
    `<div id="job-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-2xl overflow-y-auto">
          <div class="relative w-full max-w-4xl mx-auto rounded-[3rem] border border-white/5 bg-gradient-to-b from-slate-900 to-slate-950 shadow-[0_40px_80px_rgba(0,0,0,1)] flex flex-col max-h-[90vh] overflow-hidden">
              <div class="absolute -top-32 -right-32 h-64 w-64 bg-amber-500/10 blur-[100px] rounded-full pointer-events-none"></div>
              <div class="overflow-y-auto p-6 md:p-10 custom-scrollbar relative z-10 w-full">
                  <div class="mt-3 text-left relative z-10">`
);

jobsHtml = jobsHtml.replace(/<\/form>\s*<\/div>\s*<\/div>\s*<\/div>/i, `</form>\n              </div>\n          </div>\n      </div>\n    </div>`);

fs.writeFileSync('admin-jobs.html', jobsHtml);

// 2. admin-users.html
let usersHtml = fs.readFileSync('admin-users.html', 'utf8');
usersHtml = usersHtml.replace(
    /<div id="table-view"[\s\S]*?<\/table>\s*<\/div>\s*<\/div>/,
    `<div id="table-view" class="hidden mt-10 pb-10 w-full">\n                <div id="users-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"></div>\n            </div>`
);
fs.writeFileSync('admin-users.html', usersHtml);

// 3. admin-applications.html
let appsHtml = fs.readFileSync('admin-applications.html', 'utf8');
appsHtml = appsHtml.replace(
    /<div id="table-view"[\s\S]*?<\/table>\s*<\/div>\s*<\/div>/,
    `<div id="table-view" class="hidden mt-10 pb-10 w-full">\n                <div id="applications-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>\n            </div>`
);
fs.writeFileSync('admin-applications.html', appsHtml);

// 4. src/admin/jobs.js
let jobsJs = fs.readFileSync('admin/jobs.js', 'utf8');
jobsJs = jobsJs.replace(
    /jobsList\.innerHTML = jobs\.map\(job => `[\s\S]*?`\)\.join\(''\);/,
    `        jobsList.innerHTML = jobs.map(job => {
            const statusPill = job.is_active 
                ? \`<span class="px-3 py-1 flex items-center gap-1.5 text-xs font-black tracking-widest rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)] uppercase"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-slow"></span> Active</span>\`
                : \`<span class="px-3 py-1 flex items-center gap-1.5 text-xs font-black tracking-widest rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.2)] uppercase"><span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span> Inactive</span>\`;

            return \`
            <div class="group relative flex flex-col rounded-[2.5rem] border border-white/5 bg-gradient-to-b from-slate-800/40 to-slate-900/60 p-7 shadow-[0_8px_30px_rgb(0,0,0,0.5)] backdrop-blur-xl hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(245,158,11,0.15)] transition-all duration-500 hover:border-amber-500/30 ring-1 ring-white/5 overflow-hidden">
                <div class="absolute -right-10 -top-10 opacity-20 h-40 w-40 bg-gradient-to-br from-amber-500 to-rose-500 blur-[60px] rounded-full transition-opacity group-hover:opacity-50"></div>
                <div class="flex justify-between items-start mb-6 relative z-10 w-full">
                    <div>
                        <h3 class="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-300 drop-shadow-sm tracking-tight mb-2 truncate max-w-[180px] sm:max-w-full">\${escapeHtml(job.title)}</h3>
                        <p class="text-amber-400 font-bold tracking-wide text-sm flex items-center gap-2">
                            <svg class="w-4 h-4 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
                            \${escapeHtml(job.company)}
                        </p>
                    </div>
                    \${statusPill}
                </div>
                
                <div class="space-y-4 mb-8 relative z-10 flex-1 bg-white/5 p-4 rounded-2xl border border-white/5">
                    <p class="text-sm font-medium text-slate-300 flex items-center gap-3"><span class="p-1.5 rounded-lg bg-white/10"><svg class="w-4 h-4 text-amber-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg></span> \${escapeHtml(job.location || 'Remote')}</p>
                    <p class="text-sm font-medium text-slate-300 flex items-center gap-3"><span class="p-1.5 rounded-lg bg-white/10"><svg class="w-4 h-4 text-rose-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg></span> \${job.deadline ? new Date(job.deadline).toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}) : 'No Deadline'}</p>
                </div>
                
                <div class="flex justify-end items-center gap-3 relative z-10 border-t border-white/5 pt-5">
                    \${job.is_active ? \`
                        <button onclick="openEditModal('\${encodeURIComponent(JSON.stringify(job)).replace(/'/g, "\\\\'")}')" class="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-amber-500 text-amber-400 hover:text-slate-900 font-black border border-white/10 hover:border-amber-500 transition-all shadow-[0_0_15px_rgba(245,158,11,0.0)] hover:shadow-[0_0_15px_rgba(245,158,11,0.3)] text-xs uppercase tracking-widest">Edit</button>
                        <button onclick="deleteJob('\${job.id}')" class="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-rose-500 text-rose-400 hover:text-slate-900 font-black border border-white/10 hover:border-rose-500 transition-all shadow-[0_0_15px_rgba(244,63,94,0.0)] hover:shadow-[0_0_15px_rgba(244,63,94,0.3)] text-xs uppercase tracking-widest">Delete</button>
                    \` : \`<span class="text-slate-500 italic text-xs tracking-widest px-4 py-2 uppercase font-black bg-white/5 rounded-xl border border-white/5">Archived Job</span>\`}
                </div>
            </div>
            \`;
        }).join('');`
);
fs.writeFileSync('admin/jobs.js', jobsJs);

// 5. src/admin/users.js
let usersJs = fs.readFileSync('admin/users.js', 'utf8');
usersJs = usersJs.replace(/const ui = \{[\s\S]*?\};/, `const ui = { loader: document.getElementById('loading-state'), emptyState: document.getElementById('empty-state'), errorState: document.getElementById('error-state'), tableView: document.getElementById('table-view'), tbody: document.getElementById('users-grid') };`);
usersJs = usersJs.replace(
    /const tr = document\.createElement\('tr'\);[\s\S]*?ui\.tbody\.appendChild\(tr\);/g,
    `
        const div = document.createElement('div');
        div.className = "group relative flex flex-col rounded-[2rem] border border-white/5 bg-gradient-to-b from-slate-800/40 to-slate-900/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.5)] backdrop-blur-xl hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(56,189,248,0.15)] transition-all duration-500 hover:border-sky-500/30 ring-1 ring-white/5 overflow-hidden";
        
        div.innerHTML = \`
            <div class="flex items-center gap-4 mb-5 relative z-10 w-full overflow-hidden">
                <div class="h-14 w-14 shrink-0 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-white font-black text-xl shadow-[0_0_20px_rgba(56,189,248,0.4)] ring-2 ring-white/10 group-hover:scale-110 transition-transform duration-500">\${rawName.charAt(0).toUpperCase()}</div>
                <div class="flex-1 min-w-0">
                    <h3 class="text-lg font-black text-white tracking-tight mb-1 truncate">\${rawName}</h3>
                    <span class="px-2.5 py-0.5 mb-1 inline-block bg-white/10 border border-white/10 rounded-md text-[10px] uppercase tracking-widest text-slate-300 font-bold">ID: \${user.id.substring(0, 8)}...</span>
                </div>
            </div>
            <div class="space-y-3 relative z-10 flex-1 bg-white/5 p-4 rounded-xl border border-white/5">
                <p class="text-sm font-medium text-slate-300 flex items-center gap-3"><span class="text-indigo-400 p-1.5 bg-indigo-500/10 rounded-md border border-indigo-500/20"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg></span> <span class="truncate">\${displayEmail}</span></p>
                <p class="text-sm font-medium text-slate-300 flex items-center gap-3"><span class="text-sky-400 p-1.5 bg-sky-500/10 rounded-md border border-sky-500/20"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg></span> \${displayDate}</p>
            </div>
        \`;
        ui.tbody.appendChild(div);
    `
);
fs.writeFileSync('admin/users.js', usersJs);

// 6. src/admin/applications.js
let appsJs = fs.readFileSync('admin/applications.js', 'utf8');
appsJs = appsJs.replace(/const ui = \{[\s\S]*?\};/, `const ui = { loader: document.getElementById('loading-state'), emptyState: document.getElementById('empty-state'), errorState: document.getElementById('error-state'), tableView: document.getElementById('table-view'), tbody: document.getElementById('applications-grid') };`);

appsJs = appsJs.replace(
    /const tr = document\.createElement\('tr'\);[\s\S]*?ui\.tbody\.appendChild\(tr\);/g,
    `
        const div = document.createElement('div');
        div.className = "group relative flex flex-col rounded-[2.5rem] border border-white/5 bg-gradient-to-b from-slate-800/40 to-slate-900/60 p-7 shadow-[0_8px_30px_rgb(0,0,0,0.5)] backdrop-blur-xl hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(16,185,129,0.15)] transition-all duration-500 hover:border-emerald-500/30 ring-1 ring-white/5 overflow-hidden cursor-pointer";
        
        div.onclick = () => { window.location.href = \`/admin-application-details.html?id=\${app.id}\`; };
        
        let statusBadge = '';
        if (displayStatus.toLowerCase() === 'pending') {
            statusBadge = \`<span class="px-3 py-1 flex items-center gap-1.5 text-xs font-black tracking-widest rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)] uppercase"><span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse-slow"></span> \${displayStatus}</span>\`;
        } else if (displayStatus.toLowerCase() === 'completed') {
            statusBadge = \`<span class="px-3 py-1 flex items-center gap-1.5 text-xs font-black tracking-widest rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)] uppercase"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> \${displayStatus}</span>\`;
        } else {
            statusBadge = \`<span class="px-3 py-1 flex items-center gap-1.5 text-xs font-black tracking-widest rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)] uppercase"><span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span> \${displayStatus}</span>\`;
        }

        const matchScoreHtml = (app.analysis_results && app.analysis_results.length > 0) 
            ? \`<div class="flex items-center gap-2 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20"><svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path></svg><span class="text-emerald-400 font-black text-sm">\${app.analysis_results[0].match_score}% Score</span></div>\`
            : \`<div class="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5"><span class="text-slate-400 font-bold text-xs uppercase tracking-widest">Pending Score</span></div>\`;

        div.innerHTML = \`
            <div class="absolute -right-10 -top-10 opacity-10 h-40 w-40 bg-gradient-to-br from-emerald-500 to-cyan-500 blur-[60px] rounded-full transition-opacity group-hover:opacity-40"></div>
            
            <div class="flex justify-between items-start mb-6 relative z-10 w-full overflow-hidden">
                <div class="flex items-center gap-4 w-full">
                    <div class="h-12 w-12 shrink-0 rounded-2xl bg-gradient-to-tr from-slate-700 to-slate-800 flex items-center justify-center text-white font-black text-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-white/10">\${applicantName.charAt(0).toUpperCase()}</div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-xl font-black text-white tracking-tight mb-0.5 truncate">\${applicantName}</h3>
                        <p class="text-[10px] text-slate-400 font-bold tracking-widest uppercase">ID: \${app.id.substring(0, 8)}</p>
                    </div>
                </div>
            </div>
            
            <div class="space-y-4 mb-6 relative z-10 flex-1 bg-white/5 p-4 rounded-2xl border border-white/5 flex flex-col justify-center">
                <div>
                    <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1.5">Applied For</p>
                    <p class="text-base font-black text-amber-400 truncate bg-amber-500/10 px-3 py-2 rounded-xl border border-amber-500/20">\${jobTitle}</p>
                </div>
            </div>
            <div class="flex justify-between items-center w-full relative z-10 pt-4 border-t border-white/5">
                <div class="flex flex-col gap-2 w-full">
                    <div class="flex justify-between w-full">
                        \${statusBadge}
                        \${matchScoreHtml}
                    </div>
                </div>
            </div>
            
            <div class="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-cyan-500 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-500"></div>
        \`;
        ui.tbody.appendChild(div);
    `
);
fs.writeFileSync('admin/applications.js', appsJs);
