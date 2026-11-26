const $ = id => document.getElementById(id);
function el(tag, text, parent) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (parent) parent.appendChild(node);
  return node;
}

function showCards(videos) {
  const list = document.createElement("ul");
  list.className = "latest";
  videos.forEach(v => {
    const link = el("a", "", el("li", "", list));
    link.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(v.id);
    el("h3", v.title, link);
    const img = el("img", "", link);
    img.src = v.thumb || "https://i.ytimg.com/vi/" + encodeURIComponent(v.id) + "/mqdefault.jpg";
    img.alt = "";
    if (v.date) el("p", v.date, link);
  });
  $("feed").prepend(list);
}

// Without the API: show videos typed into the archive, or else a YouTube player.
function showBackup(playlist) {
  const typed = RELEASES.filter(r => r.videoId)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
    .map(r => ({ id: r.videoId, title: r.title, date: r.date }));
  if (typed.length) return showCards(typed);
  const frame = document.createElement("iframe");
  frame.className = "player";
  frame.title = "Latest videos from Threebraincells production";
  frame.src = "https://www.youtube.com/embed/videoseries?list=" + playlist;
  frame.allow = "encrypted-media; picture-in-picture; fullscreen";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  $("feed").prepend(frame);
}

async function showLatest() {
  // "UULF" + the rest of the channel ID is YouTube's list of regular videos,
  // which leaves out live streams and Shorts. YouTube does not document it.
  const playlist = "UULF" + CHANNEL_ID.slice(2);
  if (!API_KEY) return showBackup(playlist);
  try {
    const query = new URLSearchParams({ part: "snippet,contentDetails,status",
      maxResults: "15", playlistId: playlist, key: API_KEY });
    const reply = await fetch("https://www.googleapis.com/youtube/v3/playlistItems?" + query);
    if (!reply.ok) throw new Error("YouTube replied " + reply.status);
    const videos = (await reply.json()).items
      .filter(i => i.status.privacyStatus === "public")
      .map(i => ({ id: i.contentDetails.videoId, title: i.snippet.title,
        date: (i.contentDetails.videoPublishedAt || "").slice(0, 10),
        thumb: (i.snippet.thumbnails.medium || {}).url }))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3);
    if (!videos.length) throw new Error("No public videos returned");
    showCards(videos);
  } catch (error) {
    console.warn(error);
    showBackup(playlist);
  }
}

if ($("feed") && /^UC[\w-]{22}$/.test(CHANNEL_ID)) showLatest();

if ($("members")) {
  const draw = () => {
    const q = $("member-search").value.trim().toLowerCase();
    $("members").textContent = "";
    let shown = 0;
    MEMBERS.forEach((m, i) => {
      if (![m.name, m.role, ...m.traits].join(" ").toLowerCase().includes(q)) return;
      shown++;
      const card = el("article", "", $("members"));
      el("p", "RECORD NO. " + String(i + 1).padStart(3, "0"), card).className = "record";
      el("h3", m.name, card);
      el("p", m.role, card);
      const list = el("p", "", card);
      m.traits.forEach(t => { el("span", "– " + t, list); el("br", "", list); });
    });
    $("member-status").textContent = shown ? "Showing " + shown + " of " + MEMBERS.length + " records" : "No matching records.";
  };
  $("member-count").textContent = MEMBERS.length;
  $("member-search").addEventListener("input", draw);
  draw();
}

if ($("releases")) {
  const numbered = [...RELEASES].sort((a, b) => a.date.localeCompare(b.date))
    .map((r, i) => ({ ...r, no: i + 1 }));
  const slug = s => s.toLowerCase().trim().replace(/\s+/g, "-");
  const categories = new Map(["Gameplay", "Random Things", "Editing Experiments", "Other"].map(c => [slug(c), c]));
  RELEASES.forEach(r => { if (!categories.has(slug(r.category))) categories.set(slug(r.category), r.category); });
  categories.forEach((label, key) => { el("option", label, $("release-category")).value = key; });
  const draw = () => {
    const q = $("release-search").value.trim().toLowerCase();
    const cat = $("release-category").value;
    const rows = numbered.filter(r => r.title.toLowerCase().includes(q) && (!cat || slug(r.category) === cat));
    if ($("release-order").value === "new") rows.reverse();
    $("releases").textContent = "";
    rows.forEach(r => {
      const tr = el("tr", "", $("releases"));
      el("td", String(r.no).padStart(3, "0"), tr);
      el("td", r.date, tr);
      const cell = el("td", "", tr);
      if (r.videoId) el("a", r.title, cell).href = "https://www.youtube.com/watch?v=" + encodeURIComponent(r.videoId);
      else cell.textContent = r.title;
      el("td", r.category, tr);
    });
    $("release-status").textContent = !RELEASES.length ? "No releases have been catalogued yet."
      : "Showing " + rows.length + " of " + RELEASES.length + " records";
  };
  ["release-search", "release-category", "release-order"].forEach(id => $(id).addEventListener("input", draw));
  // Links such as releases.html#gameplay pick a category.
  const fromLink = () => {
    const key = location.hash.slice(1);
    $("release-category").value = categories.has(key) ? key : "";
    draw();
  };
  window.addEventListener("hashchange", fromLink);
  $("release-category").addEventListener("change", () => {
    try { history.replaceState(null, "", "#" + ($("release-category").value || "all")); } catch (e) {}
  });
  fromLink();
}
