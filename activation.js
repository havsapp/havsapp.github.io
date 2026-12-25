// Trang kích hoạt bản chính thức Havs Text Search: đọc mã máy từ #may=,
// hiển thị nội dung soạn sẵn, cập nhật nội dung chuyển khoản và sao chép.
// Không lưu trữ, không gọi mạng.
(function () {
  "use strict";

  var CROCKFORD = /^[0-9A-HJKMNP-TV-Z]{8}$/;

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  function normalizeMachine(raw) {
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

  function formatMachine(code) {
    if (!CROCKFORD.test(code)) return "";
    return code.slice(0, 4) + "-" + code.slice(4);
  }

  function readHashMachine() {
    function fromString(text) {
      if (!text) return "";
      var params;
      try {
        params = new URLSearchParams(text.replace(/^[#?]/, ""));
      } catch (error) {
        return "";
      }
      var raw = params.get("may") || params.get("machine") || "";
      return normalizeMachine(raw);
    }
    return fromString(window.location.hash) || fromString(window.location.search);
  }

  function copyText(value) {
    if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value);
    }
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

  function setupActivationPage() {
    var root = document.querySelector("[data-activation-page]");
    if (!root) return;

    var input = root.querySelector("[data-machine-input]");
    var status = root.querySelector("[data-machine-status]");
    var copyStatus = document.querySelector("[data-copy-status]");
    var displayEls = root.querySelectorAll("[data-machine-code]");
    var messageEl = root.querySelector("[data-activation-message]");
    var memoEl = root.querySelector("[data-transfer-memo]");
    var copyMachineBtn = root.querySelector("[data-copy-machine]");
    var copyMessageBtn = root.querySelector("[data-copy-message]");
    var copyMemoBtn = root.querySelector("[data-copy-memo]");
    var timer = null;

    var state = { code: "", fromHash: false };

    function isValid() {
      return CROCKFORD.test(state.code);
    }

    function formatted() {
      return formatMachine(state.code);
    }

    function messageText() {
      return (
        "Xin chào HAVS, tôi muốn nhận bản chính thức Havs Text Search. Mã máy: " +
        formatted()
      );
    }

    function memoText() {
      return "HTS " + formatted();
    }

    function setDisabled(button, disabled) {
      if (!button) return;
      button.disabled = disabled;
      button.setAttribute("aria-disabled", disabled ? "true" : "false");
    }

    function updateView() {
      var valid = isValid();
      var shown = valid ? formatted() : "—";
      Array.prototype.forEach.call(displayEls, function (el) {
        el.textContent = shown;
      });
      if (messageEl) {
        messageEl.textContent = valid ? messageText() : "Xin chào HAVS, tôi muốn nhận bản chính thức Havs Text Search. Mã máy: (chưa có)";
      }
      if (memoEl) {
        memoEl.textContent = valid ? memoText() : "HTS —";
      }
      setDisabled(copyMachineBtn, !valid);
      setDisabled(copyMessageBtn, !valid);
      setDisabled(copyMemoBtn, !valid);

      if (status) {
        status.classList.remove("is-valid", "is-error");
        if (valid) {
          status.classList.add("is-valid");
          status.textContent = state.fromHash
            ? "Đã nhận mã máy từ ứng dụng: " + formatted() + ". Bạn có thể sao chép nội dung bên dưới để gửi Zalo."
            : "Mã máy hợp lệ: " + formatted() + ". Hãy sao chép nội dung bên dưới để gửi Zalo.";
        } else if (state.code.length > 0) {
          status.classList.add("is-error");
          status.textContent =
            "Mã máy cần đủ 8 ký tự (ví dụ K7M2-9QXD), không gồm I, L, O, U. Hãy kiểm tra lại trong ứng dụng.";
        } else {
          status.textContent =
            "Đang chờ mã máy… Quét QR từ ứng dụng để điền sẵn, hoặc nhập 8 ký tự ở trên.";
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
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        textEl.textContent = original;
      }, 1800);
    }

    function bindCopy(button, valueFn, label) {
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
            if (copyStatus)
              copyStatus.textContent =
                "Trình duyệt không cho phép sao chép tự động — bạn có thể bôi đen nội dung và sao chép thủ công.";
          }
        );
      });
    }

    bindCopy(copyMachineBtn, formatted, "Đã sao chép");
    bindCopy(copyMessageBtn, messageText, "Đã sao chép");
    bindCopy(copyMemoBtn, memoText, "Đã sao chép");

    function applyRaw(raw, fromHash) {
      var normalized = normalizeMachine(raw);
      state.code = normalized;
      state.fromHash = Boolean(fromHash);
      if (input) {
        input.value = CROCKFORD.test(normalized) ? formatMachine(normalized) : normalized;
      }
      updateView();
    }

    if (input) {
      input.addEventListener("input", function () {
        var normalized = normalizeMachine(input.value);
        state.code = normalized;
        state.fromHash = false;
        // Định dạng lại khi đã đủ 8 ký tự hợp lệ để dễ đọc.
        input.value = CROCKFORD.test(normalized) ? formatMachine(normalized) : normalized;
        updateView();
      });
      input.addEventListener("blur", function () {
        if (CROCKFORD.test(state.code)) input.value = formatMachine(state.code);
      });
    }

    window.addEventListener("hashchange", function () {
      var fromHash = readHashMachine();
      if (fromHash) applyRaw(fromHash, true);
    });

    var initial = readHashMachine();
    if (initial) {
      applyRaw(initial, true);
    } else {
      updateView();
    }
  }

  ready(setupActivationPage);
})();
