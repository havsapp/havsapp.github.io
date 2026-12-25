// Tương tác nhỏ, không phụ thuộc thư viện: nút sao chép SHA-256.
(function () {
  "use strict";

  function initCopyButtons() {
    var buttons = document.querySelectorAll("[data-copy]");
    if (!buttons.length) return;

    var canCopy = window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText;

    Array.prototype.forEach.call(buttons, function (button) {
      if (!canCopy) return;
      button.hidden = false;

      var originalLabel = button.querySelector("[data-copy-label]");
      var timer = null;

      button.addEventListener("click", function () {
        var value = button.getAttribute("data-copy") || "";
        navigator.clipboard.writeText(value).then(
          function () {
            if (!originalLabel) return;
            originalLabel.textContent = "Đã sao chép";
            button.classList.add("is-copied");
            window.clearTimeout(timer);
            timer = window.setTimeout(function () {
              originalLabel.textContent = "Sao chép";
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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCopyButtons);
  } else {
    initCopyButtons();
  }
})();
