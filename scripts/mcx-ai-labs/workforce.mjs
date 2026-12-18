import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

function publicUrl(value) {
  if (!value || value === 'TBD') return '';
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw Error('Expected a public HTTPS URL');
  return url.href;
}


export function buildWorkforce({ lab, head, BASE, esc, root, OUT }) {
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
    ['10-live-case-desktop.png','Overview · desktop'],
    ['12-live-case-mobile.png','Overview · phone'],
    ['09-live-card-desktop.png','Portfolio card · desktop'],
    ['11-live-card-mobile.png','Portfolio card · phone'],
    ['08-merged-pr.png','GitHub merge · PR #71'],
  ];
  const draft = 'Hamilton Pinto Jr. · Lab 07 · Presentation draft · Confirm the footage and claims before recording.';
  const script = scenes.map(s => s.target === 'breakfast' ? '[Play Breakfast Episode 33 Story · 27 seconds · no narration]' : s.say).join('\n\n');
  const shots = scenes.map(s => '## ' + s.time + ' · ' + s.title + '\n\n- Go to ' + s.go + '\n- Show — ' + s.show + '\n- Capture — ' + s.capture).join('\n\n');
  const save = (name, text) => writeFileSync(join(dir, name), text + '\n');
  save('recording-script.md', '# ' + draft + '\n\n' + script);
  save('recording-script.txt', draft + '\n\n' + script);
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
    ['Presentation', [['recording-script.md','Full script'],['recording-script.txt','Plain text script'],['shot-list.md','Shot list'],['handoff.md','Missed-call handoff'],['checklist.md','Recording checklist']]],
    ['Research and build', [['prompts.md','Complete prompt pack'],['interview.md','Interview worksheet'],...prompts.map(p=>[p.file,p.title])]],
    ['Breakfast · Episode 33', [['breakfast-33.mp4','Full Story · 27 seconds'],['breakfast-33.vtt','English captions']]],
    ['Portfolio screenshots', evidence],
  ];
  const download = (file, label, style='ghost') => `<a class="btn small ${style}" download href="${files}/${file}">${esc(label)} ↓ ${file.split('.').pop().toUpperCase()}</a>`;
  const pages = {'':'Dashboard', prompts:'Prompts', script:'Recording Script', demo:'Demo', 'project-files':'Project files', downloads:'Downloads'};
  function page(key, body, js='') {
    const nav = Object.entries(pages).map(([slug,name]) =>
      `<a href="${base}${slug ? '/' + slug : ''}"${slug===key?' aria-current="page"':''}>${name}</a>`).join('');
    const path = base + (key ? '/' + key : '');
    const title = (key ? pages[key] + ' | Lab 07' : lab.title) + ' | Hamilton Pinto Jr.';
    const html = `${head({title, description:lab.cardSummary, path, stylesheet:files+'/project.css'})}
<div class="bb-page">
<header class="bb-project-nav">
  <strong><a href="https://hamiltonpinto.com/">HamiltonPinto.com</a><span>AI Lab 07 · Intermediate</span></strong>
  <nav class="wf-nav" aria-label="Lab 07">${nav}</nav>
</header>
<main id="main">${body}</main>
<footer>Hamilton Pinto Jr. · MasterClass Executive AI Lab 07 · <a href="${BASE}">All AI labs</a></footer>
</div>
${js ? '<script src="' + files + '/' + js + '"></script>' : ''}
</body></html>\n`;
    mkdirSync(join(OUT, lab.slug, key), { recursive:true });
    writeFileSync(join(OUT, lab.slug, key, 'index.html'), html.replace(/[ \t]+$/gm, ''));
  }
  const section = (title, intro, body) => `<div class="content">
    <p class="kicker">HamiltonPinto.com · AI Lab 07</p>
    <h1>${title}</h1><p class="sub">${intro}</p>
    ${body}
  </div>`;

  page('', `<section class="bb-cohort-hero">
    <div class="bb-hero-main">
      <div class="brandline"><img src="${BASE}/brand/masterclass-executive.png" alt="MasterClass Executive"><span>×</span><b>HamiltonPinto.com</b></div>
      <p class="bb-hero-eyebrow">AI Lab 07 · AI-built personal site</p>
      <h1>Build Your<br><span>Agent Workforce</span></h1>
      <p class="bb-hero-description">I help business owners connect websites, voice agents and CRMs. A missed call shows how the pieces fit together and when a person takes over.</p>
      <p class="bb-hero-author">Hamilton Pinto Jr. · December 2026</p>
      <div class="bb-hero-actions">
        <a href="${site || base+'/demo'}">${site ? 'View the personal site' : 'Explore the missed call'} →</a>
        <a class="ghost" href="${base}/script">Recording script</a>
      </div>
    </div>
    <aside class="bb-hero-aside">
      <p class="bb-hero-eyebrow">The question</p>
      <h2>What happens after a missed call?</h2>
      <p>See the handoff from intake to a draft reply in Mercury CRM and Swyft Cadence. The owner decides whether to approve a custom quote.</p>
      <a href="https://hamiltonpinto.com/book">Book a 1-hour session ↗</a>
    </aside>
    <img class="bb-hero-blocks" src="${files}/hero-blocks.svg" alt="">
  </section>
  <section class="wf-panel"><p class="kicker">The process</p><h2>From a portfolio to a personal site</h2>
    <ol class="wf-steps">${steps.map(step=>`<li>${step}</li>`).join('')}</ol>
    <p>My work spans several projects. The goal for <a href="${esc(publicUrl(meta.lead_project_url))}">HamiltonPinto.com</a> is to show business owners what I do through 1 example they recognize.</p>
    <p>ChatGPT checks the sources and interviews me. I approve the copy before @Sites creates a preview. The edit moves the booking button directly below the headline.</p>
    ${site ? '' : '<p class="sub">The separate @Sites preview is awaiting a public link.</p>'}
  </section>
  <div class="wf-library">${Object.entries(pages).slice(1).map(([slug,name],i)=>`
    <a href="${base}/${slug}"><strong>${name} ↗</strong>${['5 prompts and an interview worksheet','Full text and screen cues','60-second missed-call simulation','Breakfast, credits and supporting work','Save scripts, prompts and screenshots'][i]}</a>`).join('')}</div>`);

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
    hub: [BASE+'#labs','Portfolio'], breakfast:[base+'/project-files#breakfast','Play Story'],
    prompts:[base+'/prompts','Prompts'], interview:[base+'/prompts#interview','Interview'],
    proof:[base+'/project-files#proof','Supporting work'], credits:[base+'/project-files#credits','Credits'],
    site:[site,'Personal site'],
    ...Object.fromEntries(demo.map(([id,name])=>['demo#'+id,[base+'/demo#'+id,name]])),
  };
  const transcript = scenes.map(s=>{
    const [url,label] = targets[s.target] || [];
    const cue = `<p class="cue-pill"><b>${s.time} · ${esc(s.go)}</b> ${esc(s.show)}
      ${url ? `<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>` : ''}</p>`;
    if (s.target === 'breakfast') return cue;
    return cue + `<p class="spoken">${esc(s.say)}</p>`;
  }).join('\n');

  page('script', `<div class="reader">
    <p class="kicker">Recording script · Hamilton Pinto Jr.</p>
    <h1>How I built my personal site with AI</h1>
    ${video ? `<video controls playsinline preload="metadata" src="${video}" aria-label="Hamilton Pinto Jr. presents Lab 07"></video>` : ''}
    <p>4:56 draft · Read the large text. Follow the blue cues silently. Keep the full Breakfast Story. Skip the 60-second simulation if you need more time.</p>
    <div class="toolbar" hidden>
      <button id="smaller" aria-label="Decrease text size">A−</button><output id="size">22 px</output>
      <button id="larger" aria-label="Increase text size">A+</button>
      <button id="theme" aria-pressed="false">Dark mode</button>
      <button id="cues" aria-pressed="false">Hide cues</button>
    </div>
    <div id="script">${transcript}</div>
    <div class="cta-row">${download('recording-script.txt','Full script')} ${download('shot-list.md','Shot list')}</div>
  </div>`, 'reader.js');

  page('demo', section('1 missed call', '60-second simulation · Mercury CRM with Swyft Cadence. All records, times and calendar results are fictional. No customer messages or appointments are created.', `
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
      <p>Bring one active number. In 1 hour together, we’ll review intake fields, calendar availability and the exceptions your staff needs to approve.</p>
      <div class="cta-row"><a class="btn primary" href="https://hamiltonpinto.com/book">Book a 1-hour session ↗</a>
      <a href="${BASE}">Browse the AI labs</a></div>
    </section>`));

  page('project-files', section('Project files', 'Watch the full Breakfast Story, check your shot list and see the projects behind HamiltonPinto.com.', `
    <div class="cta-row">${download('checklist.md','Checklist','primary')} ${download('shot-list.md','Shot list')} <a class="btn ghost small" href="${base}/downloads">All downloads →</a></div>
    <section id="breakfast" class="wf-panel wf-grid">
      <video controls playsinline preload="metadata" poster="${files}/breakfast-33.jpg" src="${files}/breakfast-33.mp4" aria-label="Breakfast Episode 33 full Story">
        <track kind="captions" srclang="en" label="English" src="${files}/breakfast-33.vtt" default>
      </video>
      <div><p class="eyebrow">Full Story · 27 seconds</p><h2>Breakfast · Episode 33</h2>
      <p>Which 3 tasks take up the most time every day? Hamilton starts with email, customer follow-up and organizing information.</p></div>
    </section>
    <section class="wf-panel"><h2>Recording checklist</h2>
      <p>Use these boxes during a take. They reset on reload.</p>
      ${checklist.map(line=>`<label><input type="checkbox"> ${esc(line.slice(6))}</label>`).join('')}
    </section>
    <section id="proof"><h2>Supporting work</h2><p>These examples illustrate design decisions. They do not measure sales performance.</p>
      <div class="wf-library">${proof.map(([name,url,desc])=>`<a href="${url}" target="_blank" rel="noopener"><strong>${name} ↗</strong>${desc}</a>`).join('')}</div>
    </section>
    <section id="credits" class="wf-panel"><h2>Production credits</h2>
      <p><strong>Hamilton Pinto Jr.</strong> · Project lead, presenter and final approval</p>
      <dl>${[
        ['Specification and quality review','Gemini · specification / Muse · quality review'],
        ['Portfolio build','Codex Asta 6.3'],
        ['Personal site workflow','ChatGPT Work mode and @Sites'],
        ['Video editing','Bobby · studio editor on Otto3 with Opus 5.5'],
        ['Breakfast Episode 33 review','Sonnet 5.5'],
        ['Security review','Scout · routes Duo requests to Hamilton for approval'],
      ].map(([role,credit])=>`<div class="wf-file"><dt>${role}</dt><dd>${credit}</dd></div>`).join('')}</dl>
    </section>
    <h2>Portfolio screenshots</h2>
    <p><a href="https://github.com/hpintojr/hpintojr/pull/71">View the original pull request ↗</a></p>
    <div class="wf-gallery">${evidence.map(([file,label])=>`<figure>
      <a href="${files}/${file}" target="_blank" rel="noopener"><img loading="lazy" src="${files}/${file}" alt="Open ${label} at full size"></a>
      <figcaption>${label} ${download(file,'Save')}</figcaption></figure>`).join('')}
    </div>`));

  page('downloads', section('Downloads', 'Choose a file to save. The full script includes spoken lines. The shot list contains camera directions and page changes.', `
    ${groups.map(([name,items])=>`<section class="wf-panel"><h2>${name}</h2>
      ${items.map(([file,label])=>`<div class="wf-file"><span>${esc(label)}<small>${file} · ${Math.ceil(readFileSync(join(dir,file)).length/1024)} KB</small></span>
        ${download(file,'Download')}</div>`).join('')}
    </section>`).join('')}`));
}
