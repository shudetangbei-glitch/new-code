(function () {
  const PUBLIC_BASE = "https://shudetangbei-glitch.github.io/new-code/";

  function fileName(file) {
    if (file) return String(file).replace(/^\.\//, "");
    const last = (location.pathname.split("/").pop() || "").split("?")[0];
    return /\.html?$/i.test(last) ? last : "";
  }

  function publicUrl(file) {
    return PUBLIC_BASE + fileName(file);
  }

  function toast(message) {
    let el = document.getElementById("shareToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "shareToast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  function copyFallback(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (_) {}
    area.remove();
    return ok;
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    return copyFallback(text);
  }

  async function share(file, label) {
    const url = publicUrl(file);
    const ok = await copyText(url);
    const name = label ? label + "的" : "";
    toast(ok ? "已复制" + name + "网址" : "复制失败，请手动复制");
    if (!ok) window.prompt("请复制这个网址发给别人", url);
    return url;
  }

  function ensureStyle() {
    if (document.getElementById("shareLinkStyle")) return;
    const style = document.createElement("style");
    style.id = "shareLinkStyle";
    style.textContent = [
      ".share-btn{appearance:none;border:1px solid rgba(127,127,127,.35);background:rgba(255,255,255,.12);color:inherit;border-radius:999px;padding:8px 12px;font:600 13px/1.2 inherit;cursor:pointer;white-space:nowrap}",
      ".share-btn:active{transform:scale(.98)}",
      ".share-row{display:flex;justify-content:center;margin-top:10px}",
      "#shareToast{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%) translateY(12px);background:#1f1c18;color:#fff;padding:10px 14px;border-radius:999px;font:600 13px/1.3 -apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;z-index:2147483646;max-width:calc(100vw - 32px);text-align:center}",
      "#shareToast.show{opacity:1;transform:translateX(-50%) translateY(0)}"
    ].join("");
    document.head.appendChild(style);
  }

  function bind(root) {
    (root || document).querySelectorAll("[data-share-url]").forEach(function (btn) {
      if (btn.dataset.shareBound) return;
      btn.dataset.shareBound = "1";
      btn.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        share(btn.getAttribute("data-share-url") || "", btn.getAttribute("data-share-label") || "");
      });
    });
  }

  function boot() {
    ensureStyle();
    bind(document);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.BeiShare = { share: share, publicUrl: publicUrl, bind: bind };
})();
