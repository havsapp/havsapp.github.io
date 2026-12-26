// Cài đặt hiển thị phần mềm — chỉ chủ trang GitHub (MiERP) dùng được.
// Xác thực bằng GitHub fine-grained token (quyền Contents: Read and write trên kho này),
// lưu token trong sessionStorage của tab hiện tại và ghi danh sách ẩn vào
// /software-visibility.json qua GitHub Contents API. Không có bí mật nào trong mã nguồn.
(function () {
  "use strict";

  var OWNER_LOGIN = "MiERP";
  var REPO = "havsapp/havsapp.github.io";
  var BRANCH = "main";
  var CONFIG_PATH = "software-visibility.json";
  var API_ROOT = "https://api.github.com";
  var TOKEN_KEY = "havs.settings.token";
  var LOGIN_KEY = "havs.settings.login";
  var TOKEN_PAGE_URL = "https://github.com/settings/personal-access-tokens/new";
  var REQUEST_TIMEOUT_MS = 15000;

  var visibility = window.HAVSVisibility;
  var auth = { token: "", login: "" };
  var state = { authBusy: false, loading: false, saving: false, dirty: false };

  var dialog = null;
  var button = null;
  var authView = null;
  var manageView = null;
  var tokenInput = null;
  var authError = null;
  var authSubmit = null;
  var authSubmitLabel = null;
  var manageLogin = null;
  var settingsList = null;
  var statusEl = null;
  var saveBtn = null;
  var logoutBtn = null;
  var toggles = {};
  var baseline = {};

  // ---------- Tiện ích DOM ----------

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function appendParts(parent, parts) {
    parts.forEach(function (part) {
      if (typeof part === "string") {
        parent.appendChild(document.createTextNode(part));
      } else if (part.code != null) {
        parent.appendChild(make("code", "", part.code));
      } else if (part.strong != null) {
        parent.appendChild(make("strong", "", part.strong));
      } else if (part.link) {
        var link = make("a", "", part.link.text);
        link.href = part.link.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        parent.appendChild(link);
      }
    });
  }

  function makeSvg(className, paths) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    paths.forEach(function (pathData) {
      var path = document.createElementNS(ns, "path");
      path.setAttribute("d", pathData);
      svg.appendChild(path);
    });
    return svg;
  }

  function settingsIcon() {
    return makeSvg("icon", [
      "M4 7h9M17 7h3M4 17h3M11 17h9",
      "M13 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM7 15a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"
    ]);
  }

  function closeIcon() {
    return makeSvg("icon", ["m6 6 12 12M18 6 6 18"]);
  }

  function shieldIcon() {
    return makeSvg("icon", ["M12 3 5 6v5c0 4.4 2.9 8.4 7 9.8 4.1-1.4 7-5.4 7-9.8V6l-7-3Z"]);
  }

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  // ---------- sessionStorage ----------

  function storageGet(key) {
    try {
      return window.sessionStorage.getItem(key) || "";
    } catch (error) {
      return "";
    }
  }

  function storageSet(key, value) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch (error) {
      // Trình duyệt chặn sessionStorage: phiên chỉ tồn tại trong trang hiện tại.
    }
  }

  function storageRemove(key) {
    try {
      window.sessionStorage.removeItem(key);
    } catch (error) {
      // Bỏ qua.
    }
  }

  function normalizeToken(raw) {
    var value = String(raw || "").trim();
    if (!value || value.length > 512 || /\s/.test(value)) return "";
    return value;
  }

  function loadSession() {
    var token = normalizeToken(storageGet(TOKEN_KEY));
    var login = storageGet(LOGIN_KEY);
    if (!token || !login) return false;
    auth.token = token;
    auth.login = login;
    return true;
  }

  function saveSession(token, login) {
    auth.token = token;
    auth.login = login;
    storageSet(TOKEN_KEY, token);
    storageSet(LOGIN_KEY, login);
  }

  function clearSession() {
    auth.token = "";
    auth.login = "";
    storageRemove(TOKEN_KEY);
    storageRemove(LOGIN_KEY);
  }

  function isOwnerLogin(login) {
    return String(login || "").toLowerCase() === OWNER_LOGIN.toLowerCase();
  }

  // ---------- GitHub API ----------

  function apiRequest(path, options, token) {
    options = options || {};
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, REQUEST_TIMEOUT_MS)
      : null;
    var headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (token) headers.Authorization = "Bearer " + token;

    var init = {
      method: options.method || "GET",
      headers: headers,
      cache: "no-store",
      credentials: "omit",
      redirect: "error"
    };
    if (options.body) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(options.body);
    }
    if (controller) init.signal = controller.signal;

    return window
      .fetch(API_ROOT + path, init)
      .then(function (response) {
        return response.text().then(function (text) {
          var data = null;
          if (text) {
            try {
              data = JSON.parse(text);
            } catch (error) {
              data = null;
            }
          }
          if (!response.ok) {
            var apiError = new Error((data && data.message) || "GitHub API error");
            apiError.status = response.status;
            throw apiError;
          }
          return data;
        });
      })
      .finally(function () {
        if (timer) window.clearTimeout(timer);
      });
  }

  function apiErrorMessage(error, action) {
    if (!error) return "Không thực hiện được. Vui lòng thử lại.";
    if (error.name === "AbortError") return "GitHub phản hồi quá lâu. Vui lòng thử lại.";
    if (error.status === 401) return "Token không hợp lệ hoặc đã hết hạn. Hãy tạo token mới.";
    if (error.status === 403) {
      return (
        "Token không có quyền " +
        action +
        " kho " +
        REPO +
        " hoặc GitHub đang giới hạn tần suất. Kiểm tra quyền Contents: Read and write."
      );
    }
    if (error.status === 404) {
      return "Không tìm thấy kho " + REPO + " hoặc tệp cấu hình — kiểm tra quyền truy cập kho của token.";
    }
    if (error.status === 409) return "Tệp cấu hình vừa được cập nhật ở nơi khác. Vui lòng bấm Lưu lại.";
    if (error.status === 422) return "GitHub từ chối nội dung cập nhật (422). Vui lòng thử lại.";
    if (error.status >= 500) return "GitHub đang lỗi tạm thời (" + error.status + "). Vui lòng thử lại sau.";
    return "Không kết nối được GitHub. Kiểm tra mạng rồi thử lại.";
  }

  function authErrorMessage(error) {
    if (error && error.code === "not-owner") {
      return "Tài khoản GitHub này không phải chủ trang — chỉ @" + OWNER_LOGIN + " mới có quyền cài đặt.";
    }
    if (error && error.code === "no-write") {
      return "Token chưa có quyền ghi vào kho " + REPO + ". Hãy cấp quyền Contents: Read and write.";
    }
    return apiErrorMessage(error, "đọc");
  }

  function isAuthFailure(error) {
    return Boolean(error && (error.status === 401 || error.code === "not-owner" || error.code === "no-write"));
  }

  function verifyOwnerToken(token) {
    return apiRequest("/user", {}, token).then(function (user) {
      var login = user && typeof user.login === "string" ? user.login : "";
      if (!isOwnerLogin(login)) {
        var notOwner = new Error("not-owner");
        notOwner.code = "not-owner";
        throw notOwner;
      }
      return apiRequest("/repos/" + REPO, {}, token).then(function (repo) {
        if (!repo || !repo.permissions || repo.permissions.push !== true) {
          var noWrite = new Error("no-write");
          noWrite.code = "no-write";
          throw noWrite;
        }
        return login;
      });
    });
  }

  function decodeBase64Utf8(base64) {
    var clean = String(base64 || "").replace(/\s+/g, "");
    var binary = window.atob(clean);
    if (window.TextDecoder) {
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return new TextDecoder("utf-8").decode(bytes);
    }
    return binary;
  }

  function encodeBase64Utf8(text) {
    var bytes;
    if (window.TextEncoder) {
      bytes = new TextEncoder().encode(text);
    } else {
      bytes = [];
      for (var i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i) & 255);
    }
    var binary = "";
    for (var j = 0; j < bytes.length; j++) binary += String.fromCharCode(bytes[j]);
    return window.btoa(binary);
  }

  function parseVisibilityContent(text) {
    try {
      var parsed = JSON.parse(text);
      var source = parsed && Array.isArray(parsed.hidden) ? parsed.hidden : [];
      var hidden = [];
      visibility.SOFTWARE.forEach(function (item) {
        if (source.indexOf(item.slug) !== -1) hidden.push(item.slug);
      });
      return { hidden: hidden };
    } catch (error) {
      return { hidden: [] };
    }
  }

  function fetchRemoteConfig(token) {
    var path =
      "/repos/" +
      REPO +
      "/contents/" +
      encodeURIComponent(CONFIG_PATH) +
      "?ref=" +
      encodeURIComponent(BRANCH);
    return apiRequest(path, {}, token).then(function (file) {
      if (!file || typeof file.content !== "string") {
        var missing = new Error("missing-content");
        missing.status = 404;
        throw missing;
      }
      return {
        sha: file.sha,
        config: parseVisibilityContent(decodeBase64Utf8(file.content))
      };
    });
  }

  function saveRemoteConfig(token, hidden) {
    var payload = JSON.stringify({ hidden: hidden }, null, 2) + "\n";
    var endpoint = "/repos/" + REPO + "/contents/" + encodeURIComponent(CONFIG_PATH);

    function put(sha) {
      var body = {
        message: "chore(site): cập nhật hiển thị phần mềm",
        content: encodeBase64Utf8(payload),
        branch: BRANCH
      };
      if (sha) body.sha = sha;
      return apiRequest(endpoint, { method: "PUT", body: body }, token);
    }

    return fetchRemoteConfig(token).then(
      function (current) {
        return put(current.sha);
      },
      function (error) {
        if (error && error.status === 404) return put(null);
        throw error;
      }
    );
  }

  function saveWithRetry(token, hidden) {
    return saveRemoteConfig(token, hidden).catch(function (error) {
      if (error && error.status === 409) return saveRemoteConfig(token, hidden);
      throw error;
    });
  }

  // ---------- Nút Cài đặt trên header ----------

  function ensureButton() {
    if (button) {
      button.hidden = false;
      return;
    }
    var siteHeader = document.querySelector("[data-site-header]");
    if (!siteHeader) return;
    var headerInner = siteHeader.querySelector(".header-inner");
    if (!headerInner) return;

    button = make("button", "btn btn-ghost btn-sm header-settings");
    button.type = "button";
    button.setAttribute("data-settings-open", "");
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", "Cài đặt hiển thị phần mềm");
    button.appendChild(settingsIcon());
    button.appendChild(make("span", "header-settings-label", "Cài đặt"));
    button.addEventListener("click", function () {
      openDialog("");
    });

    var cta = headerInner.querySelector(".header-cta");
    var navToggle = headerInner.querySelector("[data-nav-toggle]");
    if (cta && cta.parentNode === headerInner) headerInner.insertBefore(button, cta);
    else if (navToggle && navToggle.parentNode === headerInner) headerInner.insertBefore(button, navToggle);
    else headerInner.appendChild(button);

    siteHeader.classList.add("has-settings");
  }

  function removeButton() {
    if (button && button.parentNode) button.parentNode.removeChild(button);
    button = null;
    var siteHeader = document.querySelector("[data-site-header]");
    if (siteHeader) siteHeader.classList.remove("has-settings");
  }

  // ---------- Hộp thoại cài đặt ----------

  function setAuthError(message) {
    if (authError) authError.textContent = message || "";
  }

  function setStatus(message, kind) {
    if (!statusEl) return;
    statusEl.textContent = message || "";
    statusEl.className = "settings-status" + (kind ? " is-" + kind : "");
    statusEl.setAttribute("data-kind", kind || "");
  }

  function updateRowState(entry) {
    if (!entry) return;
    var visible = entry.input.checked;
    entry.state.textContent = visible ? "Đang hiển thị" : "Đang ẩn";
    entry.state.classList.toggle("is-off", !visible);
  }

  function computeDirty() {
    var changed = false;
    visibility.SOFTWARE.forEach(function (item) {
      var entry = toggles[item.slug];
      if (entry && entry.input.checked !== baseline[item.slug]) changed = true;
    });
    return changed;
  }

  function setControlsDisabled(disabled) {
    visibility.SOFTWARE.forEach(function (item) {
      var entry = toggles[item.slug];
      if (entry) entry.input.disabled = disabled;
    });
    if (logoutBtn) logoutBtn.disabled = disabled;
    if (saveBtn) saveBtn.disabled = disabled || !state.dirty;
  }

  function onToggleChange(event) {
    var slug = event && event.target ? event.target.getAttribute("data-settings-toggle") : "";
    if (slug && toggles[slug]) updateRowState(toggles[slug]);
    state.dirty = computeDirty();
    if (saveBtn) saveBtn.disabled = state.saving || state.loading || !state.dirty;
    if (state.dirty) {
      setStatus("Có thay đổi chưa lưu.", "dirty");
    } else if (statusEl && statusEl.getAttribute("data-kind") === "dirty") {
      setStatus("", "");
    }
  }

  function applyConfigToToggles(config) {
    var hidden = config && Array.isArray(config.hidden) ? config.hidden : [];
    baseline = {};
    visibility.SOFTWARE.forEach(function (item) {
      var visible = hidden.indexOf(item.slug) === -1;
      baseline[item.slug] = visible;
      var entry = toggles[item.slug];
      if (!entry) return;
      entry.input.checked = visible;
      updateRowState(entry);
    });
    state.dirty = false;
    if (saveBtn) saveBtn.disabled = true;
  }

  function buildSoftwareRow(item) {
    var row = make("label", "settings-row");
    row.setAttribute("data-settings-row", item.slug);

    var img = make("img", "settings-row-icon");
    img.src = item.icon;
    img.width = 40;
    img.height = 40;
    img.alt = "";
    img.loading = "lazy";
    row.appendChild(img);

    var text = make("span", "settings-row-text");
    text.appendChild(make("strong", "", item.name));
    text.appendChild(make("small", "", item.tagline + " · /" + item.slug + "/"));
    row.appendChild(text);

    var control = make("span", "settings-row-control");
    var stateText = make("span", "settings-row-state", "Đang hiển thị");
    control.appendChild(stateText);
    var switchWrap = make("span", "settings-switch");
    var input = make("input");
    input.type = "checkbox";
    input.setAttribute("role", "switch");
    input.setAttribute("data-settings-toggle", item.slug);
    input.setAttribute("aria-label", "Hiển thị " + item.name + " trên trang chủ");
    input.addEventListener("change", onToggleChange);
    switchWrap.appendChild(input);
    var track = make("span", "settings-switch-track");
    track.setAttribute("aria-hidden", "true");
    switchWrap.appendChild(track);
    control.appendChild(switchWrap);
    row.appendChild(control);

    toggles[item.slug] = { input: input, state: stateText };
    return row;
  }

  function buildAuthView() {
    authView = make("div", "settings-view");
    authView.setAttribute("data-settings-auth-view", "");

    authView.appendChild(
      make(
        "p",
        "settings-lead",
        "Chỉ tài khoản GitHub @" +
          OWNER_LOGIN +
          " (chủ kho " +
          REPO +
          ") mới thay đổi được hiển thị phần mềm. Dùng token cá nhân fine-grained chỉ có quyền trên kho này."
      )
    );

    var steps = make("ol", "settings-steps");
    var stepItems = [
      [
        "Mở ",
        { link: { text: "GitHub → Fine-grained tokens", href: TOKEN_PAGE_URL } },
        " và tạo token mới."
      ],
      ["Repository access: chọn ", { strong: "Only select repositories" }, " → ", { code: REPO }, "."],
      ["Permissions → Repository permissions → ", { code: "Contents" }, ": chọn ", { strong: "Read and write" }, "."],
      ["Tạo token, sao chép rồi dán vào ô bên dưới."]
    ];
    stepItems.forEach(function (parts) {
      var li = make("li");
      appendParts(li, parts);
      steps.appendChild(li);
    });
    authView.appendChild(steps);

    var form = make("form", "settings-auth-form");
    form.setAttribute("data-settings-auth-form", "");
    form.noValidate = true;
    var label = make("label", "", "GitHub token (fine-grained)");
    label.htmlFor = "settings-token";
    form.appendChild(label);

    tokenInput = make("input");
    tokenInput.id = "settings-token";
    tokenInput.name = "token";
    tokenInput.type = "password";
    tokenInput.autocomplete = "off";
    tokenInput.spellcheck = false;
    tokenInput.maxLength = 512;
    tokenInput.placeholder = "github_pat_…";
    tokenInput.required = true;
    tokenInput.setAttribute("data-settings-token", "");
    form.appendChild(tokenInput);

    authError = make("p", "field-error");
    authError.setAttribute("data-settings-auth-error", "");
    authError.setAttribute("role", "alert");
    form.appendChild(authError);

    authSubmit = make("button", "btn btn-primary btn-block");
    authSubmit.type = "submit";
    authSubmit.setAttribute("data-settings-auth-submit", "");
    authSubmitLabel = make("span", "", "Đăng nhập bằng GitHub");
    authSubmit.appendChild(authSubmitLabel);
    form.appendChild(authSubmit);

    form.addEventListener("submit", onAuthSubmit);
    tokenInput.addEventListener("input", function () {
      setAuthError("");
    });
    authView.appendChild(form);

    var privacy = make("p", "settings-privacy");
    privacy.appendChild(shieldIcon());
    privacy.appendChild(
      make(
        "span",
        "",
        "Token chỉ lưu trong phiên tab này (sessionStorage), chỉ gửi tới api.github.com và tự xoá khi đóng tab hoặc bấm Đăng xuất."
      )
    );
    authView.appendChild(privacy);
    return authView;
  }

  function buildManageView() {
    manageView = make("div", "settings-view");
    manageView.setAttribute("data-settings-manage-view", "");
    manageView.hidden = true;

    var account = make("p", "settings-account");
    account.appendChild(make("span", "", "Đã đăng nhập:"));
    manageLogin = make("strong", "", "");
    account.appendChild(manageLogin);
    account.appendChild(make("span", "settings-account-note", "· Đã xác minh quyền chủ trang"));
    manageView.appendChild(account);

    manageView.appendChild(
      make(
        "p",
        "settings-lead",
        "Bỏ chọn để ẩn phần mềm khỏi trang chủ và chặn truy cập trực tiếp. Thay đổi được lưu lên GitHub; GitHub Pages áp dụng cho mọi người sau khoảng 1 phút."
      )
    );

    toggles = {};
    settingsList = make("div", "settings-list");
    settingsList.setAttribute("data-settings-list", "");
    visibility.SOFTWARE.forEach(function (item) {
      settingsList.appendChild(buildSoftwareRow(item));
    });
    manageView.appendChild(settingsList);

    statusEl = make("p", "settings-status");
    statusEl.setAttribute("data-settings-status", "");
    statusEl.setAttribute("role", "status");
    statusEl.setAttribute("aria-live", "polite");
    manageView.appendChild(statusEl);

    var actions = make("div", "settings-actions");
    logoutBtn = make("button", "btn btn-ghost btn-sm", "Đăng xuất");
    logoutBtn.type = "button";
    logoutBtn.setAttribute("data-settings-logout", "");
    logoutBtn.addEventListener("click", onLogout);
    actions.appendChild(logoutBtn);

    actions.appendChild(make("span", "settings-actions-spacer"));

    var closeBtn = make("button", "btn btn-ghost btn-sm", "Đóng");
    closeBtn.type = "button";
    closeBtn.setAttribute("data-settings-close", "");
    closeBtn.addEventListener("click", requestClose);
    actions.appendChild(closeBtn);

    saveBtn = make("button", "btn btn-primary btn-sm", "Lưu thay đổi");
    saveBtn.type = "button";
    saveBtn.setAttribute("data-settings-save", "");
    saveBtn.disabled = true;
    saveBtn.addEventListener("click", onSave);
    actions.appendChild(saveBtn);
    manageView.appendChild(actions);

    return manageView;
  }

  function buildDialog() {
    dialog = make("dialog", "settings-dialog");
    dialog.setAttribute("aria-labelledby", "settings-title");
    dialog.setAttribute("data-settings-dialog", "");

    var panel = make("div", "settings-panel");

    var head = make("header", "settings-head");
    var headText = make("div", "settings-head-text");
    headText.appendChild(make("p", "kicker", "Quản trị trang chủ"));
    var title = make("h2", "", "Cài đặt hiển thị phần mềm");
    title.id = "settings-title";
    headText.appendChild(title);
    head.appendChild(headText);

    var closeIconBtn = make("button", "settings-close");
    closeIconBtn.type = "button";
    closeIconBtn.setAttribute("aria-label", "Đóng cài đặt");
    closeIconBtn.setAttribute("data-settings-close", "");
    closeIconBtn.appendChild(closeIcon());
    closeIconBtn.addEventListener("click", requestClose);
    head.appendChild(closeIconBtn);
    panel.appendChild(head);

    var body = make("div", "settings-body");
    body.appendChild(buildAuthView());
    body.appendChild(buildManageView());
    panel.appendChild(body);
    dialog.appendChild(panel);

    document.body.appendChild(dialog);

    dialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      requestClose();
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) requestClose();
    });
    dialog.addEventListener("close", function () {
      if (tokenInput) tokenInput.value = "";
      setAuthError("");
    });
  }

  function showView(view) {
    if (authView) authView.hidden = view !== "auth";
    if (manageView) manageView.hidden = view !== "manage";
  }

  function focusTokenInput() {
    window.setTimeout(function () {
      if (!dialog || !dialog.open || !authView || authView.hidden) return;
      if (tokenInput && !tokenInput.disabled) tokenInput.focus();
    }, 0);
  }

  function showAuthView(message) {
    showView("auth");
    setAuthError(message || "");
    if (tokenInput) tokenInput.value = "";
    focusTokenInput();
  }

  function closeDialog() {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  function requestClose() {
    if (!dialog || !dialog.open) return;
    if (state.saving) return;
    if (state.dirty) {
      var confirmed = window.confirm("Còn thay đổi chưa lưu. Đóng cài đặt và bỏ các thay đổi này?");
      if (!confirmed) return;
    }
    state.dirty = false;
    closeDialog();
  }

  function signOutLocally() {
    clearSession();
    removeButton();
  }

  function handleAuthFailure(error) {
    if (!isAuthFailure(error)) return false;
    var message =
      error.status === 401
        ? "Token không hợp lệ hoặc đã hết hạn. Hãy dán token mới để tiếp tục."
        : authErrorMessage(error);
    signOutLocally();
    state.dirty = false;
    showAuthView(message);
    return true;
  }

  function openDialog(authMessage) {
    if (!dialog) buildDialog();
    if (!dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (auth.token) {
      openManage();
      return;
    }
    showAuthView(authMessage || "");
  }

  function setAuthBusy(busy) {
    state.authBusy = busy;
    if (authSubmit) authSubmit.disabled = busy;
    if (tokenInput) tokenInput.disabled = busy;
    if (authSubmitLabel) authSubmitLabel.textContent = busy ? "Đang xác minh…" : "Đăng nhập bằng GitHub";
  }

  function onAuthSubmit(event) {
    event.preventDefault();
    if (state.authBusy) return;
    var token = normalizeToken(tokenInput.value);
    if (!token) {
      setAuthError("Dán GitHub token (fine-grained) vào ô trên.");
      tokenInput.focus();
      return;
    }
    setAuthBusy(true);
    setAuthError("");
    verifyOwnerToken(token).then(
      function (login) {
        saveSession(token, login);
        tokenInput.value = "";
        setAuthBusy(false);
        ensureButton();
        openManage();
      },
      function (error) {
        setAuthBusy(false);
        setAuthError(authErrorMessage(error));
        if (tokenInput) {
          tokenInput.focus();
          if (typeof tokenInput.select === "function") tokenInput.select();
        }
      }
    );
  }

  function openManage() {
    if (!auth.token) {
      showAuthView("");
      return;
    }
    showView("manage");
    var titleEl = dialog ? dialog.querySelector("#settings-title") : null;
    if (titleEl) {
      if (!titleEl.hasAttribute("tabindex")) titleEl.setAttribute("tabindex", "-1");
      try {
        titleEl.focus({ preventScroll: true });
      } catch (error) {
        titleEl.focus();
      }
    }
    if (manageLogin) manageLogin.textContent = "@" + auth.login;
    state.loading = true;
    state.saving = false;
    state.dirty = false;
    setControlsDisabled(true);
    setStatus("Đang tải cấu hình từ GitHub…", "");

    var requestToken = auth.token;
    fetchRemoteConfig(requestToken).then(
      function (remote) {
        if (requestToken !== auth.token) return;
        state.loading = false;
        applyConfigToToggles(remote.config);
        setControlsDisabled(false);
        setStatus("", "");
      },
      function (error) {
        if (requestToken !== auth.token) return;
        state.loading = false;
        if (handleAuthFailure(error)) return;
        applyConfigToToggles({ hidden: visibility.getHidden() });
        setControlsDisabled(false);
        setStatus(apiErrorMessage(error, "đọc") + " Đang dùng cấu hình gần nhất.", "error");
      }
    );
  }

  function onSave() {
    if (!auth.token || state.saving || state.loading || !state.dirty) return;
    var hidden = [];
    visibility.SOFTWARE.forEach(function (item) {
      var entry = toggles[item.slug];
      if (entry && !entry.input.checked) hidden.push(item.slug);
    });
    state.saving = true;
    setControlsDisabled(true);
    setStatus("Đang lưu lên GitHub…", "");

    var requestToken = auth.token;
    saveWithRetry(requestToken, hidden).then(
      function () {
        if (requestToken !== auth.token) return;
        state.saving = false;
        var applied = visibility.setHidden(hidden);
        applyConfigToToggles({ hidden: applied });
        setControlsDisabled(false);
        setStatus(
          "Đã lưu lên GitHub. GitHub Pages sẽ áp dụng cho mọi người sau khoảng 1 phút; trên thiết bị này đã áp dụng ngay.",
          "ok"
        );
      },
      function (error) {
        if (requestToken !== auth.token) return;
        state.saving = false;
        setControlsDisabled(false);
        if (handleAuthFailure(error)) return;
        setStatus(apiErrorMessage(error, "ghi") + " Thay đổi chưa được lưu.", "error");
      }
    );
  }

  function onLogout() {
    if (state.saving) return;
    signOutLocally();
    state.dirty = false;
    showAuthView("Đã đăng xuất khỏi phiên này.");
  }

  // ---------- Điểm vào ?caidat=1 / #caidat ----------

  function consumeOpenTrigger() {
    var params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (error) {
      return false;
    }
    var hashTrigger = window.location.hash === "#caidat";
    var queryTrigger = params.get("caidat") === "1";
    if (!queryTrigger && !hashTrigger) return false;

    if (queryTrigger) params.delete("caidat");
    var search = params.toString();
    var next = window.location.pathname + (search ? "?" + search : "") + (hashTrigger ? "" : window.location.hash);
    try {
      window.history.replaceState(null, "", next);
    } catch (error) {
      // Không xoá được tham số trên URL — vẫn tiếp tục mở hộp thoại.
    }
    return true;
  }

  function init() {
    if (!visibility || typeof window.fetch !== "function") return;
    var wantsOpen = consumeOpenTrigger();
    var stored = loadSession();

    if (stored && isOwnerLogin(auth.login)) {
      ensureButton();
      verifyOwnerToken(auth.token).then(
        function (login) {
          if (!isOwnerLogin(login)) {
            var notOwnerMessage = authErrorMessage({ code: "not-owner" });
            signOutLocally();
            if (dialog && dialog.open) showAuthView(notOwnerMessage);
            else if (wantsOpen) openDialog(notOwnerMessage);
            return;
          }
          if (wantsOpen) openDialog("");
        },
        function (error) {
          if (isAuthFailure(error)) {
            var message = authErrorMessage(error);
            signOutLocally();
            if (dialog && dialog.open) showAuthView(message);
            else if (wantsOpen) openDialog(message);
            return;
          }
          // Lỗi mạng tạm thời: giữ phiên để thử lại, vẫn mở cài đặt nếu được yêu cầu.
          if (wantsOpen) openDialog("");
        }
      );
    } else {
      if (stored) clearSession();
      if (wantsOpen) openDialog("");
    }
  }

  ready(init);
})();
