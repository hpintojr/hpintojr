/*
 * Case study data. Every number below comes from the hpintojr/hpintojr GitHub
 * history and its Vercel deployment records (checked December 3, 2026).
 */
window.CASE_STUDY = {
  status: "live",
  badge: "Case study: hamiltonpinto.com",
  peerName: "Hamilton Pinto Jr. (hamiltonpinto.com)",
  inputSource: "Hamilton's Notion notes in Pinto HQ (bio, ventures, project pages)",
  repoUrl: "https://github.com/hpintojr/hpintojr",
  repoLabel: "github.com/hpintojr/hpintojr (private)",
  liveUrl: "https://hamiltonpinto.com",
  timeLabel: "1 hr 41 min: repo created 9:21 AM PT, first production deploy 11:02 AM PT, Oct 12, 2026",
  workflow: "Notion (notes and specs) → Claude (builds) + Codex (cleanup and review), in pull requests → GitHub → Vercel",
  summary: "Hamilton's own site was built the same way this lesson teaches. His notes lived in Notion, AI agents turned them into pull requests on GitHub, and Vercel put every merge live. It went from an empty repo to a live site the same morning, and it has kept growing ever since.",
  beforeImage: "/MCX-Peer-lead-Session/case-study/before.jpg",
  beforeCaption: "Day one: the first deploy, Oct 12, 2026",
  afterImage: "/MCX-Peer-lead-Session/case-study/after.jpg",
  afterCaption: "Today: hamiltonpinto.com, Dec 3, 2026",
  takeaways: [
    "170 commits and 49 pull requests (48 merged) in 52 days, Oct 12 to Dec 3, 2026.",
    "132 production deploys on Vercel, each one triggered automatically by a push to main.",
    "78 commits carry a Claude co-author or author credit, and 3 pull requests came from Codex branches.",
    "This lesson itself is part of the same site: hamiltonpinto.com/MCX-Peer-lead-Session."
  ]
};
