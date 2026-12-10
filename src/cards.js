/*
  The work that floats around him. Each card is drawn on a canvas from the real résumé:
  the chats, panels, logs, tickets and numbers of each job.
  Sample details (store name, prices, poll options, viewer counts) are marked "sample" in the report.
*/

const SANS = '"Bricolage Grotesque", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const f = (w, s, fam = SANS) => `${w} ${s}px ${fam}`;

function box(g, x, y, w, h, r, fill) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
}
function text(g, t, x, y, font, color, align = "left") {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillText(t, x, y);
}
function wrap(g, t, x, y, maxW, lh, font, color) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = "left";
  let line = "";
  for (const word of t.split(" ")) {
    const test = line ? line + " " + word : word;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y);
      y += lh;
      line = word;
    } else line = test;
  }
  g.fillText(line, x, y);
  return y + lh;
}
function bubble(
  g,
  t,
  side,
  y,
  W,
  { bg, fg, font = f(500, 30), pad = 22, maxW = W * 0.68 } = {},
) {
  g.font = font;
  const w = Math.min(maxW, g.measureText(t).width + pad * 2);
  const x = side === "r" ? W - 28 - w : 28;
  box(g, x, y, w, 66, 20, bg);
  text(g, t, x + pad, y + 44, font, fg);
  return y + 82;
}

/* ---------- ZeroFila ---------- */
function zfChat(g, W, H) {
  g.fillStyle = "#0d1418";
  g.fillRect(0, 0, W, H);
  box(g, 0, 0, W, 132, 0, "#18252c");
  g.beginPath();
  g.arc(70, 72, 34, 0, Math.PI * 2);
  g.fillStyle = "#2fbf71";
  g.fill();
  text(g, "E", 70, 86, f(700, 36), "#0d1418", "center");
  text(g, "Empório da Vila", 122, 66, f(600, 32), "#f2f2f2");
  text(g, "online", 122, 102, f(400, 24), "#8fa3ad");
  const me = { bg: "#11523f", fg: "#e9f5ee" },
    bot = { bg: "#1d2b33", fg: "#e9eef0" };
  let y = 172;
  y = bubble(g, "Hi!", "r", y, W, me);
  y = bubble(g, "8 Zomo charcoal", "r", y, W, me);
  y = bubble(g, "and 2 Cokes", "r", y, W, me);
  box(g, W - 28 - 330, y, 330, 76, 20, me.bg);
  g.beginPath();
  g.moveTo(W - 330, y + 22);
  g.lineTo(W - 330, y + 54);
  g.lineTo(W - 304, y + 38);
  g.fillStyle = "#e9f5ee";
  g.fill();
  for (let i = 0; i < 22; i++) {
    const h = 8 + Math.abs(Math.sin(i * 1.7)) * 30;
    box(g, W - 290 + i * 10, y + 38 - h / 2, 5, h, 2, "#9fd8bd");
  }
  text(g, "0:04", W - 60, y + 48, f(500, 22), "#9fd8bd", "right");
  y += 96;
  y = bubble(g, "Single coals or 1 kg bags?", "l", y, W, {
    ...bot,
    maxW: W * 0.8,
  });
  y = bubble(g, "single, please", "r", y, W, me);
  box(g, 28, y, W * 0.8, 132, 20, bot.bg);
  text(g, "8 single coals, 2 Cokes", 50, y + 46, f(500, 28), bot.fg);
  text(g, "Delivery · R$ 28,40", 50, y + 84, f(500, 28), bot.fg);
  text(g, "Confirm?", 50, y + 118, f(700, 28), "#7fe0a9");
  y += 150;
  bubble(g, "Yes", "r", y, W, me);
  box(g, 20, H - 92, W - 40, 68, 34, "#18252c");
  text(g, "Message", 56, H - 48, f(400, 26), "#7a8b93");
}

function zf45(g, W, H) {
  g.fillStyle = "#ff3b1f";
  g.fillRect(0, 0, W, H);
  text(g, "45×", 40, 560, f(800, 470), "#fff8f2");
  wrap(
    g,
    "The overcharge the size guard now stops.",
    48,
    700,
    W - 96,
    64,
    f(600, 54),
    "#1a0a06",
  );
  wrap(
    g,
    '"8 Zomo charcoal" once became eight 1 kg bags instead of eight single coals. Found reading production traces.',
    48,
    880,
    W - 96,
    38,
    f(400, 28),
    "#3a120a",
  );
}

