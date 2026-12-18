const projects = [
  {
    name: "SpuriousCNN",
    type: "AI/ML",
    slug: "SpuriousCNN",
    image: "digits",
    summary:
      "How I traced a CNN’s reliance on color and raised accuracy on unfamiliar digit colors from 11.2% to 95.3%.",
    stack: ["Python", "CNNs", "Grad-CAM"],
    problem:
      "On Colored MNIST, a digit usually appears in the same color. A classifier can get most examples right by learning the color and ignoring the shape. I wanted to see exactly where that shortcut showed up.",
    build:
      "I generated a dataset with a 95% color bias, then used activation maximization and a from-scratch Grad-CAM implementation to inspect the features behind predictions.",
    result:
      "I trained a larger CNN with color jitter and a loss that encourages consistent predictions on color and grayscale views. Accuracy on the out-of-distribution test went from 11.2% to 95.3%, while in-distribution validation accuracy fell from 97.5% to 94.4%.",
  },
  {
    name: "Listing Agent",
    type: "AI/ML",
    slug: "ListingAgent",
    image: "agent",
    summary:
      "A conversational assistant that turns a seller’s product description into a validated e-commerce listing.",
    stack: ["Python", "LangChain", "Flask"],
    problem:
      "A seller can describe a product in a sentence, but a marketplace needs a consistent set of fields before it can publish a listing.",
    build:
      "I used LangChain for the conversation and Flask for the application. The agent collects product details through dialogue and checks that the listing is complete before publishing.",
    result:
      "Sellers can use the same conversation to describe the item, fill in missing information and publish the listing. The project connects a language model to a specific action in a business workflow.",
  },
  {
    name: "Distributed File System",
    type: "Systems",
    slug: "Network-File-System",
    image: "network",
    summary:
      "A multithreaded file system that coordinates concurrent reads, writes and streaming across replicated storage servers.",
    stack: ["C", "POSIX threads", "Networking"],
    problem:
      "A client needs to locate a file and check permissions before reading it. Routing every byte through the service that makes those decisions would put it in the middle of every transfer.",
    build:
      "The name server indexes file paths in a trie, caches repeated lookups with an LRU policy and checks access rights. Authorized clients connect directly to the storage server for the transfer.",
    result:
      "The design separates metadata lookups from file traffic. Storage servers handle read and write locks, replication and undo operations, while clients use a single shell to access files across nodes.",
  },
  {
    name: "Infinium",
    type: "Full-stack",
    slug: "MERN",
    image: "festival",
    summary:
      "A campus platform where clubs run events and merchandise sales, and students register and check in with QR tickets.",
    stack: ["React", "Node.js", "MongoDB", "Redis"],
    problem:
      "A campus festival needs different workflows for students, club organizers and administrators. Organizers also need to change registration forms and track merchandise without changing the site.",
    build:
      "I worked on a MERN application with role-based access, configurable forms, ticketing and merchandise inventory. The deployment setup includes Redis caching, Docker and Kubernetes.",
    result:
      "Organizers can follow an event from registration through attendance. Prometheus metrics and Grafana dashboards give the team a way to monitor the running application.",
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
    <a class="pill primary" target="_blank" rel="noopener" href="https://github.com/Akshaybunny18/${project.slug}">View on GitHub ${arrow}</a>`;
  dialog.showModal();
  dialog.scrollTop = 0;
}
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
  for (const project of projects) {
    if (category !== "All" && category !== project.type) continue;
    const card = document.createElement("button");
    card.className = "project";
    card.setAttribute("aria-label", "Read about " + project.name);
    card.setAttribute("aria-describedby", project.image + "-summary");
    card.setAttribute("aria-haspopup", "dialog");
    card.innerHTML = `
      <span class="cover"><img src="assets/${project.image}.svg" loading="lazy" alt=""></span>
      <div class="card-title"><h3>${project.name}</h3>${arrow}</div>
      <p id="${project.image}-summary">${project.summary}</p>${stack(project)}`;
    card.onclick = () => openProject(project);
    $("#projects").append(card);
  }
}
for (const button of buttons)
  button.onclick = () => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    showProjects(button.textContent);
  };
showProjects("All");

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
