const qs = (selector, root = document) => root.querySelector(selector);
const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const modal = qs("[data-modal]");
const modalPanel = qs(".modal-panel", modal);
const leadForm = qs("[data-lead-form]");
const statusLine = qs("[data-form-status]");
const programInput = leadForm.elements.program;
let lastFocus = null;
let isSubmitting = false;

const revealObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16 })
  : null;

qsa(".reveal").forEach((node) => {
  if (revealObserver) {
    revealObserver.observe(node);
  } else {
    node.classList.add("is-visible");
  }
});

function setScrollMeter() {
  const meter = qs("[data-scroll-meter]");
  if (!meter) return;

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const value = maxScroll <= 0 ? 0 : Math.round((window.scrollY / maxScroll) * 100);
  meter.style.width = `${Math.min(100, Math.max(0, value))}%`;
}

window.addEventListener("scroll", setScrollMeter, { passive: true });
window.addEventListener("resize", setScrollMeter);
setScrollMeter();

qsa("[data-scroll-to]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = qs(button.dataset.scrollTo);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

function openModal(program = "") {
  lastFocus = document.activeElement;
  programInput.value = program;
  statusLine.textContent = "";
  clearErrors();
  modal.hidden = false;
  document.body.classList.add("modal-open");
  requestAnimationFrame(() => {
    modalPanel.focus();
    if (program) {
      qs("#modal-title").textContent = `Подберем программу: ${program}`;
    } else {
      qs("#modal-title").textContent = "Подберем программу под цель";
    }
  });
}

function closeModal() {
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  lastFocus?.focus?.();
}

qsa("[data-open-lead]").forEach((button) => {
  button.addEventListener("click", () => openModal(button.dataset.program || ""));
});

qsa("[data-close-modal]").forEach((node) => {
  node.addEventListener("click", closeModal);
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) {
    closeModal();
  }
});

modal.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;

  const focusables = qsa("button, input, select, [tabindex]:not([tabindex='-1'])", modal)
    .filter((item) => !item.disabled && item.offsetParent !== null);
  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

function clearErrors() {
  qsa("[data-error-for]").forEach((node) => {
    node.textContent = "";
  });
}

function setError(name, message) {
  const node = qs(`[data-error-for="${name}"]`);
  if (node) node.textContent = message;
}

function normalizeText(value) {
  return value.trim().replace(/\s+/g, " ");
}

function hashLead(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function maskContact(contact) {
  const compact = contact.replace(/\s+/g, "");
  if (compact.includes("@")) {
    const [name, domain = ""] = compact.split("@");
    return `${name.slice(0, 2)}***@${domain}`;
  }

  const digits = compact.replace(/\D/g, "");
  if (digits.length >= 7) {
    return `${digits.slice(0, 2)}***${digits.slice(-4)}`;
  }

  return `${compact.slice(0, 2)}***`;
}

function getStoredLead() {
  try {
    return JSON.parse(localStorage.getItem("usmanovafit:lastLead") || "null");
  } catch {
    localStorage.removeItem("usmanovafit:lastLead");
    return null;
  }
}

function validate(form) {
  clearErrors();
  const data = Object.fromEntries(new FormData(form).entries());
  const clean = {
    name: normalizeText(data.name || ""),
    contact: normalizeText(data.contact || ""),
    goal: data.goal || "",
    consent: form.elements.consent.checked,
    program: data.program || "",
    company: data.company || ""
  };

  let valid = true;

  if (clean.company) {
    valid = false;
  }

  if (clean.name.length < 2) {
    setError("name", "Напишите имя, минимум 2 символа.");
    valid = false;
  }

  if (clean.contact.length < 5 || !/[0-9@+]/.test(clean.contact)) {
    setError("contact", "Укажите телефон или Telegram для связи.");
    valid = false;
  }

  if (!clean.goal) {
    setError("goal", "Выберите цель.");
    valid = false;
  }

  if (!clean.consent) {
    setError("consent", "Нужно согласие, чтобы отправить заявку.");
    valid = false;
  }

  return { valid, clean };
}

leadForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (isSubmitting) return;

  const { valid, clean } = validate(leadForm);

  if (!valid) {
    statusLine.textContent = "";
    return;
  }

  isSubmitting = true;
  const submitButton = qs("button[type='submit']", leadForm);
  submitButton.disabled = true;
  submitButton.textContent = "Отправляем...";

  const fingerprint = hashLead([
    clean.name.toLowerCase(),
    clean.contact.toLowerCase(),
    clean.goal,
    clean.program
  ].join("|"));
  const storedLead = getStoredLead();

  if (storedLead?.fingerprint === fingerprint) {
    statusLine.textContent = "Такая заявка уже принята. Повторная отправка не создана.";
    submitButton.disabled = false;
    submitButton.textContent = "Отправить заявку";
    isSubmitting = false;
    return;
  }

  const lead = {
    name: clean.name,
    contactMasked: maskContact(clean.contact),
    goal: clean.goal,
    program: clean.program,
    fingerprint,
    createdAt: new Date().toISOString(),
    page: "usmanovafit-test-task"
  };

  localStorage.setItem("usmanovafit:lastLead", JSON.stringify(lead));
  statusLine.textContent = "Заявка принята. В реальном запуске этот fingerprint ушел бы как Idempotency-Key в CRM.";
  leadForm.reset();
  programInput.value = "";
  submitButton.disabled = false;
  submitButton.textContent = "Отправить заявку";
  isSubmitting = false;
});

qsa("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;

    qsa("[data-filter]").forEach((item) => {
      item.classList.toggle("active", item === button);
      item.setAttribute("aria-selected", item === button ? "true" : "false");
    });

    qsa(".program-card").forEach((card) => {
      const tags = card.dataset.tags.split(" ");
      card.classList.toggle("is-hidden", filter !== "all" && !tags.includes(filter));
    });
  });
});
