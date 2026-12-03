(function () {
  "use strict";
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  /* Setup checklist with saved progress */
  var boxes = Array.prototype.slice.call(document.querySelectorAll("[data-step]"));
  var bar = document.querySelector("[data-progress-bar]");
  var text = document.querySelector("[data-progress-text]");
  var KEY = "mcx-peer-session-steps";
  var saved = {};
  try { saved = JSON.parse(store.get(KEY) || "{}") || {}; } catch (e) { saved = {}; }
  function render() {
    var done = boxes.filter(function (b) { return b.checked; }).length;
    if (bar) bar.style.width = (boxes.length ? Math.round(done / boxes.length * 100) : 0) + "%";
    if (text) text.textContent = done === boxes.length && done > 0
      ? "All " + done + " steps done. Run the First Win prompt and you are live."
      : done + " of " + boxes.length + " steps done";
  }
  boxes.forEach(function (b) {
    b.checked = !!saved[b.dataset.step];
    b.addEventListener("change", function () {
      saved[b.dataset.step] = b.checked;
      store.set(KEY, JSON.stringify(saved));
      render();
    });
  });
  render();

  /* Copy buttons */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var el = document.getElementById(btn.dataset.copy);
      if (!el) return;
      var value = el.textContent;
      function ok() {
        btn.textContent = "Copied";
        btn.classList.add("done");
        setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("done"); }, 1600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(ok, fallback);
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = value; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); ok(); } catch (e) { /* ignore */ }
        document.body.removeChild(ta);
      }
    });
  });

  /* Case study data */
  var cs = window.CASE_STUDY || {};
  var root = document.querySelector("[data-case-study]");
  if (root && cs.status === "live") {
    root.classList.add("live");
    var set = function (sel, val) { var el = root.querySelector(sel); if (el && val) el.textContent = val; };
    set("[data-case-status]", cs.badge || ("Built live " + (cs.date || "")));
    set("[data-case-summary]", cs.summary);
    set('[data-case="peer"]', cs.peerName);
    set('[data-case="input"]', cs.inputSource);
    set('[data-case="time"]', cs.timeLabel || (cs.buildMinutes ? cs.buildMinutes + " minutes" : ""));
    set('[data-case="workflow"]', cs.workflow);
    set("[data-case-before-cap]", cs.beforeCaption);
    set("[data-case-after-cap]", cs.afterCaption);
    var link = function (sel, url) {
      var el = root.querySelector(sel); if (!el || !url) return;
      el.textContent = "";
      var a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener";
      a.textContent = url.replace(/^https?:\/\//, ""); el.appendChild(a);
    };
    if (cs.repoLabel) set('[data-case="repo"]', cs.repoLabel); else link('[data-case="repo"]', cs.repoUrl);
    link('[data-case="live"]', cs.liveUrl);
    var img = function (sel, src, alt) {
      var el = root.querySelector(sel); if (!el || !src) return;
      el.textContent = "";
      var i = document.createElement("img"); i.src = src; i.alt = alt; i.loading = "lazy"; el.appendChild(i);
    };
    img("[data-case-before]", cs.beforeImage, cs.beforeCaption || "Before");
    img("[data-case-after]", cs.afterImage, cs.afterCaption || "After");
    var ul = root.querySelector("[data-case-takeaways]");
    if (ul && cs.takeaways && cs.takeaways.length) {
      cs.takeaways.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
      ul.hidden = false;
    }
  }

  /* Presentation (deck) mode */
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var nav = document.querySelector(".deck-nav");
  var count = document.querySelector("[data-deck-count]");
  var idx = 0;
  function show(i) {
    idx = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, n) { s.classList.toggle("current", n === idx); });
    if (count) count.textContent = (idx + 1) + " / " + slides.length;
    window.scrollTo(0, 0);
  }
  function deckOn() { return document.body.classList.contains("deck"); }
  function toggleDeck(force) {
    var on = typeof force === "boolean" ? force : !deckOn();
    document.body.classList.toggle("deck", on);
    if (nav) nav.hidden = !on;
    document.querySelectorAll("[data-deck-toggle][aria-pressed]").forEach(function (b) { b.setAttribute("aria-pressed", String(on)); });
    if (on) {
      var hash = location.hash ? document.querySelector(location.hash) : null;
      var start = hash ? slides.indexOf(hash.closest(".slide")) : 0;
      show(start < 0 ? 0 : start);
    } else {
      var cur = slides[idx];
      slides.forEach(function (s) { s.classList.remove("current"); });
      if (cur) cur.scrollIntoView();
    }
  }
  document.querySelectorAll("[data-deck-toggle]").forEach(function (b) { b.addEventListener("click", function () { toggleDeck(); }); });
  var prev = document.querySelector("[data-deck-prev]");
  var next = document.querySelector("[data-deck-next]");
  if (prev) prev.addEventListener("click", function () { show(idx - 1); });
  if (next) next.addEventListener("click", function () { show(idx + 1); });
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "p" || e.key === "P") { toggleDeck(); e.preventDefault(); return; }
    if (!deckOn()) return;
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { show(idx + 1); e.preventDefault(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { show(idx - 1); e.preventDefault(); }
    else if (e.key === "Home") { show(0); e.preventDefault(); }
    else if (e.key === "End") { show(slides.length - 1); e.preventDefault(); }
    else if (e.key === "Escape") { toggleDeck(false); }
  });
  if (/[?&]mode=deck\b/.test(location.search)) toggleDeck(true);
})();
