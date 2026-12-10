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
  projectEl.innerHTML = `
    <h2 id="project-h" class="sheet-title">${p.name}</h2>
    <p class="project-meta">${p.role} · ${p.dates}${links.length ? ` · ${links.map(([label, href]) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`).join(" · ")}` : ""}</p>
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
  if (def) labelText.textContent = def.label;
  gsap.to(label, {
    opacity: def ? 1 : 0,
    scale: def ? 1 : 0.9,
    duration: 0.25,
    overwrite: "auto",
  });
}

/* ---------- the world, once the type is in ---------- */
const fonts = Promise.all([
  document.fonts.load('800 40px "Bricolage Grotesque"'),
  document.fonts.load('500 40px "Bricolage Grotesque"'),
  document.fonts.load('500 20px "JetBrains Mono"'),
]).catch(() => {});
const timeout = new Promise((r) => setTimeout(r, 2500));
const minShow = new Promise((r) => setTimeout(r, reduced ? 0 : 700));

Promise.race([fonts, timeout])
  .then(() => {
    world = createWorld($("#world"), {
      reduced,
      onHover: hover,
      onOpen: (def) => {
        hover(null);
        if (def.project === "about") open("about");
        else if (def.project === "contact") open("contact");
        else showProject(def.project);
      },
    });
    if (!world) document.documentElement.classList.remove("js");
    return minShow;
  })
  .then(() => {
    const curtain = $(".curtain");
    if (reduced) {
      curtain.remove();
      return;
    }
    gsap
      .timeline({ onComplete: () => curtain.remove() })
      .to(".curtain-mark", {
        yPercent: -30,
        opacity: 0,
        duration: 0.5,
        ease: "power3.in",
      })
      .to(
        curtain,
        { yPercent: -100, duration: 0.9, ease: "expo.inOut" },
        "-=0.15",
      )
      .call(() => world?.enter(), null, "-=0.6")
      .from(
        ".top > *, .intro > *, .filters li, .bottom > *",
        { y: 16, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.04 },
        "-=0.35",
      );
  });
