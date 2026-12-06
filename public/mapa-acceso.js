/* Mapa de valores: popup de venta (páginas de mercado) y formulario de pedido de acceso.
   Uso en una página de barrio:  <script src="/mapa-acceso.js" defer data-barrio="Almagro" data-popup></script>
   Uso en la landing:            <div data-mapa-form></div> + <script src="/mapa-acceso.js" defer></script>
   Los pedidos se guardan en la tabla pedidos_mapa de Supabase (supabase/pedidos_mapa.sql). */
(function () {
  var me = document.currentScript;
  var BARRIO = (me && me.dataset.barrio) || "";
  var VIDEO = "/media/mapa-de-valores.mp4", POSTER = "/media/mapa-de-valores.jpg";
  var K_VISTO = "mapa_popup_visto", K_PEDIDO = "mapa_pedido";
  var BARRIOS = ["Villa Crespo", "Almagro", "Caballito"];

  var css = "" +
    ".mv-ov{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.62);display:grid;place-items:center;padding:16px;opacity:0;transition:opacity .25s}" +
    ".mv-ov.on{opacity:1}.mv-ov[hidden]{display:none}" +
    ".mv-box{position:relative;width:min(1040px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#1b2320;border-radius:14px;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);box-shadow:0 24px 60px rgba(0,0,0,.35);font-family:Hind,'Segoe UI',system-ui,sans-serif}" +
    ".mv-media{background:#0b0b0b;color:#fff;padding:26px 26px 22px;display:flex;flex-direction:column;gap:16px}" +
    ".mv-media video{width:100%;aspect-ratio:16/9;border-radius:8px;background:#000;display:block}" +
    ".mv-kick{color:#e4d2b0;font-weight:600;font-size:14px}" +
    ".mv-media h2{font-size:clamp(24px,2.6vw,32px);line-height:1.08;margin:0;font-weight:700;color:#fff;text-wrap:balance}" +
    ".mv-li{list-style:none;margin:0;padding:0;display:grid;gap:8px;font-size:15px;color:#e8e8e8}" +
    ".mv-li li{display:flex;gap:10px;line-height:1.4}.mv-li li::before{content:'';flex:none;width:7px;height:7px;margin-top:8px;border-radius:50%;background:#e4d2b0}" +
    ".mv-side{padding:26px 26px 22px;display:flex;flex-direction:column;gap:12px}" +
    ".mv-side h3{font-size:21px;line-height:1.15;margin:0;color:#135d4e}" +
    ".mv-p{margin:0;font-size:15px;color:#5d6a65;line-height:1.5}" +
    ".mv-price{display:block;line-height:1.5;padding:10px 12px;border-radius:8px;background:#f6efdd;font-size:14px;color:#5a4a26}.mv-price b{font-size:14px;color:#1b2320}" +
    ".mv-f{display:grid;gap:10px}.mv-f label{display:grid;gap:4px;font-size:13px;color:#5d6a65}" +
    ".mv-f input,.mv-f select{font:inherit;font-size:16px;color:#1b2320;padding:9px 11px;min-height:44px;border:1px solid #d4d9d6;border-radius:8px;background:#fff;width:100%}" +
    ".mv-f input:focus,.mv-f select:focus{outline:2px solid #135d4e;outline-offset:1px;border-color:#135d4e}" +
    ".mv-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}" +
    ".mv-ck{display:flex!important;grid-template-columns:none;align-items:flex-start;gap:8px!important;font-size:13px}.mv-ck input{width:18px;min-height:18px;margin-top:2px;flex:none}" +
    ".mv-go{min-height:48px;border:0;border-radius:999px;background:#135d4e;color:#fff;font:700 16px Hind,sans-serif;cursor:pointer}.mv-go:hover{background:#0f4d40}.mv-go:disabled{opacity:.6;cursor:default}" +
    ".mv-go:focus-visible,.mv-x:focus-visible,.mv-more:focus-visible{outline:2px solid #a8812f;outline-offset:2px}" +
    ".mv-err{color:#b5523b;font-size:14px;min-height:1px;margin:0}" +
    ".mv-ok{padding:16px;border-radius:10px;background:#e3efeb;color:#135d4e;font-size:15px;line-height:1.5}.mv-ok b{display:block;font-size:18px;margin-bottom:4px}" +
    ".mv-more{color:#135d4e;font-weight:600;font-size:14px;text-decoration:none}.mv-more:hover{text-decoration:underline}" +
    ".mv-x{position:absolute;top:10px;right:10px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#1b2320;font-size:22px;line-height:1;cursor:pointer;z-index:2}" +
    ".mv-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}" +
    "@media(max-width:820px){.mv-box{grid-template-columns:1fr}.mv-media,.mv-side{padding:20px 18px}.mv-ov{padding:0;place-items:end center}.mv-box{max-height:100vh;border-radius:14px 14px 0 0}}" +
    "@media(max-width:420px){.mv-2{grid-template-columns:1fr}}" +
    "@media(prefers-reduced-motion:reduce){.mv-ov{transition:none}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function el(h) { var d = document.createElement("div"); d.innerHTML = h.trim(); return d.firstChild; }

  /* ---------- formulario ---------- */
  function form(box, barrio, origen) {
    var opts = BARRIOS.map(function (b) { return '<option' + (b === barrio ? " selected" : "") + ">" + b + "</option>"; }).join("") + "<option>Otro barrio</option>";
    box.innerHTML =
      '<form class="mv-f" novalidate>' +
      '<label>Nombre y apellido<input name="nombre" autocomplete="name" required maxlength="80"></label>' +
      '<div class="mv-2"><label>Email<input name="email" type="email" autocomplete="email" required maxlength="254"></label>' +
      '<label>WhatsApp<input name="telefono" type="tel" autocomplete="tel" inputmode="tel" placeholder="11 1234 5678" maxlength="30"></label></div>' +
      '<div class="mv-2"><label>Me dedico a<select name="perfil"><option>Soy agente inmobiliario</option><option>Tengo una inmobiliaria</option><option>Tasaciones</option><option>Invierto en propiedades</option><option>Quiero vender o comprar</option><option>Otro</option></select></label>' +
      '<label>Barrio que me interesa<select name="barrio">' + opts + "</select></label></div>" +
      '<label class="mv-hp" aria-hidden="true">Web<input name="web" tabindex="-1" autocomplete="off"></label>' +
      '<label class="mv-ck"><input type="checkbox" name="ok">Acepto que Nexia use estos datos para contactarme por este pedido.</label>' +
      '<p class="mv-err" role="alert"></p>' +
      '<button class="mv-go" type="submit">Consultar acceso</button></form>';
    var f = box.querySelector("form"), err = f.querySelector(".mv-err"), go = f.querySelector(".mv-go");
    f.addEventListener("submit", function (e) {
      e.preventDefault(); err.textContent = "";
      var d = { nombre: f.nombre.value.trim(), email: f.email.value.trim().toLowerCase(), telefono: f.telefono.value.trim(), perfil: f.perfil.value, barrio: f.barrio.value, origen: origen };
      if (d.nombre.length < 2) { err.textContent = "Contanos tu nombre."; f.nombre.focus(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) { err.textContent = "Revisá el email: parece incompleto."; f.email.focus(); return; }
      if (d.telefono && !/^[+\d][\d\s().-]{5,}$/.test(d.telefono)) { err.textContent = "Revisá el WhatsApp: solo números."; f.telefono.focus(); return; }
      if (!f.ok.checked) { err.textContent = "Para enviar el pedido, aceptá el uso de tus datos."; return; }
      if (f.web.value) { listo(box, d.nombre); return; }
      var C = window.APP_CONFIG || {};
      if (!C.SUPABASE_URL) { err.textContent = "No se pudo enviar. Probá de nuevo en un rato."; return; }
      go.disabled = true; go.textContent = "Enviando…";
      fetch(C.SUPABASE_URL + "/rest/v1/pedidos_mapa", {
        method: "POST",
        headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + C.SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(d)
      }).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        ls(K_PEDIDO, d.email); listo(box, d.nombre);
      }).catch(function () {
        err.textContent = "No se pudo enviar. Revisá tu conexión y probá de nuevo.";
        go.disabled = false; go.textContent = "Quiero acceso";
      });
    });
  }
  function listo(box, nombre) {
    var n = (nombre || "").split(/\s+/)[0];
    box.innerHTML = '<div class="mv-ok" role="status"><b>¡Gracias' + (n ? ", " + n.replace(/[<>&"']/g, "") : "") + "!</b>Recibí tu pedido. Te escribo a la brevedad para contarte cómo acceder al Mapa de valores.</div>";
  }

  /* ---------- popup ---------- */
  var ov = null, last = null;
  function build() {
    var b = BARRIO || "tu barrio";
    ov = el(
      '<div class="mv-ov" hidden role="dialog" aria-modal="true" aria-labelledby="mv-t">' +
      '<div class="mv-box"><button class="mv-x" type="button" aria-label="Cerrar">×</button>' +
      '<div class="mv-media"><span class="mv-kick">Nuevo · Mapa de valores</span>' +
      '<h2 id="mv-t">Todo el mercado de ' + b + ", cuadra por cuadra</h2>" +
      '<video controls muted playsinline preload="none" poster="' + POSTER + '"><source src="' + VIDEO + '" type="video/mp4"></video>' +
      '<ul class="mv-li"><li>Valor del m² de cada cuadra, por tipo de propiedad</li><li>Filtros por ambientes, antigüedad, m², precio y amenities</li>' +
      "<li>Los avisos que piden menos que sus vecinos y los que llevan más tiempo publicados</li><li>Comparables para tasar e informe listo para tu cliente</li></ul></div>" +
      '<div class="mv-side"><h3>Pedí tu acceso</h3>' +
      '<p class="mv-p">El informe te da el resumen. El Mapa de valores es la herramienta interactiva para explorar cada aviso en venta del barrio y armar tus propias comparaciones.</p>' +
      '<div class="mv-price"><b>Acceso por consulta.</b> Dejame tus datos y te escribo para coordinarlo.</div>' +
      '<div class="mv-fb"></div><a class="mv-more" href="/mapa-de-valores">Conocé todo lo que hace →</a></div></div></div>');
    document.body.appendChild(ov);
    if (ls(K_PEDIDO)) listo(ov.querySelector(".mv-fb"), ""); else form(ov.querySelector(".mv-fb"), BARRIO, "Popup " + (BARRIO || "web"));
    ov.querySelector(".mv-x").onclick = cerrar;
    ov.addEventListener("click", function (e) { if (e.target === ov) cerrar(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && ov && !ov.hidden) cerrar(); });
  }
  function abrir(auto) {
    if (!ov) build();
    if (!ov.hidden) return;
    last = document.activeElement; ls(K_VISTO, String(Date.now()));
    ov.hidden = false; document.body.style.overflow = "hidden";
    requestAnimationFrame(function () { ov.classList.add("on"); });
    var v = ov.querySelector("video");
    if (!auto && v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    setTimeout(function () { ov.querySelector(".mv-x").focus(); }, 40);
  }
  function cerrar() {
    ov.classList.remove("on"); ov.hidden = true; document.body.style.overflow = "";
    var v = ov.querySelector("video"); if (v) v.pause();
    if (last && last.focus) last.focus();
  }
  window.MapaValores = { abrir: abrir };

  function init() {
    document.querySelectorAll("[data-mapa-form]").forEach(function (b) {
      if (ls(K_PEDIDO)) listo(b, ""); else form(b, b.dataset.barrio || "", "Landing");
    });
    document.addEventListener("click", function (e) { var t = e.target.closest("[data-mapa]"); if (t) { e.preventDefault(); abrir(false); } });
    if (!me || !me.hasAttribute("data-popup")) return;
    // se abre solo una vez cada 3 días: a los 35 s o al pasar la mitad de la página
    var visto = +ls(K_VISTO) || 0;
    if (ls(K_PEDIDO) || Date.now() - visto < 3 * 864e5) return;
    var hecho = false;
    function auto() {
      if (hecho) return;
      var g = document.getElementById("gt"); if (g && !g.hidden) return;
      hecho = true; window.removeEventListener("scroll", onS); abrir(true);
    }
    function onS() { var h = document.documentElement; if ((h.scrollTop + innerHeight) / h.scrollHeight > 0.55) auto(); }
    window.addEventListener("scroll", onS, { passive: true });
    setTimeout(auto, 35000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
