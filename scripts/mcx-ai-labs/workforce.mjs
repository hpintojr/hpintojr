import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const script = [
  [
    "The problem (0:00–0:45)",
    "Hi, I'm Hamilton. Here's my problem: I build a lot — AI labs, agent tools, client systems — but it's spread across too many places. When a business owner looks me up, they can't quickly see what I do or why it matters to them. So for this lab I used AI to turn all of that into one clear page."
  ],
  [
    "How I used AI (0:45–2:30)",
    "First, I gave ChatGPT a link to my portfolio and asked it to research me. It pulled together who I am and what I build, and it flagged what it wasn't sure about. Then I had it interview me, one question at a time: who's my audience, what problem do I solve, what's my lead project. That made me get specific. Before it built anything, I read the full draft and approved it. Then @Sites built the page. I checked it on my phone, clicked every link, and asked for one change: put Sulus Assist right under the headline with a 'Try it' button."
  ],
  [
    "The result (2:30–3:30)",
    "Here's the finished site. The top tells you in one line what I do. Next is my lead project, SulusAssist: walk away and your agent keeps working, on its own computer, remembering the job and waiting for your approval. You teach it once, it writes the steps as a skill, and you group agents as a team that shares notes. That is the workforce idea from Parth's session in one line: separate agents by goal, keep one human approval source. Below that are a few earlier projects as proof, how I work — with a human approving every key step — and a simple way to reach me."
  ],
  [
    "What's next (3:30–4:00)",
    "What I'm aiming for is simple: a business owner lands here and, in under a minute, knows whether I can help them. Next, I'll test it with a few real prospects and keep tightening it. Thanks for watching."
  ]
];

function publicUrl(value) {
  if (!value || value === 'TBD') return '';
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw Error('Expected a public HTTPS URL');
  return url.href;
}

export function workforcePage({ lab, head, topbar, footer, BASE, esc, root }) {
  const meta = JSON.parse(readFileSync(join(root, 'portfolio_sync/lab_agent_workforce.json'), 'utf8'));
  const site = esc(publicUrl(meta.site_url));
  const video = esc(publicUrl(meta.video_url));
  const files = BASE + '/files/' + lab.slug;
  const steps = ['Research', 'Interview', 'Approve', '@Sites build', 'Mobile & link check', 'One change'];
  return `${head({ title: lab.title + ' | Hamilton Pinto Jr.', description: lab.cardSummary, path: BASE + '/' + lab.slug })}
${topbar([{label:'MCX AI Labs', href:BASE}, {label:'Lab 07'}])}
<main id="main" class="workforce">
  <section class="wf-cover">
    <div class="wrap wf-grid">
      <div>
        <p class="eyebrow">Lab 07 &nbsp; / &nbsp; MasterClass Executive</p>
        <h1>Build Your Agent Workforce<br><span>AI-Built Personal Site</span></h1>
        <p class="lede">Can a business owner understand what I build in under a minute? This case study follows the decisions behind a one-page introduction to my work.</p>
        <div class="cta-row">
          ${site ? `<a class="btn primary" href="${site}">Visit the personal site &rarr;</a>` : '<a class="btn primary" href="#process">Explore the process &darr;</a>'}
          <a class="btn ghost" href="#script">Teleprompter</a>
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
  <section class="band" id="script"><div class="wrap">
    <p class="eyebrow">Recording draft &middot; Target 4 minutes</p>
    <h2>Teleprompter</h2>
    <p class="sub">Confirm each step against the footage before recording. The timings are guides.</p>
    <div class="wf-controls" hidden>
      <button type="button" class="btn primary small">Start scrolling</button>
      <label>Speed <input type="range" min="1" max="5" value="3"></label>
      <button type="button" class="btn ghost small">Reset</button>
    </div>
    <div class="wf-reader" role="region" aria-label="Recording script" tabindex="0">
      ${script.map(([cue,line])=>`<h3>${esc(cue)}</h3><p>${esc(line)}</p>`).join('\n      ')}
    </div>
  </div></section>
  <section class="band alt"><div class="wrap">
    <p class="eyebrow">Downloads</p><h2>Use the lab materials</h2>
    <div class="cta-row"><a class="btn primary" download href="${files}/prompts.md">Prompt pack ↓ MD</a>
      <a class="btn ghost" download href="${files}/checklist.md">One-page checklist ↓ MD</a></div>
  </div></section>
</main>
<script src="${files}/reader.js"></script>
${footer}`;
}
