(() => {
  const root = document.documentElement;
  const body = document.body;
  const progressBar = document.getElementById("readingProgress");
  const navLinks = [...document.querySelectorAll(".chapter-nav a")];
  const navSections = [...document.querySelectorAll("[data-nav-section]")];
  const sidebar = document.getElementById("sidebar");
  const menuButton = document.getElementById("menuButton");
  const themeButton = document.getElementById("themeButton");
  const printButton = document.getElementById("printButton");
  const searchDialog = document.getElementById("searchDialog");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  const closeSearch = document.getElementById("closeSearch");
  const copyPrompt = document.getElementById("copyPrompt");
  const promptText = document.getElementById("promptText");
  const toast = document.getElementById("toast");
  const checklist = document.getElementById("actionChecklist");
  const revealElements = [...document.querySelectorAll(".reveal")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let toastTimer;

  function showToast(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("visible");
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 1800);
  }

  function updateReadingProgress() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0;
    progressBar.style.width = `${progress * 100}%`;
  }

  function setActiveNavigation(id) {
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible[0]) {
        setActiveNavigation(visible[0].target.id);
      }
    },
    { rootMargin: "-18% 0px -62% 0px", threshold: [0, 0.2, 0.5] }
  );

  navSections.forEach((section) => sectionObserver.observe(section));

  if (!reducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.08 }
    );
    revealElements.forEach((element) => revealObserver.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add("visible"));
  }

  function closeMenu() {
    sidebar.classList.remove("open");
    body.classList.remove("menu-open");
    menuButton.setAttribute("aria-expanded", "false");
  }

  menuButton.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");
    body.classList.toggle("menu-open", isOpen);
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.forEach((link) => link.addEventListener("click", closeMenu));

  document.addEventListener("click", (event) => {
    if (
      window.innerWidth <= 860 &&
      sidebar.classList.contains("open") &&
      !sidebar.contains(event.target) &&
      !menuButton.contains(event.target)
    ) {
      closeMenu();
    }
  });

  function applyTheme(theme) {
    if (theme === "night") {
      root.dataset.theme = "night";
      themeButton.setAttribute("aria-label", "切换浅色模式");
      themeButton.setAttribute("title", "切换浅色模式");
    } else {
      delete root.dataset.theme;
      themeButton.setAttribute("aria-label", "切换深色模式");
      themeButton.setAttribute("title", "切换深色模式");
    }
  }

  const savedTheme = localStorage.getItem("field-notes-theme");
  if (savedTheme) {
    applyTheme(savedTheme);
  } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("night");
  }

  themeButton.addEventListener("click", () => {
    const nextTheme = root.dataset.theme === "night" ? "light" : "night";
    applyTheme(nextTheme);
    localStorage.setItem("field-notes-theme", nextTheme);
  });

  printButton.addEventListener("click", () => window.print());

  copyPrompt.addEventListener("click", async () => {
    const text = promptText.innerText.trim();
    try {
      await navigator.clipboard.writeText(text);
      showToast("提示词已复制");
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      textArea.remove();
      showToast("提示词已复制");
    }
  });

  const searchItems = navSections
    .filter((section) => section.id !== "overview")
    .map((section) => {
      const heading = section.querySelector("h2")?.textContent?.trim() || "未命名章节";
      const text = section.innerText.replace(/\s+/g, " ").trim();
      return {
        id: section.id,
        number: section.dataset.chapter || navLinks.find((link) => link.getAttribute("href") === `#${section.id}`)?.querySelector("span")?.textContent || "",
        heading,
        text
      };
    });

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function makeSnippet(text, query) {
    const index = text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
    if (index < 0) {
      return text.slice(0, 64);
    }
    const start = Math.max(0, index - 25);
    const end = Math.min(text.length, index + query.length + 45);
    return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
  }

  function renderSearchResults(query) {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) {
      searchResults.innerHTML =
        '<p class="search-hint">输入关键词，例如“GitHub”“研究边界”“API Key”。</p>';
      return;
    }

    const matches = searchItems.filter((item) =>
      `${item.heading} ${item.text}`.toLocaleLowerCase().includes(normalizedQuery)
    );

    if (matches.length === 0) {
      searchResults.innerHTML = '<p class="search-hint">没有找到相关内容，换个关键词试试。</p>';
      return;
    }

    searchResults.innerHTML = matches
      .map(
        (item) => `
          <button class="search-result" type="button" data-target="${escapeHtml(item.id)}">
            <span class="search-result-number">${escapeHtml(item.number)}</span>
            <span class="search-result-copy">
              <strong>${escapeHtml(item.heading)}</strong>
              <small>${escapeHtml(makeSnippet(item.text, query.trim()))}</small>
            </span>
            <span aria-hidden="true">↗</span>
          </button>
        `
      )
      .join("");
  }

  function openSearch() {
    searchDialog.showModal();
    window.setTimeout(() => searchInput.focus(), 20);
  }

  function hideSearch() {
    searchDialog.close();
    searchInput.value = "";
    renderSearchResults("");
  }

  document.querySelector(".search-trigger").addEventListener("click", openSearch);
  closeSearch.addEventListener("click", hideSearch);
  searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));

  searchDialog.addEventListener("click", (event) => {
    const target = event.target.closest(".search-result");
    if (target) {
      hideSearch();
      document.getElementById(target.dataset.target)?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    } else if (event.target === searchDialog) {
      hideSearch();
    }
  });

  document.addEventListener("keydown", (event) => {
    const isSearchShortcut = (event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === "k";
    if (isSearchShortcut) {
      event.preventDefault();
      openSearch();
    }
    if (event.key === "Escape" && searchDialog.open) {
      hideSearch();
    }
  });

  const checklistKey = "field-notes-action-checklist";
  const savedChecks = JSON.parse(localStorage.getItem(checklistKey) || "[]");
  const checkboxes = [...checklist.querySelectorAll("input[type='checkbox']")];
  checkboxes.forEach((checkbox, index) => {
    checkbox.checked = Boolean(savedChecks[index]);
    checkbox.addEventListener("change", () => {
      localStorage.setItem(
        checklistKey,
        JSON.stringify(checkboxes.map((item) => item.checked))
      );
    });
  });

  const articleText = document.getElementById("notebook").innerText;
  const readingMinutes = Math.max(1, Math.ceil(articleText.length / 450));
  document.getElementById("readTime").textContent = `约 ${readingMinutes} 分钟`;

  window.addEventListener("scroll", updateReadingProgress, { passive: true });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 860) {
      closeMenu();
    }
  });

  updateReadingProgress();
})();
