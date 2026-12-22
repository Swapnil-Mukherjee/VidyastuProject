(() => {
  const videos = Array.isArray(window.ARCHIVE_VIDEOS) ? window.ARCHIVE_VIDEOS : [];
  const $ = (s) => document.querySelector(s);
  const list = $("#videoList"), search = $("#searchInput"), character = $("#characterFilter"), arc = $("#arcFilter"), sort = $("#sortFilter");
  let currentView = "timeline", browseMode = "storyline";

  const dateLabel = (date) => {
    const d = new Date(date + "T12:00:00");
    return Number.isNaN(d.getTime()) ? "Date unverified" : d.toLocaleDateString("en-IN", {day:"numeric",month:"short",year:"numeric"});
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const creatorOrder = ["Wemmbu", "Parrot", "FlameFrags", "Spoke"];
  const arcNames = [...new Set(videos.map(v => v.arc).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  arcNames.forEach(name => arc.add(new Option(name, name)));
  $("#videoCount").textContent = videos.length.toString().padStart(2,"0");
  $("#arcCount").textContent = arcNames.length.toString().padStart(2,"0");

  function getFiltered() {
    const q = search.value.trim().toLowerCase();
    return videos.filter(v => {
      const matchesText = !q || [v.title,v.protagonist,v.arc,v.description].some(x => String(x||"").toLowerCase().includes(q));
      return matchesText && (character.value === "all" || v.protagonist === character.value) && (arc.value === "all" || v.arc === arc.value);
    }).sort((a,b) => sort.value === "newest" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  }
  function card(v, i=0) {
    const p = String(v.protagonist || "").toLowerCase();
    const thumb = v.thumbnail ? `<img loading="lazy" src="${esc(v.thumbnail)}" alt="${esc(v.title)} thumbnail" onerror="this.parentElement.classList.add('thumb-error');this.remove();">` : `<span class="thumb-placeholder">▶</span>`;
    const link = v.url ? `<a class="video-open" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">WATCH VIDEO ↗</a>` : `<span class="video-open">LINK NOT ADDED</span>`;
    return `<article class="video-card reveal-card" style="--delay:${Math.min(i%8,7)*45}ms"><a class="video-thumb" ${v.url ? `href="${esc(v.url)}" target="_blank" rel="noopener noreferrer"` : "aria-disabled=\"true\""}>${thumb}<span class="play">▶</span></a><div class="video-info"><span class="video-tag ${p === "flamefrags" ? "flame" : esc(p)}">${esc(v.protagonist || "Unknown")}</span><h3 class="video-title">${esc(v.title)}</h3><span class="video-date">${dateLabel(v.date || "")} · ${esc(v.arc || "Unassigned")}</span>${link}</div></article>`;
  }
  function groupMarkup(groups, kind) {
    return [...groups.entries()].map(([name, entries]) => {
      const safeName = esc(name), key = String(name).toLowerCase().replace(/[^a-z0-9]+/g,"-");
      const colorClass = kind === "creator" ? key : "arc";
      return `<section class="arc-group browse-group ${kind}-group ${colorClass}-group"><button class="arc-header" aria-expanded="true"><span class="arc-marker"></span><span class="arc-title">${safeName}</span><span class="arc-count">${entries.length} ${entries.length===1?"VIDEO":"VIDEOS"}</span><span class="arc-chevron">⌄</span></button><div class="arc-content">${entries.map((v,i)=>card(v,i)).join("")}</div></section>`;
    }).join("");
  }
  function render() {
    const items = getFiltered();
    $("#resultsLabel").textContent = `Showing ${items.length} of ${videos.length} entries`;
    $("#emptyState").hidden = items.length !== 0;
    list.hidden = items.length === 0;
    if (!items.length) { list.innerHTML = ""; return; }

    if (browseMode === "protagonists") {
      const groups = new Map();
      creatorOrder.forEach(name => { const entries = items.filter(v=>v.protagonist===name); if(entries.length) groups.set(name,entries); });
      list.innerHTML = groupMarkup(groups,"creator");
    } else if (browseMode === "storyline") {
      const groups = new Map();
      items.forEach(v => { const key = v.arc || "Unassigned"; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(v); });
      list.innerHTML = groupMarkup(groups,"arc");
    } else {
      list.innerHTML = `<div class="post-feed ${currentView === "grid" ? "post-grid" : ""}">${items.map((v,i)=>card(v,i)).join("")}</div>`;
    }
    list.querySelectorAll(".arc-header").forEach(btn => btn.addEventListener("click", () => {
      const group = btn.closest(".arc-group"), collapsed = group.classList.toggle("collapsed");
      btn.setAttribute("aria-expanded", String(!collapsed));
    }));
    observeCards();
  }
  function observeCards(){
    const cards = list.querySelectorAll(".reveal-card");
    if (!("IntersectionObserver" in window)) { cards.forEach(el=>el.classList.add("is-visible")); return; }
    const observer = new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add("is-visible");observer.unobserve(entry.target);}
    }),{threshold:.08});
    cards.forEach(el=>observer.observe(el));
  }
  [search,character,arc,sort].forEach(el => el.addEventListener("input",render));
  $("#clearFilters").addEventListener("click",()=>{search.value="";character.value="all";arc.value="all";sort.value="oldest";render();});
  document.querySelectorAll(".view-button").forEach(btn=>btn.addEventListener("click",()=>{
    document.querySelectorAll(".view-button").forEach(b=>b.classList.toggle("active",b===btn));
    currentView=btn.dataset.view;render();
  }));
  document.querySelectorAll(".browse-mode").forEach(btn=>btn.addEventListener("click",()=>{
    document.querySelectorAll(".browse-mode").forEach(b=>{b.classList.toggle("active",b===btn);b.setAttribute("aria-pressed",String(b===btn));});
    browseMode=btn.dataset.mode;
    const label = browseMode === "protagonists" ? "VIDEOS BY PROTAGONIST" : browseMode === "storyline" ? "STORYLINE · ARC BY ARC" : "POSTS · CHRONOLOGICAL FEED";
    $("#browseDescription").textContent=label;
    render();
  }));
  document.querySelectorAll(".character-card").forEach(btn=>btn.addEventListener("click",()=>{
    character.value=btn.dataset.character;
    document.querySelector('[data-mode="protagonists"]').click();
    render();$("#timeline").scrollIntoView({behavior:"smooth"});
  }));
  $("#menuToggle").addEventListener("click",()=>$(".main-nav").classList.toggle("open"));
  document.querySelectorAll(".nav-link").forEach(a=>a.addEventListener("click",()=>$(".main-nav").classList.remove("open")));
  document.addEventListener("keydown",e=>{if(e.key==="/" && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){e.preventDefault();search.focus();}});
  observeCards(); render();
})();
