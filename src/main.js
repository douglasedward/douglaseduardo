import gsap from "gsap";
import { createWorld } from "./world.js";
import { PROJECTS, ORDER } from "./projects.js";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- clock ---------- */
const clock = $("[data-clock]");
const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Campo_Grande",
  hour: "2-digit",
  minute: "2-digit",
});
const tick = () => {
  clock.textContent = fmt.format(new Date());
};
tick();
setInterval(tick, 15000);

/* ---------- sheets ---------- */
let openSheet = null;
let world = null;
function open(id) {
  const sheet = $("#sheet-" + id);
  if (!sheet) return;
  if (openSheet && openSheet !== sheet) openSheet.classList.remove("open");
  sheet.classList.add("open");
  sheet.scrollTop = 0;
  openSheet = sheet;
  setTimeout(() => $(".sheet-close", sheet).focus({ preventScroll: true }), 50);
}
function close() {
  openSheet?.classList.remove("open");
  openSheet = null;
}
$$("[data-sheet]").forEach((b) =>
  b.addEventListener("click", () => open(b.dataset.sheet)),
);
$$(".sheet-close").forEach((b) => b.addEventListener("click", close));
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") close();
});

const projectEl = $("#sheet-project .project");
function showProject(id) {
  const p = PROJECTS[id];
  if (!p) return;
  const next = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];
  const links = p.links || (p.link ? [p.link] : []);
  projectEl.dataset.tone = id;
  projectEl.innerHTML = `
    <h2 id="project-h" class="sheet-title">${p.name}</h2>
    <p class="project-meta">${p.role}, ${p.dates}${links.map(([label, href]) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`).join("")}</p>
    <p class="sheet-lead">${p.summary}</p>
    <ul class="project-points">${p.points.map((x) => `<li>${x}</li>`).join("")}</ul>
    <p class="project-stack"><b>Stack</b> ${p.stack}</p>
    <button class="btn project-next" type="button" data-project="${next}">Next: ${PROJECTS[next].name}</button>`;
  open("project");
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-project]");
  if (b) showProject(b.dataset.project);
});

/* ---------- sound: starts with the first click, tap or key, the switch turns it off ---------- */
const sound = $(".sound");
const track = new Audio();
track.preload = "none";
track.src = "/track.m4a";
track.loop = true;
track.volume = 0;
let soundOn = false;
function setSound(on) {
  soundOn = on;
  sound.setAttribute("aria-pressed", String(on));
  $("span", sound).textContent = on ? "on" : "off";
  if (on)
    track.play().catch((e) => {
      // switching off while it loads also lands here, that one is not a failure
      if (e.name === "AbortError") return;
      console.error("track failed to play", e);
      setSound(false);
    });
  gsap.to(track, {
    volume: on ? 0.4 : 0,
    duration: on ? 1.2 : 0.4,
    ease: "none",
    overwrite: true,
    onComplete: () => !on && track.pause(),
  });
}
sound.addEventListener("click", () => setSound(!soundOn));
// browsers refuse sound before one of these; hovering and scrolling do not count
const WAKE = ["click", "touchend", "keydown"];
function wake(e) {
  const onSwitch = e.target.closest?.(".sound"); // the switch speaks for itself
  if (!onSwitch && navigator.userActivation?.isActive === false) return; // not enough yet, keep waiting
  WAKE.forEach((type) => window.removeEventListener(type, wake, true));
  if (!onSwitch) setSound(true);
}
WAKE.forEach((type) => window.addEventListener(type, wake, true));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) track.pause();
  else if (soundOn) track.play().catch(() => setSound(false));
});

/* ---------- copy email ---------- */
$$("[data-copy]").forEach((b) => {
  const label = b.textContent;
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      b.textContent = "Copied";
    } catch {
      b.textContent = b.dataset.copy;
    }
    setTimeout(() => (b.textContent = label), 1800);
  });
});

/* ---------- filters ---------- */
$$("[data-filter]").forEach((b) =>
  b.addEventListener("click", () => {
    $$("[data-filter]").forEach((x) =>
      x.setAttribute("aria-pressed", String(x === b)),
    );
    world?.setFilter(b.dataset.filter || null);
  }),
);

/* ---------- hover label that follows the pointer ---------- */
const label = $(".label");
const labelText = $(".label-text");
const lx = gsap.quickTo(label, "x", { duration: 0.35, ease: "power3" });
const ly = gsap.quickTo(label, "y", { duration: 0.35, ease: "power3" });
window.addEventListener(
  "pointermove",
  (e) => {
    lx(e.clientX + 18);
    ly(e.clientY + 18);
  },
  { passive: true },
);
function hover(def) {
  if (def) labelText.textContent = def.name;
  gsap.to(label, {
    opacity: def ? 1 : 0,
    scale: def ? 1 : 0.9,
    duration: 0.25,
    overwrite: "auto",
  });
}

/* ---------- on phones the header and the name cover the ends of the world ---------- */
const phone = window.matchMedia("(max-width: 760px)");
function covered() {
  const top = phone.matches ? $(".top").offsetHeight : 0;
  const bottom = phone.matches ? $(".intro").offsetHeight : 0;
  document.documentElement.style.setProperty("--covered-top", top + "px");
  document.documentElement.style.setProperty("--covered-bottom", bottom + "px");
  return { top, bottom };
}

/* ---------- the world, once the type is in ---------- */
const fonts = Promise.all([
  document.fonts.load('800 40px "Bricolage Grotesque"'),
  document.fonts.load('800 condensed 40px "Bricolage Grotesque"'),
  document.fonts.load('500 40px "Bricolage Grotesque"'),
]).catch(() => {});
const timeout = new Promise((r) => setTimeout(r, 2500));
// the closed eye: `open` parts the lids, `hole` is how far the site shows inside the orange
const eye = { left: -1900, right: 900, open: 14, hole: 0 };
const lens = (h) =>
  `M${eye.left} 0Q-500 ${-h} ${eye.right} 0Q-500 ${h} ${eye.left} 0Z`;
function drawEye() {
  const edge = lens(eye.open), hole = lens(eye.hole);
  $(".lids-edge").setAttribute("d", "M-6000 -6000H6000V6000H-6000Z" + edge);
  $$(".slit-glow").forEach((p) =>
    p.setAttribute("d", lens(eye.open + +p.dataset.spread) + hole),
  );
  $(".slit-light").setAttribute("d", edge + hole);
}
// the tag writes itself, at the speed of a hand: long strokes take longer
const written = gsap.timeline();
if (!reduced) {
  $$(".curtain-tag path").forEach((stroke) => {
    const { width, height } = stroke.getBBox();
    written.set(stroke, { visibility: "visible" }).from(stroke, {
      attr: { d: stroke.dataset.from },
      duration: 0.03 + Math.hypot(width, height) / 9000,
      ease: "sine.inOut",
    });
  });
  // light gathers in the slit while he writes
  written.to(
    eye,
    {
      open: 110,
      duration: written.duration(),
      ease: "sine.inOut",
      onUpdate: drawEye,
    },
    0,
  );
}

// building the world freezes the page for a moment, so the tag goes first
Promise.all([Promise.race([fonts, timeout]), written])
  .then(() => {
    world = createWorld($("#world"), {
      reduced,
      covered,
      onHover: hover,
      onOpen: (def) => {
        hover(null);
        if (def.project === "about") open("about");
        else if (def.project === "contact") open("contact");
        else showProject(def.project);
      },
    });
    if (!world) document.documentElement.classList.remove("js");
    // hold the curtain for the character, but not forever
    return Promise.race([world?.ready, new Promise((r) => setTimeout(r, 4000))]);
  })
  .then(() => {
    const curtain = $(".curtain");
    if (reduced) {
      curtain.remove();
      return;
    }
    gsap
      .timeline({ onUpdate: drawEye, onComplete: () => curtain.remove() })
      .to(eye, { open: 36, duration: 0.3, ease: "power2.inOut" }, 0.15)
      .to(
        ".curtain-tag",
        { y: -160, opacity: 0, duration: 0.4, ease: "power2.in" },
        0.35,
      )
      .to(
        eye,
        {
          left: -9000,
          right: 8000,
          open: 5600,
          duration: 1.5,
          ease: "power3.inOut",
        },
        0.45,
      )
      .to(eye, { hole: 5600, duration: 1.5, ease: "power3.inOut" }, 0.6)
      .call(() => world?.enter(), null, 0.75)
      .from(
        ".top > *, .intro > *, .filters ul, .bottom > *",
        { y: 16, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.04 },
        "-=0.35",
      );
  });