function zfPanel(g, W, H) {
  g.fillStyle = "#f5f3ee";
  g.fillRect(0, 0, W, H);
  box(g, 0, 0, W, 76, 0, "#111");
  text(g, "Empório da Vila · Orders", 32, 50, f(600, 28), "#fff");
  box(g, W - 210, 20, 180, 38, 19, "#2fbf71");
  text(g, "Bot is on", W - 120, 46, f(600, 20), "#0b2a19", "center");
  const cols = [
    ["New", 2, "#ff3b1f"],
    ["Preparing", 1, "#f4b400"],
    ["On the way", 1, "#2fbf71"],
  ];
  const cw = (W - 32 * 4) / 3;
  cols.forEach(([name, n, c], i) => {
    const x = 32 + i * (cw + 32);
    text(g, name, x, 126, f(700, 26), "#111");
    text(g, String(n), x + cw, 126, f(600, 24), "#888", "right");
    for (let k = 0; k < n; k++) {
      const y = 150 + k * 200;
      box(g, x, y, cw, 180, 14, "#fff");
      box(g, x, y, 8, 180, 4, c);
      const id = ["#1042", "#1043", "#1039", "#1036"][i * 2 + k] || "#1030";
      text(g, id, x + 28, y + 46, f(700, 28), "#111");
      text(
        g,
        [
          "8 single coals, 2 Cokes",
          "1 kg charcoal bag",
          "3 Cokes, ice",
          "2 kg charcoal",
        ][i + k] || "",
        x + 28,
        y + 88,
        f(400, 21),
        "#444",
      );
      text(
        g,
        ["R$ 28,40", "R$ 36,00", "R$ 39,00", "R$ 72,00"][i + k] || "",
        x + 28,
        y + 140,
        f(600, 24),
        "#111",
      );
    }
  });
  box(g, 32, H - 90, 250, 56, 28, "#111");
  text(g, "Take over chat", 157, H - 54, f(600, 22), "#fff", "center");
  text(g, "Live over SSE", W - 32, H - 54, f(500, 22), "#666", "right");
}

