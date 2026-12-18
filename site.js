const projects = [
  {
    name: "SpuriousCNN",
    type: "AI/ML",
    slug: "SpuriousCNN",
    image: "digits",
    highlight: "10,000 test images",
    lab: "#lab",
    action: "Try the models",
    summary:
      "Two neural networks, one handwritten digit. Change its color to see how each model makes a prediction.",
    stack: ["PyTorch", "CNNs", "Grad-CAM"],
    problem:
      "On Colored MNIST, a digit usually appears in the same color. A classifier can get most examples right by learning the color and ignoring the shape. I wanted to see exactly where that shortcut showed up.",
    build:
      "I generated a dataset with a 95% color bias, then used activation maximization and a from-scratch Grad-CAM implementation to inspect the features behind predictions.",
    result:
      "I trained a larger CNN with color jitter and a loss that rewards consistent predictions on color and grayscale views. In a fixed-seed evaluation of the published models on 10,000 recolored MNIST images, accuracy rose from 15.23% to 55.35%. You can run both models in your browser.",
  },
  {
    name: "Seller Listing Assistant",
    type: "AI/ML",
    slug: "ListingAgent",
    image: "agent",
    highlight: "18 offline tests",
    lab: "#lab-listing",
    action: "Try the rules",
    fde: true,
    summary:
      "An AI assistant that checks product details, asks sellers for missing information and hands difficult cases to a person.",
    stack: ["Python", "LangChain", "Flask", "Pydantic"],
    problem:
      "A seller can describe a product in a sentence, but a marketplace needs a consistent set of fields before it can publish a listing.",
    build:
      "The model extracts fields from prose, bullet points or JSON. It can call tools to check the listing, publish it or bring in a human. Python code checks the category rules before allowing publication, even if the seller asks the model to skip validation.",
    result:
      "Sellers can correct a missing field in the same conversation. Retrying a successful publish won’t create a duplicate listing. I wrote 18 offline unit tests using a simulated language model so I could check the workflow without calling a live API.",
  },
  {
    name: "Distributed File System",
    type: "Systems",
    slug: "Network-File-System",
    image: "network",
    highlight: "Up to 16 servers",
    summary:
      "A file system built on TCP that supports concurrent editing, streaming and replication across up to 16 storage servers.",
    stack: ["C", "POSIX threads", "Networking"],
    problem:
      "A client needs to locate a file and check permissions before reading it. Routing every byte through the service that makes those decisions would put it in the middle of every transfer.",
    build:
      "The name server indexes file paths in a trie, caches repeated lookups with an LRU policy and checks access rights. Authorized clients connect directly to the storage server for the transfer.",
    result:
      "Two clients can edit different sentences in the same document because the server locks individual sentences. The system checkpoints metadata every 30 seconds and replicates file data across storage servers.",
  },
  {
    name: "Infinium",
    demo: "https://infinium-fest.vercel.app/",
    type: "Full-stack",
    slug: "MERN",
    image: "festival",
    highlight: "3 user roles",
    fde: true,
    summary:
      "A campus platform where clubs run events and merchandise sales, and students register and check in with QR tickets.",
    stack: ["React", "Node.js", "MongoDB", "Redis"],
    problem:
      "The registration page made students wait for a confirmation email to send. Deployments without a Redis server also needed a way to keep registrations working.",
    build:
      "I built separate workflows for participants, organizers and administrators. I moved email delivery out of the registration request and made the application fall back to MongoDB when Redis is unavailable.",
    result:
      "Students can finish registering before their email arrives. Organizers can approve payments, scan QR tickets and export attendance data. I deployed the app on Vercel and Render and used Prometheus and Grafana to monitor it.",
  },
];

const $ = (selector) => document.querySelector(selector);
const buttons = [...document.querySelectorAll(".filters button")];
const dialog = $("dialog");
const arrow = '<svg aria-hidden="true"><use href="#up-right"/></svg>';
const stack = (project) =>
  '<div class="stack">' + project.stack.map((item) => "<span>" + item + "</span>").join("") + "</div>";

