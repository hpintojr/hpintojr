import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

function publicUrl(value) {
  if (!value || value === 'TBD') return '';
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw Error('Expected a public HTTPS URL');
  return url.href;
}


export function buildWorkforce({ lab, head, topbar, footer, BASE, esc, root, OUT }) {
  const meta = JSON.parse(readFileSync(join(root, 'portfolio_sync/lab_agent_workforce.json'), 'utf8'));
  const site = esc(publicUrl(meta.site_url));
  const video = esc(publicUrl(meta.video_url));
  const base = BASE + '/' + lab.slug;
  const files = BASE + '/files/' + lab.slug;
  const dir = join(OUT, 'files', lab.slug);
  const read = name => readFileSync(join(dir, name), 'utf8').replaceAll('\r', '').trim();
  const scenes = JSON.parse(readFileSync(new URL('./workforce-scenes.json', import.meta.url), 'utf8'));
  const steps = ['Research', 'Interview', 'Approve', '@Sites build', 'Mobile & link check', 'One change'];
  const prompts = read('prompts.md').split('\n## ').slice(1).map((block, i) => {
    const [heading, text, note] = block.trim().split('\n\n');
    if (!text || !heading.startsWith((i+1) + '. ')) throw Error('Invalid prompt heading');
    return { title: heading.slice(3), text, note, file: 'prompt-0' + (i+1) + '.txt' };
  });
  const questions = read('interview.md').split('\n').filter(line => /^\d+\. /.test(line));
  const checklist = read('checklist.md').split('\n').filter(line => line.startsWith('- [ ] '));
  const evidence = [
    ['09-live-card-desktop.png','Portfolio card · desktop'],
    ['11-live-card-mobile.png','Portfolio card · phone'],
    ['10-live-case-desktop.png','Original case study · desktop'],
    ['12-live-case-mobile.png','Original case study · phone'],
    ['08-merged-pr.png','GitHub merge · PR #71'],
  ];
  const draft = 'Hamilton Pinto Jr. · Lab 07 · Presentation draft · Confirm the footage and claims before recording.';
  const script = scenes.map(s => '## ' + s.time + ' · ' + s.title + '\n\n' + s.say).join('\n\n');
  const shots = scenes.map(s => '## ' + s.time + ' · ' + s.title + '\n\n- Go to ' + s.go + '\n- Show — ' + s.show + '\n- Capture — ' + s.capture).join('\n\n');
  const save = (name, text) => writeFileSync(join(dir, name), text + '\n');
  save('recording-script.md', '# ' + draft + '\n\n' + script);
  save('recording-script.txt', draft + '\n\n' + script.replace(/^## /gm, ''));
  save('shot-list.md', '# Lab 07 · Shot list\n\n' + shots);
  prompts.forEach(p => save(p.file, p.text));
  const proof = [
    ['CX Discovery', 'https://ai-lab-cx-discovery.vercel.app/', 'Start with caller intent. Use research to decide which intake questions to ask.'],
    ['Answer Engine Optimization', 'https://ai-lab-aeo-graphite.vercel.app/', 'Structure answers so the next person gets consistent information.'],
    ['CoreWeave governance', 'https://ai-lab-coreweave-governance.vercel.app/', 'Define which actions need approval and what evidence a reviewer needs.'],
  ];
  const handoff = [
    ['Intake & routing','Agent','Structured lead fields and calendar check'],
    ['Draft & flag','Agent','Proposed slot and exception tag'],
    ['Approve & close','Human','Quote override, dispute handling and final booking'],
  ];
  const demo = [
    ['intake','Intake','09:00:00','The line is busy. A caller needs service for several units.',
      [['Service','Commercial HVAC maintenance'],['Urgency','This week'],['Property','Six units · ZIP 92618'],['Budget','Custom quote requested'],['Calendar check','Thursday at 10 AM available'],['CRM record','Demo 007 · intake saved']]],
    ['draft','Draft','09:00:20','Swyft Cadence prepares the follow-up.',
      [['Proposed text','“Thursday at 10 AM is available. Our team will review the six-unit quote before we confirm.”'],['Exception','Multi-unit contract · custom pricing'],['Message status','Held for review · nothing sent'],['Calendar','Suggested slot only · no booking']]],
    ['review','Owner review','09:00:40','The owner decides whether to quote, revise or take over.',
      [['Scope or price','Custom bids and multi-unit contracts'],['Risk or trust','Disputes, cancellations and regulated disclosures'],['Relationship','Final negotiations with key accounts'],['Decision','Owner review pending · customer has not been contacted']]],
  ];
  save('handoff.md', '# Mercury CRM · Missed-call simulation\n\nFictional example. No live account activity or performance measurements.\n\n' +
    handoff.map(row=>'- '+row.join(' · ')).join('\n')+'\n\n'+demo.map(([,name,time,,rows])=>'## '+time+' · '+name+'\n\n'+rows.map(row=>'- '+row.join(' — ')).join('\n')).join('\n\n'));
  const groups = [
    ['Presentation', [['recording-script.md','Timed script'],['recording-script.txt','Plain text script'],['shot-list.md','Shot list'],['handoff.md','Missed-call handoff'],['checklist.md','Recording checklist']]],
    ['Research and build', [['prompts.md','Complete prompt pack'],['interview.md','Interview worksheet'],...prompts.map(p=>[p.file,p.title])]],
    ['Breakfast · Episode 33', [['breakfast-33.mp4','Full Story · 27 seconds'],['breakfast-33.vtt','English captions']]],
    ['First release evidence', evidence],
  ];
  const download = (file, label, style='ghost') => `<a class="btn small ${style}" download href="${files}/${file}">${esc(label)} ↓ ${file.split('.').pop().toUpperCase()}</a>`;
  const pages = {'':'Overview', prompts:'Prompts', script:'Script', demo:'Demo', 'project-files':'Project files', downloads:'Downloads'};
  function page(key, body, js='') {
    const nav = Object.entries(pages).map(([slug,name]) =>
      `<a href="${base}${slug ? '/' + slug : ''}"${slug===key?' aria-current="page"':''}>${name}</a>`).join('');
    const path = base + (key ? '/' + key : '');
    const title = (key ? pages[key] + ' | Lab 07' : lab.title) + ' | Hamilton Pinto Jr.';
    const html = `${head({title, description:lab.cardSummary, path})}
${topbar([{label:'MCX AI Labs', href:BASE}, {label:'Lab 07'}])}
<main id="main" class="workforce">
  <nav class="wrap wf-nav" aria-label="Lab 07">${nav}</nav>
  ${body}
</main>
${js ? '<script src="' + files + '/' + js + '"></script>' : ''}
${footer}`;
    mkdirSync(join(OUT, lab.slug, key), { recursive:true });
    writeFileSync(join(OUT, lab.slug, key, 'index.html'), html.replace(/[ \t]+$/gm, ''));
  }
  const section = (title, intro, body) => `<section class="wf-cover"><div class="wrap">
    <p class="eyebrow">Lab 07 &nbsp; / &nbsp; Build Your Agent Workforce</p>
    <h1>${title}</h1><p class="sub">${intro}</p>
    ${body}
  </div></section>`;

  page('', `  <section class="wf-cover">
    <div class="wrap wf-grid">
      <div>
        <p class="eyebrow">Lab 07 &nbsp; / &nbsp; MasterClass Executive</p>
        <h1>Build Your Agent Workforce<br><span>AI-Built Personal Site</span></h1>
        <p class="lede">Can a business owner understand what I build in under a minute? This case study follows the decisions behind a one-page introduction to my work.</p>
        <div class="cta-row">
          ${site ? `<a class="btn primary" href="${site}">Visit the personal site &rarr;</a>` : '<a class="btn primary" href="#process">Explore the process &darr;</a>'}
          <a class="btn ghost" href="${base}/script">Presentation script</a>
        </div>
        ${site ? '' : '<p class="fine">The @Sites page is awaiting a public link.</p>'}
      </div>
      <img src="${BASE}/brand/labs/07.jpg" width="640" height="640" alt="">
    </div>
  </section>
  <section class="band" id="process">
    <div class="wrap">
      <p class="eyebrow">The process</p>
      <h2>From a portfolio to one clear story</h2>
      <ol class="wf-steps">${steps.map((step,i)=>`<li><span>0${i+1}</span>${step}</li>`).join('')}</ol>
      <div class="wf-columns">
        <div><h3>The problem</h3><p>My work spans labs, ventures and client systems. A prospective client has to piece together which parts apply to their business.</p></div>
        <div><h3>How AI helps</h3><p>ChatGPT traces claims to the original projects and interviews me about my role. I review the copy before @Sites turns it into a page.</p></div>
        <div><h3>${site ? 'The result' : 'The intended result'}</h3><p>One page leads with <a href="${esc(publicUrl(meta.lead_project_url))}">SulusAssist</a>, shows where a human approves the work and gives visitors a way to book a strategy session.</p></div>
      </div>
      <p class="wf-edit"><strong>One targeted change</strong> Move SulusAssist directly below the headline and add a “Try it” button. Then check the route from the headline to the product on a phone.</p>
    </div>
  </section>
  <section class="band alt"><div class="wrap wf-grid">
    <div><p class="eyebrow">Walkthrough</p><h2>Behind the build</h2><p class="sub">Hamilton Pinto Jr. &middot; MasterClass Executive AI Lab &middot; Intermediate</p></div>
    ${video ? `<video controls playsinline preload="metadata" src="${video}" aria-label="Lab 07 walkthrough"></video>` : '<div class="wf-slot">Walkthrough recording pending</div>'}
  </div></section>

  <section class="band"><div class="wrap"><h2>Inside the lab</h2>
    <div class="wf-library">${Object.entries(pages).slice(1).map(([slug,name],i)=>`
      <a href="${base}/${slug}"><strong>${name} ↗</strong>${['Five prompts and an interview worksheet','Guided teleprompter and camera cues','A missed call from intake to human review','Recording checklist and release evidence','Script, prompts and screenshots'][i]}</a>`).join('')}
    </div>
  </div></section>`);

  page('prompts', section('Prompts and interview', 'Start in ChatGPT Work mode. Copy one prompt at a time and review each response before continuing.', `
    <div class="cta-row">${download('prompts.md','All five prompts','primary')} ${download('interview.md','Interview worksheet')}</div>
    ${prompts.map((p,i)=>`<article class="wf-panel" id="prompt-${i+1}">
      <h2>0${i+1} · ${esc(p.title)}</h2>
      <p class="wf-verbatim">${esc(p.text)}</p>
      <div class="cta-row"><button class="btn small primary" hidden type="button">Copy prompt</button>${download(p.file,'Prompt '+(i+1))}</div>
      ${p.note ? '<p class="sub">'+esc(p.note)+'</p>' : ''}
      ${i===1 ? `<div id="interview"><h3>Seven questions to prepare</h3><ol>${questions.map(q=>'<li>'+esc(q.slice(3))+'</li>').join('')}</ol></div>` : ''}
    </article>`).join('')}`), 'copy.js');

  const targets = {
    '': ['', ''],
    breakfast: [base+'/project-files#breakfast','Open Breakfast clip'],
    hub: [BASE+'#labs','Open portfolio'],
    prompts: [base+'/prompts','Open prompts'],
    interview: [base+'/prompts#interview','Open questions'],
    proof: [base+'/project-files#proof','Open supporting work'],
    'demo#intake': [base+'/demo#intake','Open intake'],
    'demo#draft': [base+'/demo#draft','Open draft'],
    'demo#review': [base+'/demo#review','Open owner review'],
    site: [site,'Open personal site'],
  };
  page('script', section('Presentation script', 'Hamilton Pinto Jr. · 4:48 draft · Keep this page on a second screen. Record the page named in each cue. Pause for the full Story. If time is tight, skip shots 11–13 to finish in 3:48. Verify each claim against your footage.', `
    <div class="cta-row">${download('recording-script.txt','Script','primary')} ${download('shot-list.md','Shot list')} <a class="btn ghost small" href="${base}/project-files">Recording checklist →</a></div>
    <section id="script" aria-label="Teleprompter">
      <div class="wf-controls" hidden>
        <button type="button" class="btn ghost small" data-prev>← Back</button>
        <select aria-label="Go to shot">${scenes.map((s,i)=>`<option value="${i}">${i+1} / ${scenes.length} · ${esc(s.title)}</option>`).join('')}</select>
        <button type="button" class="btn primary small" data-next>Next shot →</button>
        <button type="button" class="btn ghost small" data-play>Start scrolling</button>
        <label>Speed <input type="range" min="1" max="5" value="3"></label>
        <button type="button" class="btn ghost small" data-reset>Reset</button>
      </div>
      ${scenes.map((s,i)=>{
        const [url,label] = targets[s.target];
        return `<article class="wf-scene" id="shot-${i+1}">
          <aside><p class="eyebrow">${s.time} · ${esc(s.title)}</p>
          <h2>${esc(s.go)}</h2>
          <strong>Show</strong><p>${esc(s.show)}</p>
          <strong>Capture</strong><p>${esc(s.capture)}</p>
          ${url ? `<a target="_blank" rel="noopener" href="${url}">${label} ↗</a>` : s.target==='site' ? 'Use the final @Sites preview. Public link pending.' : ''}</aside>
          <div class="wf-reader" tabindex="0" role="region" aria-label="Spoken text">
            <h3>${s.target==='breakfast' ? 'Play clip · no narration' : 'Say'}</h3><p>${esc(s.say)}</p>
          </div></article>`;
      }).join('')}
      <p class="sub">Use the arrow keys to change shots. Scrolling stops at the end of each cue so you can finish filming before moving on.</p>
    </section>`), 'reader.js');

  page('demo', section('One missed call', '60-second simulation · Mercury CRM / Sulus CRM with Swyft Cadence. All records, times and calendar results are fictional. No customer messages or appointments are created.', `
    <table class="wf-table"><thead><tr><th>Stage</th><th>Actor</th><th>Output</th></tr></thead>
      <tbody>${handoff.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')}</tbody></table>
    <div class="cta-row">${download('handoff.md','Handoff summary')} <a class="btn ghost small" href="#closing">Closing shot ↓</a></div>
    ${demo.map(([id,name,time,summary,rows],i)=>`<section id="${id}" class="wf-panel">
      <p class="eyebrow">Simulation · ${time} · 0${i+1} / 03</p><h2>${name}</h2><p>${esc(summary)}</p>
      <dl>${rows.map(([k,v])=>`<div class="wf-file"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <a href="#${demo[i+1]?.[0] || 'closing'}">Next · ${demo[i+1]?.[1] || 'Closing invitation'} ↓</a>
    </section>`).join('')}
    <p class="sub">Measuring changes in response time or booking rates requires live CRM records and a baseline.</p>
    <section id="closing" class="wf-panel">
      <p class="eyebrow">Mercury CRM · Live walkthrough</p><h2>What happens when your team misses a call?</h2>
      <p>Bring one active number. In an hour together, we’ll review intake fields, calendar availability and the exceptions your staff needs to approve.</p>
      <div class="cta-row"><a class="btn primary" href="https://hamiltonpinto.com/book">Book a one-hour session ↗</a>
      <a href="${BASE}">Browse the AI labs</a></div>
    </section>`));

  page('project-files', section('Project files', 'Prepare the recording, then review the first portfolio release. The screenshots document the original Lab 07 portfolio before it was split into pages.', `
    <div class="cta-row">${download('checklist.md','Checklist','primary')} ${download('shot-list.md','Shot list')} <a class="btn ghost small" href="${base}/downloads">All downloads →</a></div>
    <section id="breakfast" class="wf-panel wf-grid">
      <video controls playsinline preload="metadata" poster="${files}/breakfast-33.jpg" src="${files}/breakfast-33.mp4" aria-label="Breakfast Episode 33 full Story">
        <track kind="captions" srclang="en" label="English" src="${files}/breakfast-33.vtt" default>
      </video>
      <div><p class="eyebrow">Full Story · 27 seconds</p><h2>Breakfast · Episode 33</h2>
      <p>Which three tasks take up the most time every day? Hamilton starts with email, customer follow-up and organizing information.</p></div>
    </section>
    <section class="wf-panel"><h2>Recording checklist</h2>
      <p>Use these boxes during a take. They reset on reload.</p>
      ${checklist.map(line=>`<label><input type="checkbox"> ${esc(line.slice(6))}</label>`).join('')}
    </section>
    <section id="proof"><h2>Supporting work</h2><p>These examples illustrate design decisions. They do not measure sales performance.</p>
      <div class="wf-library">${proof.map(([name,url,desc])=>`<a href="${url}" target="_blank" rel="noopener"><strong>${name} ↗</strong>${desc}</a>`).join('')}</div>
    </section>
    <h2>First release evidence</h2>
    <p><a href="https://github.com/hpintojr/hpintojr/pull/71">View the original pull request ↗</a></p>
    <div class="wf-gallery">${evidence.map(([file,label])=>`<figure>
      <a href="${files}/${file}" target="_blank" rel="noopener"><img loading="lazy" src="${files}/${file}" alt="Open ${label} at full size"></a>
      <figcaption>${label} ${download(file,'Save')}</figcaption></figure>`).join('')}
    </div>`));

  page('downloads', section('Downloads', 'Choose a file to save. The timed script includes spoken lines. The shot list contains camera directions and page changes.', `
    ${groups.map(([name,items])=>`<section class="wf-panel"><h2>${name}</h2>
      ${items.map(([file,label])=>`<div class="wf-file"><span>${esc(label)}<small>${file} · ${Math.ceil(readFileSync(join(dir,file)).length/1024)} KB</small></span>
        ${download(file,'Download')}</div>`).join('')}
    </section>`).join('')}`));
}