function zfInbox(g, W, H) {
  g.fillStyle = "#121212";
  g.fillRect(0, 0, W, H);
  for (const [i, c] of ["#ff5f56", "#ffbd2e", "#27c93f"].entries()) {
    g.beginPath();
    g.arc(34 + i * 28, 32, 9, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  }
  text(g, "worker · inbox", W / 2, 40, f(500, 20, MONO), "#777", "center");
  const L = [
    ["POST /webhook", "200  inbox#5101 saved", "#7fe0a9"],
    ["POST /webhook", "200  inbox#5102 saved", "#7fe0a9"],
    ["POST /webhook", "200  inbox#5103 saved (audio)", "#7fe0a9"],
    ["lease", "customer 5567 → worker-2", "#d8d8d8"],
    ["debounce", "2000ms · 3 messages, 1 turn", "#d8d8d8"],
    ["transcribe", '"make it delivery, please"', "#d8d8d8"],
    ["agent", "add_item ×2 · ask_size", "#9ecbff"],
    ["guard", "unit prices 45× apart → ask", "#ffbd2e"],
    ["outbox#880", "sent · attempt 1", "#7fe0a9"],
    ["checkout", "order #1042 · confirmed by customer", "#7fe0a9"],
  ];
  L.forEach(([a, b, c], i) => {
    const y = 104 + i * 50;
    text(g, a, 36, y, f(500, 24, MONO), "#8a8a8a");
    text(g, b, 300, y, f(500, 24, MONO), c);
  });
}

function zf1in5(g, W, H) {
  g.fillStyle = "#f1ece2";
  g.fillRect(0, 0, W, H);
  text(g, "1 in 5", 50, 520, f(800, 330), "#111");
  wrap(
    g,
    "reminded carts became orders",
    56,
    640,
    W - 112,
    70,
    f(600, 62),
    "#111",
  );
  wrap(
    g,
    "One message, sent inside WhatsApp’s 24-hour window, when a customer leaves a cart unconfirmed.",
    56,
    840,
    W - 200,
    44,
    f(400, 32),
    "#555",
  );
}

/* ---------- Solaris Neuro ---------- */
function ecoAssistant(g, W, H) {
  g.fillStyle = "#e6eef2";
  g.fillRect(0, 0, W, H);
  text(g, "Clinic assistant", 44, 80, f(700, 38), "#0f1c26");
  text(g, "Every tool call logged for audit", 44, 120, f(400, 24), "#516572");
  box(g, W - 44 - 560, 170, 560, 120, 24, "#0f1c26");
  wrap(
    g,
    "How is this patient doing on manding?",
    W - 44 - 530,
    222,
    500,
    40,
    f(500, 32),
    "#fff",
  );
  box(g, 44, 320, W - 88, 470, 24, "#fff");
  wrap(
    g,
    "Independent mands went up across the last six sessions.",
    74,
    380,
    W - 160,
    42,
    f(500, 32),
    "#0f1c26",
  );
  const pts = [3, 4, 4, 6, 7, 8];
  g.beginPath();
  pts.forEach((p, i) => {
    const x = 90 + i * ((W - 200) / 5),
      y = 720 - p * 32;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  });
  g.strokeStyle = "#1f7a8c";
  g.lineWidth = 6;
  g.stroke();
  pts.forEach((p, i) => {
    const x = 90 + i * ((W - 200) / 5),
      y = 720 - p * 32;
    g.beginPath();
    g.arc(x, y, 10, 0, Math.PI * 2);
    g.fillStyle = "#1f7a8c";
    g.fill();
  });
  text(g, "sample data", W - 74, 770, f(400, 20), "#8aa0ad", "right");
  box(g, 44, 830, 360, 70, 35, "#1f7a8c");
  text(g, "Draft plan update", 224, 875, f(600, 26), "#fff", "center");
  text(g, "via MCP · row-level security", 44, 960, f(400, 24), "#516572");
}

function ecoSearch(g, W, H) {
  g.fillStyle = "#fbfbf9";
  g.fillRect(0, 0, W, H);
  text(g, "Search 30,412 session records", 40, 66, f(700, 32), "#0f1c26");
  box(g, 40, 96, W - 80, 70, 14, "#eef2f4");
  text(g, "prompt fading during manding", 72, 142, f(400, 28), "#0f1c26");
  const chips = ["Patient: L.M.", "Program: Manding", "Last 90 days"];
  let x = 40;
  chips.forEach((c) => {
    g.font = f(500, 22);
    const w = g.measureText(c).width + 36;
    box(g, x, 188, w, 44, 22, "#0f1c26");
    text(g, c, x + 18, 218, f(500, 22), "#fff");
    x += w + 12;
  });
  [
    ["Session 30,118 · notes", 0.92],
    ["Protocol: errorless teaching", 0.81],
    ["Session 29,874 · notes", 0.77],
  ].forEach(([t, s], i) => {
    const y = 262 + i * 112;
    box(g, 40, y, W - 80, 96, 14, "#fff");
    text(g, t, 68, y + 44, f(600, 26), "#0f1c26");
    text(g, "pgvector + full-text", 68, y + 78, f(400, 20), "#6b7f8b");
    box(g, W - 300, y + 38, 200, 14, 7, "#e4ebef");
    box(g, W - 300, y + 38, 200 * s, 14, 7, "#1f7a8c");
    text(g, s.toFixed(2), W - 72, y + 54, f(600, 22), "#0f1c26", "right");
  });
}

/* ---------- PassagensBR ---------- */
function pbrTicket(g, W, H) {
  g.fillStyle = "#f4c430";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#efe9da";
  g.globalCompositeOperation = "destination-out";
  g.beginPath();
  g.arc(W * 0.7, 0, 26, 0, Math.PI * 2);
  g.arc(W * 0.7, H, 26, 0, Math.PI * 2);
  g.fill();
  for (let y = 40; y < H - 20; y += 26) {
    g.beginPath();
    g.arc(W * 0.7, y, 5, 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
  text(g, "PassagensBR", 40, 62, f(700, 28), "#111");
  text(g, "CAMPO GRANDE", 40, 170, f(800, 64), "#111");
  text(g, "→ SÃO PAULO", 40, 244, f(800, 64), "#111");
  text(
    g,
    "Seat 12 · Departs 22:30 · Platform 7",
    40,
    320,
    f(500, 26),
    "#3d3204",
  );
  text(
    g,
    "Sent by a BullMQ worker, with retries",
    40,
    H - 50,
    f(400, 22),
    "#3d3204",
  );
  for (let i = 0; i < 34; i++) {
    const w = [3, 6, 2, 8, 4][i % 5];
    g.fillStyle = "#111";
    g.fillRect(W * 0.76 + i * 6.6, 90, w * 0.7, H - 190);
  }
  text(g, "SEAT 12", W * 0.85, H - 50, f(800, 30), "#111", "center");
}

function pbrFuzzy(g, W, H) {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);
  text(g, "Where to?", 60, 120, f(700, 56), "#111");
  box(g, 60, 170, W - 120, 104, 20, "#f2f2f2");
  text(g, "florianopolis", 100, 238, f(500, 44), "#111");
  g.fillStyle = "#ff3b1f";
  g.fillRect(100 + g.measureText("florianopolis").width + 6, 196, 4, 54);
  box(g, 60, 300, W - 120, 380, 20, "#111");
  [
    ["Florianópolis (SC)", "Rodoviária Rita Maria", "0.86"],
    ["Florianópolis (SC)", "All stops", "0.86"],
    ["Floriano (PI)", "Rodoviária", "0.52"],
  ].forEach(([a, b, s], i) => {
    const y = 300 + i * 126;
    if (i === 0) box(g, 72, y + 12, W - 144, 104, 14, "#2a2a2a");
    text(g, a, 100, y + 62, f(600, 36), "#fff");
    text(g, b, 100, y + 98, f(400, 24), "#aaa");
    text(
      g,
      s,
      W - 100,
      y + 74,
      f(500, 26, MONO),
      i < 2 ? "#7fe0a9" : "#777",
      "right",
    );
  });
  wrap(
    g,
    "pg_trgm and unaccent: typos and missing accents still find the right stop.",
    60,
    790,
    W - 120,
    46,
    f(500, 34),
    "#111",
  );
}

function pbrP95(g, W, H) {
  g.fillStyle = "#10243a";
  g.fillRect(0, 0, W, H);
  text(g, "p95 search", 50, 90, f(600, 40), "#cfd9e3");
  const base = 760;
  box(g, 90, base - 520, 240, 520, 8, "#3b5068");
  box(g, 470, base - 87, 240, 87, 8, "#f4c430");
  text(g, "3s", 210, base - 540, f(800, 64), "#cfd9e3", "center");
  text(g, "500ms", 590, base - 110, f(800, 64), "#f4c430", "center");
  text(g, "before", 210, base + 50, f(500, 28), "#8ea2b6", "center");
  text(g, "after", 590, base + 50, f(500, 28), "#8ea2b6", "center");
  wrap(
    g,
    "30+ bus companies asked in parallel, each with its own timeout, cached in Redis by route and date.",
    50,
    900,
    W - 100,
    38,
    f(400, 28),
    "#cfd9e3",
  );
}

/* ---------- Solo Propaganda ---------- */
function soloPoll(g, W, H) {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);
  g.beginPath();
  g.arc(80, 90, 36, 0, Math.PI * 2);
  g.fillStyle = "#ffcc00";
  g.fill();
  text(g, "Training team", 134, 84, f(700, 30), "#111");
  text(g, "Poll · 2h", 134, 118, f(400, 24), "#777");
  wrap(
    g,
    "Which module should we record next?",
    50,
    200,
    W - 100,
    52,
    f(700, 44),
    "#111",
  );
  [
    ["Food safety", 0.52],
    ["Customer service", 0.31],
    ["Leading a shift", 0.17],
  ].forEach(([t, p], i) => {
    const y = 320 + i * 130;
    box(g, 50, y, W - 100, 100, 18, "#f1f1f1");
    box(g, 50, y, (W - 100) * p, 100, 18, i === 0 ? "#ffcc00" : "#e2e2e2");
    text(g, t, 80, y + 62, f(600, 32), "#111");
    text(
      g,
      Math.round(p * 100) + "%",
      W - 80,
      y + 62,
      f(700, 32),
      "#111",
      "right",
    );
  });
  text(g, "1,204 votes · updating live", 50, 760, f(500, 28), "#555");
  box(g, 50, 800, 300, 64, 32, "#111");
  text(g, "You voted", 200, 842, f(600, 26), "#fff", "center");
  wrap(
    g,
    "WebSockets for everyone on the post. Counts in Redis. One vote per person, by a unique index.",
    50,
    930,
    W - 100,
    34,
    f(400, 26),
    "#555",
  );
}

/* ---------- open source ---------- */
function ossRtmp(g, W, H) {
  g.fillStyle = "#0e0e10";
  g.fillRect(0, 0, W, H);
  text(g, "node-rtmp-hls", 36, 50, f(700, 26, MONO), "#f4f4f4");
  const L = [
    ["$ node src/index.ts", "#f4f4f4"],
    ["rtmp   listening on :1935", "#8a8a8a"],
    ["conn   handshake ok  c0c1 → s0s1s2", "#7fe0a9"],
    ["chunk  csid=4 fmt=0 len=4096", "#d8d8d8"],
    ["amf0   onMetaData 1920x1080 30fps", "#9ecbff"],
    ["frames queue 12/64 (bounded)", "#d8d8d8"],
    ["hls    segment 00042.ts  2.0s", "#7fe0a9"],
    ["hls    playlist.m3u8 updated", "#7fe0a9"],
  ];
  L.forEach(([t, c], i) => text(g, t, 36, 120 + i * 60, f(500, 26, MONO), c));
}

function ossReal(g, W, H) {
  g.fillStyle = "#16181d";
  g.fillRect(0, 0, W, H);
  text(g, "real-estate / application.ts", 44, 66, f(600, 26, MONO), "#8a8f98");
  const lines = [
    [
      ["export ", "#ff7b72"],
      ["async ", "#ff7b72"],
      ["function ", "#ff7b72"],
      ["createApplication", "#d2a8ff"],
      ["(", "#c9d1d9"],
      ["req", "#ffa657"],
      [": Request", "#79c0ff"],
      [", ", "#c9d1d9"],
      ["res", "#ffa657"],
      [": Response", "#79c0ff"],
      [") {", "#c9d1d9"],
    ],
    [
      ["  const ", "#ff7b72"],
      ["property", "#ffa657"],
      [" = await ", "#c9d1d9"],
      ["findProperty", "#d2a8ff"],
      ["(ctx, req.params.id);", "#c9d1d9"],
    ],
    [
      ["  if ", "#ff7b72"],
      ["(!property) {", "#c9d1d9"],
    ],
    [
      ["    res.status", "#79c0ff"],
      ["(404).send(", "#c9d1d9"],
      ['"Property not found"', "#a5d6ff"],
      [");", "#c9d1d9"],
    ],
    [
      ["    return", "#ff7b72"],
      [";", "#c9d1d9"],
    ],
    [["  }", "#c9d1d9"]],
    [
      ["  const ", "#ff7b72"],
      ["application", "#ffa657"],
      [" = await ", "#c9d1d9"],
      ["applicationService.create", "#d2a8ff"],
      ["({", "#c9d1d9"],
    ],
    [
      ["    propertyId", "#79c0ff"],
      [": property.id,", "#c9d1d9"],
    ],
    [
      ["    applicantId", "#79c0ff"],
      [": req.user.id,", "#c9d1d9"],
    ],
    [["  });", "#c9d1d9"]],
    [
      ["  return ", "#ff7b72"],
      ["res.status", "#79c0ff"],
      ["(201).json", "#d2a8ff"],
      ["(application);", "#c9d1d9"],
    ],
    [["}", "#c9d1d9"]],
  ];
  lines.forEach((parts, i) => {
    let x = 44;
    const y = 150 + i * 58;
    g.font = f(500, 30, MONO);
    parts.forEach(([t, c]) => {
      g.fillStyle = c;
      g.textAlign = "left";
      g.fillText(t, x, y);
      x += g.measureText(t).width;
    });
  });
}

function ossTv(g, W, H) {
  g.fillStyle = "#0b0b0c";
  g.fillRect(0, 0, W, H);
  box(g, 24, 24, W * 0.66, H - 48, 14, "#1c1c22");
  g.beginPath();
  g.arc(24 + W * 0.33, H / 2 - 10, 60, 0, Math.PI * 2);
  g.fillStyle = "rgba(255,255,255,0.12)";
  g.fill();
  g.beginPath();
  g.moveTo(24 + W * 0.33 - 18, H / 2 - 42);
  g.lineTo(24 + W * 0.33 - 18, H / 2 + 22);
  g.lineTo(24 + W * 0.33 + 32, H / 2 - 10);
  g.fillStyle = "#fff";
  g.fill();
  box(g, 48, 48, 96, 40, 8, "#ff3b1f");
  text(g, "LIVE", 96, 77, f(700, 24), "#fff", "center");
  text(g, "dougtv", 48, H - 60, f(700, 34), "#fff");
  text(g, "1080p · 720p · 480p", 48, H - 92, f(500, 22), "#aaa");
  const cx = 24 + W * 0.66 + 24;
  text(g, "Chat", cx, 66, f(700, 26), "#fff");
  [
    ["ana", "that ladder is smooth"],
    ["rafa", "latency?"],
    ["dev_lu", "fan-out holding up"],
    ["mari", "gg"],
  ].forEach(([u, m], i) => {
    const y = 120 + i * 92;
    text(g, u, cx, y, f(700, 22), "#ff8a75");
    wrap(g, m, cx, y + 32, W - cx - 24, 28, f(400, 22), "#ddd");
  });
}

/* ---------- him ---------- */
function aboutCard(g, W, H) {
  g.fillStyle = "#111";
  g.fillRect(0, 0, W, H);
  text(g, "Since", 48, 120, f(500, 44), "#999");
  text(g, "2020", 40, 400, f(800, 300), "#f4f1ea");
  wrap(
    g,
    "Shipping production software, from the first version to launch.",
    48,
    520,
    W - 96,
    56,
    f(600, 46),
    "#f4f1ea",
  );
  wrap(
    g,
    "TypeScript · Node.js · PostgreSQL · LLM agents · React when the product needs a face",
    48,
    820,
    W - 96,
    40,
    f(400, 30),
    "#999",
  );
}

function contactCard(g, W, H) {
  g.fillStyle = "#ff3b1f";
  g.fillRect(0, 0, W, H);
  wrap(g, "Building something?", 48, 140, W - 96, 92, f(800, 88), "#fff8f2");
  wrap(
    g,
    "Let’s make it reliable.",
    48,
    560,
    W - 96,
    60,
    f(600, 52),
    "#1a0a06",
  );
  text(g, "devdouglaseduardo", 48, 860, f(700, 44), "#fff8f2");
  text(g, "@gmail.com", 48, 912, f(700, 44), "#fff8f2");
  text(g, "Remote from Brazil, UTC−4", 48, 980, f(400, 28), "#3a120a");
}

export const CARDS = [
  {
    id: "zf-chat",
    project: "zerofila",
    label: "ZeroFila · the order chat",
    w: 576,
    h: 1024,
    draw: zfChat,
  },
  {
    id: "eco-assistant",
    project: "solaris",
    label: "Solaris Neuro · clinic assistant",
    w: 820,
    h: 1024,
    draw: ecoAssistant,
  },
  {
    id: "pbr-ticket",
    project: "passagensbr",
    label: "PassagensBR · the ticket",
    w: 1024,
    h: 512,
    draw: pbrTicket,
  },
  {
    id: "zf-45",
    project: "zerofila",
    label: "ZeroFila · the size guard",
    w: 820,
    h: 1024,
    draw: zf45,
  },
  {
    id: "oss-rtmp",
    project: "oss",
    label: "node-rtmp-hls",
    w: 1024,
    h: 640,
    draw: ossRtmp,
  },
  {
    id: "solo-poll",
    project: "solo",
    label: "Solo Propaganda · live polls",
    w: 820,
    h: 1024,
    draw: soloPoll,
  },
  {
    id: "zf-panel",
    project: "zerofila",
    label: "ZeroFila · store panel",
    w: 1024,
    h: 640,
    draw: zfPanel,
  },
  {
    id: "about",
    project: "about",
    label: "About Douglas",
    w: 820,
    h: 1024,
    draw: aboutCard,
  },
  {
    id: "pbr-fuzzy",
    project: "passagensbr",
    label: "PassagensBR · fuzzy search",
    w: 1024,
    h: 1024,
    draw: pbrFuzzy,
  },
  {
    id: "eco-search",
    project: "solaris",
    label: "Solaris Neuro · session search",
    w: 1024,
    h: 640,
    draw: ecoSearch,
  },
  {
    id: "zf-inbox",
    project: "zerofila",
    label: "ZeroFila · the inbox",
    w: 1024,
    h: 640,
    draw: zfInbox,
  },
  {
    id: "oss-real",
    project: "oss",
    label: "real-estate",
    w: 1024,
    h: 1024,
    draw: ossReal,
  },
  {
    id: "pbr-p95",
    project: "passagensbr",
    label: "PassagensBR · p95",
    w: 820,
    h: 1024,
    draw: pbrP95,
  },
  {
    id: "contact",
    project: "contact",
    label: "Get in touch",
    w: 820,
    h: 1024,
    draw: contactCard,
  },
  {
    id: "zf-1in5",
    project: "zerofila",
    label: "ZeroFila · cart reminders",
    w: 1024,
    h: 1024,
    draw: zf1in5,
  },
  {
    id: "oss-tv",
    project: "oss",
    label: "dougtv",
    w: 1024,
    h: 640,
    draw: ossTv,
  },
];

export function drawCard(card) {
  const c = document.createElement("canvas");
  c.width = card.w;
  c.height = card.h;
  const g = c.getContext("2d");
  card.draw(g, card.w, card.h);
  return c;
}