function openProject(project) {
  $("#details").innerHTML = `
    <div class="eyebrow">${project.type} / Project notes</div>
    <h2 id="project-name">${project.name}</h2>${stack(project)}
    <h3>The problem</h3><p>${project.problem}</p>
    <h3>Approach</h3><p>${project.build}</p>
    <h3>Outcome</h3><p>${project.result}</p>
    <div class="project-links">
      <a class="pill primary" target="_blank" rel="noopener" href="https://github.com/Akshaybunny18/${project.slug}">View on GitHub ${arrow}</a>
      ${project.demo ? `<a class="more" target="_blank" rel="noopener" href="${project.demo}">Live demo ${arrow}</a>` : ""}
      ${project.lab ? `<a class="more lab-link" href="${project.lab}">${project.action} ↓</a>` : ""}
      <button class="case-copy" type="button" aria-live="polite">Copy link</button>
    </div>`;
  const toLab = dialog.querySelector(".lab-link");
  if (toLab) toLab.onclick = () => dialog.close();
  const copy = dialog.querySelector(".case-copy");
  copy.onclick = async () => {
    const link = new URL("https://akshaybunny18.github.io/");
    link.hash = "work/" + project.slug;
    try {
      await navigator.clipboard.writeText(link.href);
      copy.textContent = "Link copied";
    } catch {
      const field = document.createElement("input");
      field.readOnly = true;
      field.setAttribute("aria-label", "Project link");
      field.value = link.href;
      copy.replaceWith(field);
      field.select();
    }
  };
  dialog.showModal();
  dialog.scrollTop = 0;
}
function followProject() {
  const current = projects.find((p) => location.hash === "#work/" + p.slug);
  if (!current) return;
  $("#work").scrollIntoView({ behavior: "instant" });
  openProject(current);
}
dialog.addEventListener("close", () => {
  if (location.hash.startsWith("#work/")) history.replaceState(null, "", "#work");
});
window.addEventListener("hashchange", followProject);
$("#dismiss").onclick = () => dialog.close();
dialog.onclick = (event) => {
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  if (
    event.target === dialog &&
    (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
  )
    dialog.close();
};

function showProjects(category) {
  $("#projects").replaceChildren();
  $("#filter-note").textContent =
    category === "FDE"
      ? "Forward deployed engineering · How I handled missing product details and slow event registrations."
      : "";
  for (const project of projects) {
    if (category === "FDE" ? !project.fde : category !== "All" && category !== project.type) continue;
    const entry = document.createElement("article");
    const card = document.createElement("button");
    card.className = "project";
    card.setAttribute("aria-label", "Read about " + project.name);
    card.setAttribute("aria-describedby", project.image + "-summary");
    card.setAttribute("aria-haspopup", "dialog");
    card.innerHTML = `
      <span class="cover"><img src="assets/${project.image}.svg" loading="lazy" alt=""></span>
      <span class="work-id"><span>${project.type}</span><span>${project.highlight}</span></span>
      <div class="card-title"><h3>${project.name}</h3>${arrow}</div>
      <p id="${project.image}-summary">${project.summary}</p>${stack(project)}`;
    card.onclick = () => openProject(project);
    const resources = document.createElement("div");
    resources.className = "resources";
    resources.innerHTML = `
      <a href="https://github.com/Akshaybunny18/${project.slug}" aria-label="${project.name} on GitHub" target="_blank" rel="noopener"><svg><use href="#github"/></svg>Source</a>
      ${project.demo ? `<a target="_blank" rel="noopener" href="${project.demo}">Live demo ${arrow}</a>` : ""}
      ${project.lab ? `<a href="${project.lab}">${project.action} <svg><use href="#down"/></svg></a>` : ""}`;
    entry.append(card, resources);
    $("#projects").append(entry);
  }
}
for (const button of buttons)
  button.onclick = () => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    showProjects(button.textContent);
  };
showProjects("All");
followProject();

const root = document.documentElement;
const theme = $("#theme");
theme.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
theme.onclick = () => {
  const dark = root.dataset.theme !== "dark";
  root.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", String(dark));
  try {
    localStorage.theme = root.dataset.theme;
  } catch {}
};

const nav = $("#nav");
const menu = $("#menu");
function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.onclick = () => setMenu(!nav.classList.contains("open"));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
const links = [...nav.querySelectorAll("a")];
function markSection() {
  const current =
    window.scrollY + innerHeight >= root.scrollHeight - 4
      ? links.at(-1)
      : links.filter((a) => $(a.hash).getBoundingClientRect().top <= innerHeight * 0.36).at(-1);
  for (const a of links) {
    if (a === current) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", markSection, { passive: true });
window.addEventListener("resize", markSection);
markSection();

let copied;
$("#copy").onclick = async () => {
  const message = $(".contact-line span");
  const link = $(".contact-line a");
  try {
    await navigator.clipboard.writeText(link.textContent);
    message.textContent = "Copied!";
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(link);
    message.textContent = "Email selected. Use Copy to save it.";
  }
  clearTimeout(copied);
  copied = setTimeout(() => (message.textContent = ""), 2500);
};
const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});
const tick = () => ($("time").textContent = clock.format(new Date()));
tick();
setInterval(tick, 10000);
$("#year").textContent = new Date().getFullYear();
