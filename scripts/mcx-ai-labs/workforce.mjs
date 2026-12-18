import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

function publicUrl(value) {
  if (!value || value === 'TBD') return '';
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw Error('Expected a public HTTPS URL');
  return url.href;
}


export function buildWorkforce({ lab, labPage, head, topbar, footer, BASE, esc, root, OUT }) {
  const meta = JSON.parse(readFileSync(join(root, 'portfolio_sync/lab_agent_workforce.json'), 'utf8'));
  const site = esc(publicUrl(meta.site_url));
  const video = esc(publicUrl(meta.video_url));
  const base = BASE + '/' + lab.slug;
  const files = BASE + '/files/' + lab.slug;
  const dir = join(OUT, 'files', lab.slug);
  const read = name => readFileSync(join(dir, name), 'utf8').replaceAll('\r', '').trim();
  const scenes = JSON.parse(readFileSync(new URL('./workforce-scenes.json', import.meta.url), 'utf8'));
  const poster = BASE + '/brand/labs/07.jpg';
  const theme = { stylesheet:files+'/project.css', image:poster };
  const presentation = `<section class="band" id="recording">
    <div class="wrap">
      <p class="eyebrow">Level 2 · Recording</p>
      <h2>My project walkthrough</h2>
      ${video ? `<div class="player"><video controls playsinline preload="metadata" poster="${poster}" src="${video}" aria-label="Lab 07 walkthrough"></video></div>`
        : `<div class="recording-slot"><img src="${poster}" alt="" width="640" height="640">
          <div><h3>Recording in production</h3><p>Hamilton Pinto Jr. · AI Lab 07</p></div></div>`}
      <div class="cta-row"><a class="btn primary" href="${base}/script" target="_blank" rel="noopener">Open teleprompter ↗</a>
        <a class="btn ghost" href="${files}/recording-script.txt">Read the script</a></div>
    </div>
  </section>`;
  const deliverable = `<section class="band alt" id="work"><div class="wrap">
    <p class="eyebrow">Level 3 · Deliverable</p><h2>The personal site and demo</h2>
    <div class="cards deliverables">
      <article class="card"><p class="tag">HamiltonPinto.com</p><h3>@Sites preview</h3>
        <p>A personal introduction for business owners, from a missed call to a human decision.</p>
        ${site ? `<a href="${site}">Open the @Sites preview ↗</a>` : '<span class="pending">Preview not published</span>'}</article>
      <article class="card"><p class="tag">Fictional records · 60 seconds</p><h3>Missed-call simulation</h3>
        <p>Follow a caller from intake to a proposed reply and see where the owner takes over.</p>
        <a href="${base}/demo">Open the demo →</a></article>
    </div>
  </div></section>`;
  const showcase = labPage({
    ...lab, presentation, deliverable, theme, assetBase:base,
    hero:{a:'Build Your Agent Workforce', b:'AI-Built Personal Site',poster},
    lede:'How can business owners see what I build in under a minute? I chose 1 missed call to show how voice automation, a CRM and a person work together.',
    facts:[['Project','HamiltonPinto.com'],['Tools','ChatGPT Work mode · @Sites'],['Presenter','Hamilton Pinto Jr.']],
    cta:[{href:'#recording',label:'My project walkthrough',primary:true},{href:'#work',label:'See the deliverable ↓'}],
    approach:[
      '<strong>The problem</strong>My projects span websites, CRM systems and voice agents. Visitors need a quick way to see which services could help them.',
      '<strong>My decision</strong>Lead with a familiar situation. Show how a caller’s details reach the team and why a custom quote needs a person.',
      '<strong>Research, interview and approval</strong>Check the sources, answer 1 question at a time and approve the wording before building the @Sites preview.',
      '<strong>Test and refine</strong>Check the links on desktop and mobile. Move the missed-call example below the headline, keeping booking at the close.',
    ],
    proof:[
      {group:'Build materials',items:[{href:'/prompts',label:'Prompts and interview',meta:'5 prompts + worksheet'},{href:'/project-files',label:'Project files',meta:'Breakfast Story, evidence and credits'}]},
      {group:'Presentation',items:[{href:'/script',label:'Recording script',meta:'Continuous text and screen cues'},{href:'/downloads',label:'Downloads',meta:'Scripts, files and media'}]},
    ],
    nextCard:`<a class="next" href="${BASE}#lab-08"><span class="k">Next lab →</span><span class="t">Lab 08 · Turn Data Into Decisions with Google Scripts</span><span class="dim">Coming soon</span></a>`,
  });
  writeFileSync(join(OUT,lab.slug,'index.html'),showcase);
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
  const draft = 'Hamilton Pinto Jr. · Lab 07 · Re-record script (Codex build) · 30 blocks · Read each numbered block as its own take, twice.';
  const script = scenes.map(s => s.target === 'breakfast' ? '[Breakfast Episode 33 story plays in full. Slow fade in, very slight delay gap before Hamilton starts speaking in the story. No hard cut. No placement/project card in intro.]' : s.time.split(' ')[1] + '. ' + s.say).join('\n\n');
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
    ['draft','Draft','09:00:20','A follow-up is ready for review.',
      [['Proposed text','“Thursday at 10 AM is available. Our team will review the six-unit quote before we confirm.”'],['Exception','Multi-unit contract · custom pricing'],['Message status','Held for review · nothing sent'],['Calendar','Suggested slot only · no booking']]],
    ['review','Owner review','09:00:40','The owner decides whether to quote, revise or take over.',
      [['Scope or price','Custom bids and multi-unit contracts'],['Risk or trust','Disputes, cancellations and regulated disclosures'],['Relationship','Final negotiations with key accounts'],['Decision','Owner review pending · customer has not been contacted']]],
  ];
  save('handoff.md', '# HamiltonPinto.com · Fictional missed-call simulation\n\nFictional example. No live account activity or performance measurements.\n\n' +
    handoff.map(row=>'- '+row.join(' · ')).join('\n')+'\n\n'+demo.map(([,name,time,,rows])=>'## '+time+' · '+name+'\n\n'+rows.map(row=>'- '+row.join(' — ')).join('\n')).join('\n\n'));
  const groups = [
    ['Presentation', [['recording-script.md','Full script'],['recording-script.txt','Plain text script'],['shot-list.md','Shot list'],['handoff.md','Missed-call handoff'],['checklist.md','Recording checklist']]],
    ['Research and build', [['prompts.md','Complete prompt pack'],['interview.md','Interview worksheet'],...prompts.map(p=>[p.file,p.title])]],
    ['Breakfast · Episode 33', [['breakfast-33.mp4','Full Story · 27 seconds'],['breakfast-33.vtt','English captions']]],
    ['Portfolio screenshots', evidence],
  ];
  const download = (file, label, style='ghost') => `<a class="btn small ${style}" download href="${files}/${file}">${esc(label)} ↓ ${file.split('.').pop().toUpperCase()}</a>`;
  const pages = {prompts:'Prompts', demo:'Demo', 'project-files':'Project files', script:'Recording script', downloads:'Downloads'};
  function page(key, body, js='') {
    const path = base + '/' + key;
    const title = pages[key] + ' | HamiltonPinto.com · AI Lab 07';
    const html = `${head({title, description:lab.cardSummary, path, ...theme})}
${topbar([{label:'MCX AI Labs',href:BASE},{label:'Lab 07',href:base},{label:pages[key]}])}
<main id="main" class="wrap inner-page">
  ${body}
</main>
${js ? '<script src="' + files + '/' + js + '"></script>' : ''}
${footer}`;
    mkdirSync(join(OUT, lab.slug, key), { recursive:true });
    writeFileSync(join(OUT, lab.slug, key, 'index.html'), html.replace(/[ \t]+$/gm, ''));
  }
  const section = (title, intro, body, label = 'HamiltonPinto.com · AI Lab 07') => `<div class="content">
    <p class="eyebrow">${label}</p>
    <h1>${title}</h1><p class="sub">${intro}</p>
    ${body}
  </div>`;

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
    <p class="eyebrow">Recording script · Hamilton Pinto Jr.</p>
    <h1>How I built my personal site with AI</h1>
    <p>Re-record script · 30 blocks · Read each numbered block as its own take, twice, natural pace, slight pause between blocks. Follow the blue cues silently. No placement/project card in intro. Existing fade to black at the end, no outro card.</p>
    <div class="toolbar" hidden>
      <button id="smaller" aria-label="Decrease text size">A−</button><output id="size">22 px</output>
      <button id="larger" aria-label="Increase text size">A+</button>
      <button id="theme" aria-pressed="false">Light mode</button>
      <button id="cues" aria-pressed="false">Hide cues</button>
    </div>
    <div id="script">${transcript}</div>
    <div class="cta-row">${download('recording-script.txt','Full script')} ${download('shot-list.md','Shot list')}</div>
  </div>`, 'reader.js');

  page('demo', section('HamiltonPinto.com', '<strong>Missed-call simulation · fictional records</strong><br>Mercury CRM stores the sample intake. Swyft Cadence stages a reply. No messages or bookings are sent.', `
    <details class="wf-summary"><summary>View the 3-step handoff table</summary><table class="wf-table"><thead><tr><th>Stage</th><th>Actor</th><th>Output</th></tr></thead>
      <tbody>${handoff.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')}</tbody></table></details>
    <nav class="demo-steps" aria-label="Demo steps">
      ${demo.map(([id,name],i)=>`<a href="#${id}">${i+1} · ${name}</a>`).join('')}
      <a href="#closing">4 · Close</a>
    </nav>
    ${demo.map(([id,name,time,summary,rows],i)=>`<section id="${id}" class="wf-panel demo-frame">
      <p class="eyebrow">Simulation · ${time} · 0${i+1} / 03</p><h2>${name}</h2><p>${esc(summary)}</p>
      <dl>${rows.map(([k,v])=>`<div class="wf-file"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="cta-row">
        ${i ? `<a href="#${demo[i-1][0]}">← Back</a>` : ''}
        <a class="btn primary" href="#${demo[i+1]?.[0] || 'closing'}">Next · ${demo[i+1]?.[1] || 'Closing invitation'} →</a></div>
    </section>`).join('')}
    <section id="closing" class="wf-panel demo-frame">
      <p class="eyebrow">HamiltonPinto.com · Closing invitation</p><h2>What happens when your team misses a call?</h2>
      <p>Bring one active number. In 1 hour together, we’ll review intake fields, calendar availability and the exceptions your staff needs to approve.</p>
      <div class="cta-row"><a class="btn primary" href="https://hamiltonpinto.com/book">Book a 1-hour session ↗</a>
      <a href="${base}/project-files#proof">Supporting work →</a></div>
    </section>
    <div class="cta-row">${download('handoff.md','Handoff summary')}</div>`, 'Lab 07 · Level 3 deliverable'), 'demo.js');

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
