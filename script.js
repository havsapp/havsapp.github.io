// Tương tác nhỏ, không phụ thuộc thư viện: menu, sao chép SHA-256 và biểu mẫu phản hồi.
(function () {
  "use strict";

  var EMAIL_TO = "mierpmta2024@gmail.com";
  var ZALO_URL = "https://zalo.me/0982958730";
  var TYPE_LABELS = { bug: "Báo lỗi", feature: "Góp ý tính năng", question: "Câu hỏi", other: "Khác" };
  var REF_PREFIX = { "havs-text-search": "HTS", "havs-audio": "HAU", "havs-lanshare-data": "HSD", "h-pdf-full": "HPF", "havs-doc-classify": "HDC", "khac": "HAVS" };

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  function legacyCopy(value) {
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "0";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        var ok = document.execCommand("copy");
        document.body.removeChild(area);
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (error) {
        document.body.removeChild(area);
        reject(error);
      }
    });
  }

  function copyText(value) {
    if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value).catch(function () {
        return legacyCopy(value);
      });
    }
    return legacyCopy(value);
  }

  function initCopyButtons() {
    var buttons = document.querySelectorAll("[data-copy]");
    if (!buttons.length) return;

    Array.prototype.forEach.call(buttons, function (button) {
      button.hidden = false;
      var label = button.querySelector("[data-copy-label]");
      var originalLabel = label ? label.textContent : "";
      var timer = null;

      button.addEventListener("click", function () {
        var value = button.getAttribute("data-copy") || "";
        copyText(value).then(
          function () {
            if (!label) return;
            label.textContent = "Đã sao chép";
            button.classList.add("is-copied");
            window.clearTimeout(timer);
            timer = window.setTimeout(function () {
              label.textContent = originalLabel;
              button.classList.remove("is-copied");
            }, 1800);
          },
          function () {
            // Không sao chép được (quyền trình duyệt): giữ nguyên trạng thái, người dùng có thể tự bôi đen.
          }
        );
      });
    });
  }

  var ACTIVATION_CROCKFORD = /^[0-9A-HJKMNP-TV-Z]{8}$/;
  var ACTIVATION_REQ1 = /^REQ1\.[A-Za-z0-9_-]{20,512}\.[0-9A-Fa-f]{4}$/;

  function normalizeMachineCode(raw) {
    var out = "";
    String(raw || "")
      .toUpperCase()
      .split("")
      .forEach(function (ch) {
        if (ch === "-" || /\s/.test(ch)) return;
        if (ch === "I" || ch === "L") ch = "1";
        else if (ch === "O") ch = "0";
        if (/[0-9A-Z]/.test(ch)) out += ch;
      });
    return out.slice(0, 8);
  }

  function formatMachineCode(code) {
    if (!ACTIVATION_CROCKFORD.test(code)) return "";
    return code.slice(0, 4) + "-" + code.slice(4);
  }

  function normalizeReq1Code(raw) {
    return String(raw || "").replace(/\s+/g, "");
  }

  function req1Checksum(code) {
    var parts = String(code || "").split(".");
    return parts.length === 3 ? parts[2].toUpperCase() : "";
  }

  function crc16Ccitt(ascii) {
    var crc = 0xffff;
    for (var i = 0; i < ascii.length; i += 1) {
      crc ^= (ascii.charCodeAt(i) & 0xff) << 8;
      for (var bit = 0; bit < 8; bit += 1) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc;
  }

  function isValidReq1Code(code) {
    if (!ACTIVATION_REQ1.test(code)) return false;
    var parts = code.split(".");
    if (parts.length !== 3) return false;
    var expected = parseInt(parts[2], 16);
    return crc16Ccitt(parts[1]) === expected;
  }

  function shortReq1Code(code) {
    if (!isValidReq1Code(code)) return "";
    return "REQ1…" + req1Checksum(code);
  }

  function readActivationHash(isReq1) {
    var rawHash = (window.location.hash || "").replace(/^#/, "");
    if (!rawHash) return { target: "", code: "" };
    var qIdx = rawHash.indexOf("?");
    var target = qIdx >= 0 ? rawHash.slice(0, qIdx) : rawHash;
    var paramStr = qIdx >= 0 ? rawHash.slice(qIdx + 1) : "";
    if (qIdx < 0 && rawHash.indexOf("=") >= 0) {
      // Tương thích dạng cũ #may=<mã>: mã vẫn nằm trong fragment, không phải query string.
      paramStr = rawHash;
      target = "kich-hoat";
    }
    if (!paramStr) return { target: target, code: "" };
    try {
      var params = new URLSearchParams(paramStr);
      var raw = params.get("may") || params.get("machine") || "";
      return {
        target: target,
        code: isReq1 ? normalizeReq1Code(raw) : normalizeMachineCode(raw),
      };
    } catch (error) {
      return { target: target, code: "" };
    }
  }

  function initActivationSections() {
    var roots = document.querySelectorAll("[data-activation]");
    if (!roots.length) return;

    Array.prototype.forEach.call(roots, function (root) {
      var productName = root.getAttribute("data-product-name") || "phần mềm HAVS";
      var productCode = root.getAttribute("data-product-code") || "HTS";
      var isReq1 = root.getAttribute("data-activation-mode") === "req1";
      var input = root.querySelector("[data-machine-input]");
      var status = root.querySelector("[data-machine-status]");
      var copyStatus =
        root.querySelector("[data-copy-status]") || document.querySelector("[data-copy-status]");
      var displayEls = root.querySelectorAll("[data-machine-code]");
      var messageEl = root.querySelector("[data-activation-message]");
      var memoEl = root.querySelector("[data-transfer-memo]");
      var copyMachineBtn = root.querySelector("[data-copy-machine]");
      var copyMessageBtn = root.querySelector("[data-copy-message]");
      var copyMemoBtn = root.querySelector("[data-copy-memo]");
      var state = { code: "", fromHash: false };

      function isValid() {
        return isReq1 ? isValidReq1Code(state.code) : ACTIVATION_CROCKFORD.test(state.code);
      }

      function formatted() {
        return isReq1 ? state.code : formatMachineCode(state.code);
      }

      function displayCode() {
        return isReq1 ? shortReq1Code(state.code) : formatMachineCode(state.code);
      }

      function messageText() {
        return (
          "Xin chào HAVS, tôi muốn nhận bản chính thức " +
          productName +
          ". Mã máy: " +
          formatted()
        );
      }

      function memoText() {
        return isReq1 ? productCode + " " + req1Checksum(state.code) : productCode + " " + formatted();
      }

      function setDisabled(button, disabled) {
        if (!button) return;
        button.disabled = disabled;
        button.setAttribute("aria-disabled", disabled ? "true" : "false");
      }

      function updateView() {
        var valid = isValid();
        var shown = valid ? displayCode() : "—";
        Array.prototype.forEach.call(displayEls, function (el) {
          el.textContent = shown;
        });
        if (messageEl) {
          messageEl.textContent = valid
            ? messageText()
            : "Xin chào HAVS, tôi muốn nhận bản chính thức " + productName + ". Mã máy: (chưa có)";
        }
        if (memoEl) {
          memoEl.textContent = valid ? memoText() : productCode + " —";
        }
        setDisabled(copyMachineBtn, !valid);
        setDisabled(copyMessageBtn, !valid);
        setDisabled(copyMemoBtn, !valid);
        if (input) {
          input.setAttribute("aria-invalid", !valid && state.code.length > 0 ? "true" : "false");
        }

        if (status) {
          status.classList.remove("is-valid", "is-error");
          if (valid) {
            status.classList.add("is-valid");
            status.textContent = state.fromHash
              ? "Đã nhận mã máy hợp lệ (" +
                displayCode() +
                "). Bạn có thể sao chép nội dung bên dưới để gửi Zalo hoặc email."
              : "Mã máy hợp lệ (" +
                displayCode() +
                "). Hãy sao chép nội dung bên dưới để gửi Zalo hoặc email.";
          } else if (state.code.length > 0) {
            status.classList.add("is-error");
            status.textContent = isReq1
              ? "Mã máy chưa đúng định dạng REQ1.<dữ liệu>.<4 ký tự hex>. Hãy sao chép nguyên vẹn mã máy từ ứng dụng."
              : "Mã máy cần đủ 8 ký tự (ví dụ K7M2-9QXD), không gồm I, L, O, U. Hãy kiểm tra lại trong ứng dụng.";
          } else {
            status.textContent = isReq1
              ? "Đang chờ mã máy… Mở ứng dụng → Sao chép mã máy (REQ1…) rồi dán vào ô trên."
              : "Đang chờ mã máy… Quét QR từ ứng dụng để điền sẵn, hoặc nhập 8 ký tự ở trên.";
          }
        }
      }

      function flashCopied(button, label) {
        if (!button) return;
        var textEl = button.querySelector("span");
        if (!textEl) return;
        var original = button.getAttribute("data-original-label") || textEl.textContent;
        button.setAttribute("data-original-label", original);
        textEl.textContent = label;
        window.clearTimeout(button._copyTimer);
        button._copyTimer = window.setTimeout(function () {
          textEl.textContent = original;
        }, 1800);
      }

      function bindCopy(button, valueFn) {
        if (!button) return;
        button.addEventListener("click", function () {
          if (!isValid()) return;
          var value = valueFn();
          copyText(value).then(
            function () {
              flashCopied(button, "Đã sao chép");
              if (copyStatus) copyStatus.textContent = "Đã sao chép vào bộ nhớ tạm.";
            },
            function () {
              if (copyStatus) {
                copyStatus.textContent =
                  "Trình duyệt không cho phép sao chép tự động — bạn có thể bôi đen nội dung và sao chép thủ công.";
              }
            }
          );
        });
      }

      bindCopy(copyMachineBtn, formatted);
      bindCopy(copyMessageBtn, messageText);
      bindCopy(copyMemoBtn, memoText);

      function applyRaw(raw, fromHash) {
        var normalized = isReq1 ? normalizeReq1Code(raw) : normalizeMachineCode(raw);
        state.code = normalized;
        state.fromHash = Boolean(fromHash);
        if (input) {
          input.value = isReq1
            ? normalized
            : ACTIVATION_CROCKFORD.test(normalized)
            ? formatMachineCode(normalized)
            : normalized;
        }
        updateView();
      }

      function applyHash(shouldScroll) {
        var parsed = readActivationHash(isReq1);
        if (parsed.target === "kich-hoat" || parsed.code) {
          if (shouldScroll) root.scrollIntoView({ block: "start" });
          if (parsed.code) applyRaw(parsed.code, true);
        }
      }

      if (input) {
        input.addEventListener("input", function () {
          var normalized = isReq1 ? normalizeReq1Code(input.value) : normalizeMachineCode(input.value);
          state.code = normalized;
          state.fromHash = false;
          if (!isReq1) {
            input.value = ACTIVATION_CROCKFORD.test(normalized) ? formatMachineCode(normalized) : normalized;
          }
          updateView();
        });
        input.addEventListener("blur", function () {
          if (isReq1) {
            input.value = state.code;
          } else if (ACTIVATION_CROCKFORD.test(state.code)) {
            input.value = formatMachineCode(state.code);
          }
        });
      }

      window.addEventListener("hashchange", function () {
        applyHash(true);
      });

      var initial = readActivationHash(isReq1);
      if (initial.code) {
        applyRaw(initial.code, true);
      } else {
        updateView();
      }
      if (initial.code || initial.target === "kich-hoat") {
        window.setTimeout(function () {
          root.scrollIntoView({ block: "start" });
        }, 0);
      }
    });
  }

  function initSiteNav() {
    var header = document.querySelector("[data-site-header]");
    if (!header) return;

    var nav = header.querySelector("[data-site-nav]");
    var toggle = header.querySelector("[data-nav-toggle]");
    var dropdown = header.querySelector("[data-dropdown]");
    var trigger = dropdown ? dropdown.querySelector("[data-dropdown-trigger]") : null;
    var firstItem = dropdown ? dropdown.querySelector(".software-item") : null;

    function setDropdown(open) {
      if (!dropdown || !trigger) return;
      dropdown.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
    }

    function closeMobile(returnFocus) {
      if (!header.classList.contains("is-menu-open")) return;
      header.classList.remove("is-menu-open");
      if (toggle) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Mở menu");
        if (returnFocus) toggle.focus();
      }
    }

    if (trigger && dropdown) {
      trigger.addEventListener("click", function () {
        setDropdown(!dropdown.classList.contains("is-open"));
      });
      trigger.addEventListener("keydown", function (event) {
        if (event.key === "ArrowDown" && firstItem) {
          event.preventDefault();
          setDropdown(true);
          firstItem.focus();
        }
      });
      dropdown.addEventListener("focusout", function (event) {
        if (!dropdown.contains(event.relatedTarget)) setDropdown(false);
      });
      dropdown.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && dropdown.classList.contains("is-open")) {
          event.stopPropagation();
          setDropdown(false);
          trigger.focus();
        }
      });
    }

    if (nav) {
      nav.addEventListener("click", function (event) {
        var target = event.target;
        var link = target && target.closest ? target.closest("a") : null;
        if (!link) return;
        setDropdown(false);
        closeMobile(false);
      });
    }

    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = !header.classList.contains("is-menu-open");
        header.classList.toggle("is-menu-open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
      });
      window.addEventListener("resize", function () {
        if (window.innerWidth > 820) {
          closeMobile(false);
          setDropdown(false);
        }
      });
    }

    document.addEventListener("click", function (event) {
      if (dropdown && dropdown.classList.contains("is-open") && !dropdown.contains(event.target)) {
        setDropdown(false);
      }
      if (header.classList.contains("is-menu-open") && !header.contains(event.target)) {
        closeMobile(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (header.classList.contains("is-menu-open")) {
        closeMobile(true);
      } else if (dropdown && dropdown.classList.contains("is-open")) {
        setDropdown(false);
        if (trigger) trigger.focus();
      }
    });
  }

  function pad2(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function hex2(value) {
    var hex = value.toString(16).toUpperCase();
    return hex.length < 2 ? "0" + hex : hex;
  }

  function makeReference(software) {
    var prefix = REF_PREFIX[software] || "HAVS";
    var now = new Date();
    var stamp = String(now.getFullYear()).slice(-2) + pad2(now.getMonth() + 1) + pad2(now.getDate());
    var bytes = [Math.floor(Math.random() * 256), Math.floor(Math.random() * 256)];
    if (window.crypto && window.crypto.getRandomValues) {
      var buffer = new Uint8Array(2);
      window.crypto.getRandomValues(buffer);
      bytes = [buffer[0], buffer[1]];
    }
    return prefix + "-" + stamp + "-" + hex2(bytes[0]) + hex2(bytes[1]);
  }

  function isValidContact(value) {
    var text = String(value || "").trim();
    if (!text) return false;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)) return true;
    var digits = text.replace(/[\s.()\-]/g, "");
    return /^\+?\d{9,15}$/.test(digits);
  }

  function setupFeedbackForm(form) {
    var wrap = form.closest("[data-feedback-wrap]") || form.parentElement;
    var software = form.querySelector('[name="software"]');
    var nameInput = form.querySelector('[name="name"]');
    var contactInput = form.querySelector('[name="contact"]');
    var messageInput = form.querySelector('[name="message"]');
    var websiteInput = form.querySelector('[name="website"]');
    var charCount = form.querySelector("[data-char-count]");
    var zaloButton = form.querySelector("[data-feedback-zalo]");
    var result = wrap ? wrap.querySelector("[data-feedback-result]") : null;
    var resultTitle = wrap ? wrap.querySelector("[data-feedback-result-title]") : null;
    var resultDesc = wrap ? wrap.querySelector("[data-feedback-result-desc]") : null;
    var refEl = wrap ? wrap.querySelector("[data-feedback-ref]") : null;
    var previewEl = wrap ? wrap.querySelector("[data-feedback-preview]") : null;
    var mailtoLink = wrap ? wrap.querySelector("[data-feedback-mailto]") : null;
    var statusEl = wrap ? wrap.querySelector("[data-feedback-status]") : null;
    var copyRefButton = wrap ? wrap.querySelector("[data-feedback-copy-ref]") : null;
    var copyButton = wrap ? wrap.querySelector("[data-feedback-copy]") : null;
    var refLabel = wrap ? wrap.querySelector("[data-feedback-ref-label]") : null;
    var copyLabel = wrap ? wrap.querySelector("[data-feedback-copy-label]") : null;
    var errorKeys = ["software", "type", "contact", "message"];

    if (!software || !contactInput || !messageInput) return;

    function errorNode(key) {
      return form.querySelector('[data-error-for="' + key + '"]');
    }

    function setError(key, message) {
      var node = errorNode(key);
      if (node) node.textContent = message;
      var control = form.querySelector('[name="' + key + '"]');
      if (control) control.setAttribute("aria-invalid", "true");
      if (key === "type") {
        var group = form.querySelector(".field-type");
        if (group) group.setAttribute("aria-invalid", "true");
      }
    }

    function clearError(key) {
      var node = errorNode(key);
      if (node) node.textContent = "";
      var control = form.querySelector('[name="' + key + '"]');
      if (control) control.removeAttribute("aria-invalid");
      if (key === "type") {
        var group = form.querySelector(".field-type");
        if (group) group.removeAttribute("aria-invalid");
      }
    }

    function clearAllErrors() {
      errorKeys.forEach(clearError);
    }

    function updateCharCount() {
      if (charCount) charCount.textContent = messageInput.value.length + " / 1500";
    }

    function getValues() {
      var selected = software.options[software.selectedIndex];
      var typeInput = form.querySelector('input[name="type"]:checked');
      return {
        software: software.value,
        softwareName: selected ? selected.getAttribute("data-name") || selected.textContent.trim() : "",
        type: typeInput ? typeInput.value : "",
        typeLabel: typeInput ? TYPE_LABELS[typeInput.value] || "Khác" : "",
        name: nameInput ? nameInput.value.trim() : "",
        contact: contactInput.value.trim(),
        message: messageInput.value.trim(),
        website: websiteInput ? websiteInput.value : ""
      };
    }

    function validate() {
      clearAllErrors();
      var values = getValues();
      var firstInvalid = null;

      if (values.website) {
        return { valid: false, values: values, firstInvalid: null };
      }
      if (!values.software) {
        setError("software", "Vui lòng chọn phần mềm bạn muốn phản hồi.");
        firstInvalid = firstInvalid || software;
      }
      if (!values.type) {
        setError("type", "Vui lòng chọn loại phản hồi.");
        firstInvalid = firstInvalid || form.querySelector('input[name="type"]');
      }
      if (!values.contact) {
        setError("contact", "Nhập email hoặc số Zalo để HAVS trả lời bạn.");
        firstInvalid = firstInvalid || contactInput;
      } else if (!isValidContact(values.contact)) {
        setError("contact", "Thông tin liên hệ chưa đúng — nhập email hợp lệ hoặc số Zalo 9–15 chữ số.");
        firstInvalid = firstInvalid || contactInput;
      }
      if (values.message.length < 10) {
        setError("message", "Nội dung cần ít nhất 10 ký tự để HAVS nắm rõ vấn đề.");
        firstInvalid = firstInvalid || messageInput;
      } else if (values.message.length > 1500) {
        setError("message", "Nội dung tối đa 1.500 ký tự.");
        firstInvalid = firstInvalid || messageInput;
      }

      return { valid: !firstInvalid, values: values, firstInvalid: firstInvalid };
    }

    function buildPayload(values) {
      var reference = makeReference(values.software);
      var softwareName = values.softwareName || "Không xác định";
      var subject = "[HAVS][" + softwareName + "][" + reference + "] " + values.typeLabel;
      var pageUrl = window.location.href.split("#")[0];
      var lines = [
        "Mã tham chiếu: " + reference,
        "Phần mềm: " + softwareName,
        "Loại phản hồi: " + values.typeLabel,
        "Người gửi: " + (values.name || "Không cung cấp"),
        "Liên hệ: " + values.contact,
        "",
        "Nội dung:",
        values.message,
        "",
        "— Gửi từ " + pageUrl
      ];
      var body = lines.join("\r\n");
      return {
        ref: reference,
        subject: subject,
        body: body,
        text: "Tiêu đề: " + subject + "\r\n\r\n" + body,
        mailto: "mailto:" + EMAIL_TO + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body)
      };
    }

    function showResult(payload, mode) {
      if (!result) return;
      if (refEl) refEl.textContent = payload.ref;
      if (previewEl) previewEl.textContent = payload.text;
      if (mailtoLink) mailtoLink.href = payload.mailto;
      if (resultTitle) {
        resultTitle.textContent = mode === "zalo" ? "Phản hồi đã sẵn sàng để gửi qua Zalo" : "Phản hồi đã sẵn sàng để gửi";
      }
      if (resultDesc) {
        resultDesc.textContent =
          mode === "zalo"
            ? "Hãy dán nội dung vào cuộc trò chuyện Zalo 0982 958 730 kèm mã tham chiếu để HAVS trả lời đúng phản hồi."
            : "Ứng dụng email của bạn sẽ mở với nội dung soạn sẵn. Nếu không thấy mở, bấm “Mở email” hoặc sao chép nội dung và gửi tới " + EMAIL_TO + ".";
      }
      if (statusEl) statusEl.textContent = "";
      if (refLabel) refLabel.textContent = "Sao chép mã";
      if (copyLabel) copyLabel.textContent = "Sao chép nội dung";
      result.dataset.ref = payload.ref;
      result.dataset.text = payload.text;
      result.hidden = false;
      window.setTimeout(function () {
        result.focus();
      }, 0);
    }

    function copyWithFeedback(value, labelEl, button, doneLabel, statusText) {
      copyText(value).then(
        function () {
          if (statusEl) statusEl.textContent = statusText;
          if (!labelEl) return;
          var original = labelEl.getAttribute("data-original-label") || labelEl.textContent;
          labelEl.setAttribute("data-original-label", original);
          labelEl.textContent = doneLabel;
          window.clearTimeout(button._copyTimer);
          button._copyTimer = window.setTimeout(function () {
            labelEl.textContent = original;
          }, 1800);
        },
        function () {
          if (statusEl) statusEl.textContent = "Không sao chép tự động được — hãy bôi đen nội dung và sao chép thủ công.";
        }
      );
    }

    function handleEdit(event) {
      var target = event.target;
      if (!target) return;
      if (target.name === "message") updateCharCount();
      if (errorKeys.indexOf(target.name) !== -1) clearError(target.name);
      if (result && !result.hidden) {
        result.hidden = true;
        if (statusEl) statusEl.textContent = "";
      }
    }

    form.addEventListener("input", handleEdit);
    form.addEventListener("change", handleEdit);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var check = validate();
      if (!check.valid) {
        if (check.firstInvalid && check.firstInvalid.focus) check.firstInvalid.focus();
        return;
      }
      var payload = buildPayload(check.values);
      showResult(payload, "email");
      try {
        window.location.href = payload.mailto;
      } catch (error) {
        // Trình duyệt chặn mở mailto: người dùng vẫn có nút “Mở email” trong kết quả.
      }
    });

    if (zaloButton) {
      zaloButton.addEventListener("click", function () {
        var check = validate();
        if (!check.valid) {
          if (check.firstInvalid && check.firstInvalid.focus) check.firstInvalid.focus();
          return;
        }
        var payload = buildPayload(check.values);
        showResult(payload, "zalo");
        copyWithFeedback(payload.text, null, zaloButton, "", "Đã sao chép nội dung — hãy dán vào Zalo.");
        window.open(ZALO_URL, "_blank", "noopener");
      });
    }

    if (copyRefButton) {
      copyRefButton.addEventListener("click", function () {
        if (!result || !result.dataset.ref) return;
        copyWithFeedback(result.dataset.ref, refLabel, copyRefButton, "Đã sao chép", "Đã sao chép mã tham chiếu.");
      });
    }

    if (copyButton) {
      copyButton.addEventListener("click", function () {
        if (!result || !result.dataset.text) return;
        copyWithFeedback(result.dataset.text, copyLabel, copyButton, "Đã sao chép", "Đã sao chép nội dung phản hồi.");
      });
    }

    updateCharCount();
  }

  function initFeedbackForms() {
    var forms = document.querySelectorAll("[data-feedback-form]");
    if (!forms.length) return;
    Array.prototype.forEach.call(forms, setupFeedbackForm);
  }

  ready(function () {
    initSiteNav();
    initCopyButtons();
    initActivationSections();
    initFeedbackForms();
  });
})();
