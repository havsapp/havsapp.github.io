// Hiển thị/ẩn phần mềm công khai (không chứa bí mật):
// - Đọc /software-visibility.json để biết danh sách phần mềm đang ẩn.
// - Ẩn thẻ, liên kết, mục menu, liên kết chân trang và lựa chọn phản hồi của phần mềm bị ẩn.
// - Chặn trang riêng (và trang con như /kich-hoat/) của phần mềm bị ẩn bằng màn hình tạm ẩn.
(function () {
  "use strict";

  var CONFIG_URL = "/software-visibility.json";
  var CACHE_KEY = "havs.visibility.v1";
  var TIMEOUT_MS = 8000;
  var HIDDEN_TITLE = "Phần mềm đang tạm ẩn — HAVS";

  var SOFTWARE = [
    {
      slug: "havs-text-search",
      name: "Havs Text Search",
      tagline: "Tìm kiếm PDF · Word · Excel",
      icon: "/assets/app-icon.png"
    },
    {
      slug: "havs-audio",
      name: "HAVS Audio",
      tagline: "Văn bản thành giọng nói 48 kHz",
      icon: "/havs-audio/assets/icon.png"
    },
    {
      slug: "havs-lanshare-data",
      name: "HAVS Sharing Data",
      tagline: "Chia sẻ tệp & chat trong LAN",
      icon: "/havs-lanshare-data/assets/icon.png"
    },
    {
      slug: "h-pdf-full",
      name: "H-PDF Full",
      tagline: "Bộ công cụ PDF tiếng Việt",
      icon: "/h-pdf-full/assets/icon.png"
    },
    {
      slug: "havs-doc-classify",
      name: "HDC-Phân loại văn bản",
      tagline: "Phân loại văn bản pháp luật offline",
      icon: "/havs-doc-classify/assets/icon.png"
    }
  ];
  var SLUGS = SOFTWARE.map(function (item) {
    return item.slug;
  });

  var state = {
    hidden: [],
    pageSlug: "",
    blocked: false,
    noticeFocused: false,
    originalTitle: document.title
  };

  function slugForPath(pathname) {
    var path = String(pathname || "/");
    for (var i = 0; i < SLUGS.length; i++) {
      var slug = SLUGS[i];
      if (path === "/" + slug || path.indexOf("/" + slug + "/") === 0) return slug;
    }
    return "";
  }

  function normalizeConfig(raw) {
    var source = raw && Array.isArray(raw.hidden) ? raw.hidden : [];
    var hidden = [];
    source.forEach(function (slug) {
      if (typeof slug === "string" && SLUGS.indexOf(slug) !== -1 && hidden.indexOf(slug) === -1) {
        hidden.push(slug);
      }
    });
    return { hidden: hidden };
  }

  function readCache() {
    try {
      var raw = window.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      return normalizeConfig(JSON.parse(raw));
    } catch (error) {
      return null;
    }
  }

  function writeCache(config) {
    try {
      window.localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ hidden: config.hidden, at: Date.now() })
      );
    } catch (error) {
      // Trình duyệt chặn localStorage (chế độ riêng tư): bỏ qua, vẫn áp dụng cấu hình vừa tải.
    }
  }

  function fetchConfig() {
    if (typeof window.fetch !== "function") {
      return Promise.resolve({ hidden: state.hidden.slice() });
    }
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, TIMEOUT_MS)
      : null;
    var options = { cache: "no-store", credentials: "omit" };
    if (controller) options.signal = controller.signal;

    return window
      .fetch(CONFIG_URL + "?t=" + Date.now(), options)
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(normalizeConfig)
      .finally(function () {
        if (timer) window.clearTimeout(timer);
      });
  }

  // ---------- Chặn trang riêng của phần mềm bị ẩn ----------

  function removeNoIndex() {
    var meta = document.querySelector('meta[name="robots"][data-visibility-robots]');
    if (meta && meta.parentNode) meta.parentNode.removeChild(meta);
  }

  function ensureNoIndex() {
    if (document.querySelector('meta[name="robots"][data-visibility-robots]')) return;
    if (!document.head) return;
    var meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    meta.setAttribute("data-visibility-robots", "");
    document.head.appendChild(meta);
  }

  function syncPageGuard(canFocus) {
    var blocked = Boolean(state.pageSlug && state.hidden.indexOf(state.pageSlug) !== -1);
    state.blocked = blocked;
    document.documentElement.classList.toggle("is-software-hidden", blocked);

    if (!blocked) {
      state.noticeFocused = false;
      removeNoIndex();
      if (document.title === HIDDEN_TITLE) document.title = state.originalTitle;
      return;
    }

    document.title = HIDDEN_TITLE;
    ensureNoIndex();

    if (canFocus && !state.noticeFocused) {
      var heading = document.querySelector("[data-software-hidden-screen] h1, [data-software-hidden-screen] h2");
      if (heading && typeof heading.focus === "function") {
        state.noticeFocused = true;
        try {
          heading.focus({ preventScroll: true });
        } catch (error) {
          heading.focus();
        }
      }
    }
  }

  // ---------- Ẩn thẻ / liên kết / lựa chọn của phần mềm bị ẩn ----------

  var detachedOptions = [];

  function restoreElements() {
    var marked = document.querySelectorAll("[data-visibility-hidden]");
    Array.prototype.forEach.call(marked, function (el) {
      el.hidden = false;
      el.removeAttribute("data-visibility-hidden");
    });
    detachedOptions.forEach(function (entry) {
      if (entry.placeholder.parentNode) {
        entry.placeholder.parentNode.replaceChild(entry.option, entry.placeholder);
      }
      entry.option.disabled = false;
      entry.option.hidden = false;
    });
    detachedOptions = [];
  }

  function markHidden(el) {
    if (!el || el.hasAttribute("data-visibility-hidden")) return;
    el.hidden = true;
    el.setAttribute("data-visibility-hidden", "");
  }

  // <option hidden> không bị ẩn trong dropdown ở một số trình duyệt:
  // tách hẳn option khỏi <select> và giữ chỗ bằng comment để khôi phục đúng thứ tự.
  function detachOption(option) {
    var select = option.closest("select");
    if (!select || !option.parentNode) {
      markHidden(option);
      option.disabled = true;
      return;
    }
    var wasSelected = select.value === option.value;
    var placeholder = document.createComment("visibility-hidden-option");
    option.parentNode.replaceChild(placeholder, option);
    option.disabled = true;
    option.hidden = true;
    detachedOptions.push({ option: option, placeholder: placeholder });
    if (wasSelected) select.value = "";
  }

  function linkSlug(anchor) {
    var href = anchor.getAttribute("href");
    if (!href || href.charAt(0) === "#") return "";
    var url;
    try {
      url = new URL(href, window.location.href);
    } catch (error) {
      return "";
    }
    if (url.origin !== window.location.origin) return "";
    return slugForPath(url.pathname);
  }

  function applyElements() {
    if (!document.body) return;
    restoreElements();
    if (!state.hidden.length) return;

    var hiddenMap = {};
    state.hidden.forEach(function (slug) {
      hiddenMap[slug] = true;
    });

    var anchors = document.querySelectorAll("a[href]");
    Array.prototype.forEach.call(anchors, function (anchor) {
      var slug = linkSlug(anchor);
      if (!slug || !hiddenMap[slug]) return;
      var container = anchor.closest(".app-card, .shelf-item, .software-item") || anchor;
      markHidden(container);
    });

    var options = document.querySelectorAll("option[value]");
    Array.prototype.forEach.call(options, function (option) {
      var slug = option.value;
      if (!hiddenMap[slug]) return;
      detachOption(option);
    });
  }

  function apply(canFocus) {
    applyElements();
    syncPageGuard(Boolean(canFocus));
  }

  // Áp dụng cache ngay từ <head> để khách quay lại không thấy nội dung trang bị ẩn loé lên.
  var cached = readCache();
  if (cached) state.hidden = cached.hidden;
  state.pageSlug = slugForPath(window.location.pathname);
  if (state.hidden.length) syncPageGuard(false);

  var configPromise = null;

  function loadConfig() {
    if (configPromise) return configPromise;
    configPromise = fetchConfig().then(
      function (config) {
        state.hidden = config.hidden.slice();
        writeCache(config);
        apply(document.readyState !== "loading");
        return config;
      },
      function () {
        // Lỗi mạng hoặc tệp chưa có: giữ danh sách cache gần nhất (nếu có) và thử lại lần sau.
        configPromise = null;
        return { hidden: state.hidden.slice() };
      }
    );
    return configPromise;
  }

  function onReady() {
    apply(true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }
  loadConfig();

  window.HAVSVisibility = {
    SOFTWARE: SOFTWARE.map(function (item) {
      return { slug: item.slug, name: item.name, tagline: item.tagline, icon: item.icon };
    }),
    slugForPath: slugForPath,
    getHidden: function () {
      return state.hidden.slice();
    },
    getConfig: function () {
      return loadConfig().then(function (config) {
        return { hidden: config.hidden.slice() };
      });
    },
    setHidden: function (hidden) {
      var config = normalizeConfig({ hidden: hidden });
      state.hidden = config.hidden.slice();
      writeCache(config);
      apply(document.readyState !== "loading");
      return config.hidden.slice();
    }
  };
})();
