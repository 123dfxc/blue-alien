(() => {
  const views = ["home", "about", "log", "gallery"];
  const links = document.querySelectorAll("[data-nav]");
  const menu = document.getElementById("nav-links");
  const toggle = document.querySelector(".nav-toggle");
  const canvas = document.getElementById("stars");
  const ctx = canvas.getContext("2d");
  let stars = [];
  let shoot = null;

  function show(id, scroll) {
    const next = views.includes(id) ? id : "home";
    document.querySelectorAll(".view").forEach((view) => {
      view.classList.toggle("active", view.id === next);
    });
    links.forEach((link) => {
      link.setAttribute("aria-current", link.dataset.nav === next ? "page" : "false");
    });
    menu.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    if (next === "log") {
      window.requestAnimationFrame(() => {
        document.querySelectorAll(".meter i").forEach((bar) => {
          bar.style.width = bar.dataset.level;
        });
      });
    }
    if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  window.addEventListener("hashchange", () => {
    show((location.hash || "#home").slice(1), true);
  });
  show((location.hash || "#home").slice(1), false);

  toggle.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  document.getElementById("replay").addEventListener("click", () => {
    location.href = location.pathname;
  });

  const portrait = document.getElementById("portrait-btn");
  portrait.addEventListener("click", () => {
    const alien = portrait.querySelector(".alien");
    alien.animate(
      [
        { transform: "translateY(0) rotate(0deg)" },
        { transform: "translateY(-16px) rotate(8deg)" },
        { transform: "translateY(0) rotate(-6deg)" },
        { transform: "translateY(-6px) rotate(0deg)" },
      ],
      { duration: 700, easing: "ease-out" }
    );
  });

  document.addEventListener("pointermove", (event) => {
    document.documentElement.style.setProperty("--mx", `${event.clientX}px`);
    document.documentElement.style.setProperty("--my", `${event.clientY}px`);
  });

  function layoutStars() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * ratio);
    canvas.height = Math.floor(window.innerHeight * ratio);
    const count = Math.round(Math.min(160, window.innerWidth / 8));
    stars = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.5 + 0.25,
      p: Math.random() * Math.PI * 2,
      s: 0.4 + Math.random() * 1.2,
    }));
  }

  function drawStars(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const star of stars) {
      const alpha = 0.25 + Math.abs(Math.sin(now * 0.001 * star.s + star.p)) * 0.75;
      ctx.fillStyle = `rgba(214, 240, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x * canvas.width, star.y * canvas.height, star.r * (canvas.width / window.innerWidth), 0, Math.PI * 2);
      ctx.fill();
    }
    if (!shoot && Math.random() < 0.004) {
      shoot = { x: Math.random() * canvas.width, y: Math.random() * canvas.height * 0.5, life: 0 };
    }
    if (shoot) {
      shoot.life += 1;
      shoot.x += 14;
      shoot.y += 6;
      const grad = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - 80, shoot.y - 34);
      grad.addColorStop(0, "rgba(255,255,255,0.9)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(shoot.x, shoot.y);
      ctx.lineTo(shoot.x - 80, shoot.y - 34);
      ctx.stroke();
      if (shoot.life > 28) shoot = null;
    }
    requestAnimationFrame(drawStars);
  }

  layoutStars();
  window.addEventListener("resize", layoutStars);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    requestAnimationFrame(drawStars);
  }

  const exts = ["jpg", "jpeg", "png", "webp", "gif"];
  document.querySelectorAll(".slot").forEach((slot) => {
    const name = slot.dataset.name;
    const caption = slot.dataset.caption || "BLUE";
    probe(name).then((src) => {
      if (!src) return;
      const img = new Image();
      img.src = src;
      img.alt = `BLUE 的照片 ${name}：${caption}`;
      slot.prepend(img);
      const cap = document.createElement("figcaption");
      cap.innerHTML = `<span>${name}</span>${caption}`;
      slot.append(cap);
      slot.classList.add("filled");
    });
  });

  function probe(name) {
    return new Promise((resolve) => {
      const queue = exts.map((ext) => `images/${name}.${ext}`);
      const next = () => {
        const src = queue.shift();
        if (!src) {
          resolve("");
          return;
        }
        const img = new Image();
        img.onload = () => resolve(src);
        img.onerror = next;
        img.src = src;
      };
      next();
    });
  }

  const box = document.getElementById("lightbox");
  const boxImg = box.querySelector("img");
  const boxText = box.querySelector("p");
  document.getElementById("photo-grid").addEventListener("click", (event) => {
    const slot = event.target.closest(".slot.filled");
    if (!slot) return;
    const img = slot.querySelector("img");
    boxImg.src = img.src;
    boxImg.alt = img.alt;
    boxText.textContent = slot.dataset.caption || "";
    box.showModal();
  });
  document.getElementById("lightbox-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (event) => {
    if (event.target === box) box.close();
  });
})();
