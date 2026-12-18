    (function () {
  var nonce = document.currentScript ? document.currentScript.getAttribute("data-nonce") : "";
  if (nonce) {
    window.CAP_SCRIPT_NONCE = nonce;
    window.CAP_CSS_NONCE = nonce;
  }
  window.CAP_CUSTOM_WASM_URL = "/cap/assets/cap_wasm_bg.wasm";
  window.CAP_CUSTOM_HASHWX_URL = "/cap/assets/hashwx.wasm";
})();