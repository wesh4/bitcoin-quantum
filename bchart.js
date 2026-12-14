/* Bitcoin Quantum — BLINKO chart.
   The chart from the BLINKO artifact (same code, indicators, presets, drawing tools, layers and look), ported into
   Bitcoin Quantum and fed by Bitcoin Quantum's own data: Crypto.com live candles through your connector, Twelve Data
   history lined up to them, and the 5- and 15-minute forecast windows of Bitcoin Quantum's engines. BLINKO is unchanged.
   GENERATED FILE: the chart code between the adapter and the boot section is copied from BLINKO by a build script.
   Uses TradingView Lightweight Charts 4.2.0 (Apache-2.0, https://www.tradingview.com/lightweight-charts/), loaded the
   same way BLINKO loads it. Polymarket-only parts of BLINKO (odds panel, price to beat, settle minute, AI read) are left out. */
(() => {
const BQ = window.BQ;
const MARKUP = "<div class=\"chartbar\">\n  <div class=\"tfs\" id=\"bk-tfs\" role=\"tablist\"></div>\n  <div class=\"tools\">\n    <button class=\"tb\" id=\"bk-fsbtn2\" aria-label=\"Full screen\" title=\"Full screen\">\u26f6 Full</button><button class=\"tb aib\" id=\"bk-fcbtn\">Forecast</button><button class=\"tb\" id=\"bk-drawbtn\">\u270f\ufe0f Draw</button><button class=\"tb\" id=\"bk-livebtn\">Live \u25b8</button><button class=\"tb aib\" id=\"bk-indbtn\">\u0192x Indicators</button><button class=\"tb\" id=\"bk-layersbtn\">Layers &amp; tools</button>\n  </div>\n  <div class=\"drawbar\" id=\"bk-drawbar\" hidden>\n    <button class=\"tb\" id=\"bk-dtpen\">\u270e Pen</button><button class=\"tb\" id=\"bk-dtline\">\u2014 Line</button>\n    <span class=\"pcols\" id=\"bk-pcols\"></span>\n    <button class=\"tb\" id=\"bk-dtundo\">\u21b6 Undo</button><button class=\"tb\" id=\"bk-dtclear\">Clear</button><button class=\"tb primary\" id=\"bk-dtdone\">Done</button>\n  </div>\n  <div class=\"layers\" id=\"bk-layers\">\n    <label class=\"tg\"><input type=\"checkbox\" id=\"bk-tgZones\">Zones</label>\n    <label class=\"tg\"><input type=\"checkbox\" id=\"bk-tgSig\">Signals</label>\n    <label class=\"tg\"><input type=\"checkbox\" id=\"bk-tgBeat\">Window open line</label>\n    <label class=\"tg\"><input type=\"checkbox\" id=\"bk-tgWin\">Forecast window</label>\n    <label class=\"tg\"><input type=\"checkbox\" id=\"bk-tgVol\">Volume</label>\n    <button class=\"tb\" id=\"bk-clrlines\">Clear lines</button><button class=\"tb\" id=\"bk-fitbtn\">Fit all</button><button class=\"tb\" id=\"bk-fsbtn\">Full screen</button>\n  </div>\n  <div class=\"indp\" id=\"bk-indp\">\n    <div class=\"indtabs\" id=\"bk-indtabs\" role=\"tablist\"><button data-v=\"set\" class=\"on\">Indicators</button><button data-v=\"learn\">\ud83d\udcd6 Learn what they mean</button></div>\n    <div id=\"bk-indsetv\">\n    <h3>Quick setups</h3>\n    <div class=\"presets\" id=\"bk-presetbtns\"></div>\n    <div class=\"sub\" id=\"bk-presethint\" style=\"margin:6px 0 12px\"></div>\n    <div style=\"display:flex;justify-content:space-between;align-items:center\"><h3>Chart style</h3><button class=\"tb\" id=\"bk-indnone\">No indicators</button></div>\n    <div class=\"styles\" id=\"bk-stylebtns\"></div>\n    <h3 style=\"margin-top:14px\">On the price chart</h3>\n    <div id=\"bk-indlist\"></div>\n    <h3 style=\"margin-top:12px\">Lower panel <span style=\"text-transform:none;letter-spacing:0;font-weight:500\">(a small chart under the price)</span></h3>\n    <div class=\"styles\" id=\"bk-panebtns\"></div>\n    <div class=\"sub\" id=\"bk-panehint\" style=\"margin-top:6px\"></div>\n    </div>\n    <div id=\"bk-indlearn\" hidden></div>\n    <button class=\"tb\" id=\"bk-inddone\" style=\"width:100%;margin-top:12px;min-height:44px\">Done</button>\n  </div>\n  <div class=\"indset\" id=\"bk-indset\" hidden></div>\n  <div class=\"fcmsg\" id=\"bk-fcmsg\" hidden></div>\n  <div class=\"beatbar\"><span class=\"sub\">Forecast window</span><span class=\"tfs bkwin\" id=\"bk-winsel\"><button data-w=\"5\">5m</button><button data-w=\"15\">15m</button></span><span class=\"sub\" id=\"bk-cbeatinfo\"></span></div>\n</div>\n<div class=\"bigfig\" id=\"bk-bigfig\">\n  <div class=\"indlegend\" id=\"bk-indlegend\"></div>\n  <div class=\"ohlc\" id=\"bk-ohlc\"><b id=\"bk-ohlcsym\">BTCUSD</b> <span id=\"bk-ohlctf\">1m</span><span id=\"bk-tfsrcw\"> \u00b7 <span id=\"bk-tfsrc\">Crypto.com</span></span><br><span id=\"bk-ohlcv\">\u2014</span></div>\n  <div class=\"wm\">LODESTAR</div>\n  <div id=\"bk-lw\"></div><div id=\"bk-lwosc\"></div><div class=\"indlegend osclegend\" id=\"bk-osclegend\"></div><canvas id=\"bk-chart\"></canvas><canvas id=\"bk-zones\"></canvas><div id=\"bk-penpad\" aria-label=\"Drawing area\"></div>\n  <button class=\"fsx\" id=\"bk-fsexit\">\u2715 Exit full screen</button><button class=\"fsx fsrot\" id=\"bk-fsrot\">\u21bb Horizontal</button>\n  <div class=\"drawhint\" id=\"bk-drawhint\">Tap the chart where you want the line</div>\n</div>\n<div class=\"rngbar\"><div class=\"tfs\" id=\"bk-rngs\" aria-label=\"Time range\"></div><span class=\"sub\" id=\"bk-rngsrc\">Candles: Crypto.com live through your connector, deeper history from Twelve Data lined up to it</span></div>\n\n<div class=\"legend\"><span><i style=\"background:#26a69a\"></i>Long signal</span><span><i style=\"background:#ef5350\"></i>Short signal</span><span><i style=\"background:rgba(255,59,59,.35)\"></i>Supply</span><span><i style=\"background:rgba(34,197,94,.35)\"></i>Demand</span><span><i style=\"background:#ffffff\"></i>Window open</span><span><i style=\"background:#2962ff\"></i>Your lines</span></div>\n";
const CSS = ".bk{color-scheme:dark;--bg:#000000;--panel:#0e0e0f;--panel2:#1a1a1c;--line:#2a2a2d;--ink:#f5f5f5;--mute:#9a9aa0;--cream:#ffffff;--cink:#0a0a0a;--cmute:#6b6b70;--up:#22c55e;--down:#ff3b3b;--warn:#f2c14e;--lime:#ff4a55}\n.bk .wm{position:absolute;left:10px;top:8px;z-index:4;display:flex;align-items:center;gap:5px;opacity:.55;pointer-events:none;font-family:'Archivo Black',Archivo,sans-serif;font-size:11px;letter-spacing:.08em;color:#fff}\n.bk .wm .logo{width:22px;height:22px;filter:none}\n.bk .sub{font-size:12px;color:var(--mute)}\n.bk .pos{color:var(--up)}\n.bk .neg{color:var(--down)}\n.bk .chartbar{display:grid;gap:6px;margin-bottom:8px}\n.bk .tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center}\n.bk .layers{display:none;gap:6px;flex-wrap:wrap;align-items:center;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}\n.bk .layers.open{display:flex}\n@media(max-width:600px){.bk .ohlc{font-size:11px}.bk .ohlc b{font-size:12px}.bk .chartbar .beatbar .sub:first-child{display:none}.bk .tools,.bk .chartbar .tfs{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px}.bk .tools>*{flex:none}.bk .tg{min-height:34px;padding:0 8px;font-size:12px}.bk .tb{min-height:34px;padding:0 9px;font-size:12px}.bk .bigfig .wm{display:none}.bk .bigfig{height:calc(100vh - 230px)}.bk .beatbar input{width:120px}}\n.bk .tg{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:700;min-height:36px;padding:0 10px;border:1px solid var(--line);border-radius:9px;background:var(--panel);cursor:pointer}\n.bk .tg input{accent-color:#e11d2e;width:16px;height:16px}\n.bk .tb{min-height:36px;font-size:13px;padding:0 11px}\n.bk .tb.on{background:#2962ff;border-color:#2962ff;color:#fff}\n.bk .bigfig{position:relative;height:calc(100vh - 190px);min-height:440px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#0b0b0c}\n.bk .bigfig canvas,.bk .bigfig #bk-lw{position:absolute;inset:0;width:100%;height:100%}\n.bk .bigfig:fullscreen{height:100vh;border-radius:0}\n.bk .fsx{display:none;position:absolute;right:70px;bottom:40px;z-index:7;min-height:40px;background:#e11d2e;border-color:#e11d2e;color:#fff}\n.bk .bigfig:fullscreen .fsx,.bk .bigfig:-webkit-full-screen .fsx{display:inline-flex}\n.bk .ohlc{position:absolute;left:8px;top:6px;z-index:5;font-size:12px;max-width:calc(100% - 80px);line-height:1.45;pointer-events:none;color:#d1d4dc;text-shadow:0 1px 2px #000}\n.bk .ohlc b{font-size:13px;color:#fff}\n.bk .bigfig .wm{left:auto;right:74px;top:8px}\n.bk .drawhint{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:6;background:#2962ff;color:#fff;font-size:12px;font-weight:700;padding:5px 10px;border-radius:99px;display:none}\n.bk .rngbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px}\n.bk .rngbar .tfs{margin:0}\n.bk .beatbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}\n.bk .beatbar input{width:150px;min-height:36px;padding:4px 8px;font-size:15px}\n.bk .tb.aib{background:#e11d2e;border-color:#e11d2e;color:#fff}\n.bk .fig{position:relative;height:320px;border-radius:10px;overflow:hidden}\n.bk .fig canvas,.bk #bk-lw{position:absolute;inset:0;width:100%;height:100%}\n.bk #bk-zones{pointer-events:none;z-index:3}\n.bk .tfs{display:flex;gap:4px;overflow-x:auto;margin-bottom:8px;padding-bottom:2px}\n.bk .tfl{flex:none;align-self:center;font-size:11px;color:var(--mute);font-weight:700;padding:0 2px 0 6px}\n.bk .tfs button{flex:none;min-height:36px;padding:0 12px;font-size:13px;background:transparent;border-color:transparent;color:var(--mute)}\n.bk .tfs button[aria-selected=true]{background:var(--panel2);border-color:var(--line);color:var(--ink)}\n.bk .legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mute);margin-top:8px}\n.bk .legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}\n.bk input[type=text],.bk input[type=number]{font:inherit;font-size:16px;background:var(--panel2);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:8px 10px;width:120px;min-height:44px}\n.bk label.f{display:grid;gap:3px;font-size:12px;color:var(--mute);font-weight:600}\n.bk button{font:inherit;font-size:14px;font-weight:700;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);color:var(--ink);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}\n.bk button:disabled{opacity:.45;cursor:default}\n.bk button.up{background:#0f3d22;border-color:#1f7a43;color:#c9f7d9}\n.bk button.down{background:#4a0a0e;border-color:#8a1820;color:#ffd0d4}\n.bk button.on{outline:2px solid var(--ink);outline-offset:1px}\n.bk button.primary{background:var(--up);color:#000000;border-color:var(--up)}\n.bk button.kill{background:#7a0a12;border-color:#e11d2e;color:#ffd0d4}\n.bk button:focus-visible,.bk input:focus-visible{outline:2px solid var(--up);outline-offset:2px}\n.bk .sel{font:inherit;font-size:16px;min-height:44px;background:var(--panel2);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:0 10px}\n@media(max-width:560px){.bk .fig{height:260px}}\n.bk .cc-act.sell{background:#facc15;color:#111}\n.bk .fcmsg{font-size:13px;margin-top:6px}\n@keyframes bkbkfadein{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}\n.bk button{transition:background .2s,border-color .2s,transform .08s}\n.bk button:active{transform:scale(.97)}\n.bk .sub{line-height:1.45}\n.bk .cc-row .sub{font-size:12px;margin-top:2px}\n.bk .indp{display:none;margin-top:8px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}\n.bk .indp.open{display:block;animation:bkfadein .18s ease-out}\n.bk .indp h3{font-size:12px;letter-spacing:.08em;color:var(--mute);margin:4px 0 8px;text-transform:uppercase}\n.bk .indtabs{display:flex;gap:6px;margin-bottom:12px}\n.bk .indtabs button{flex:1;min-height:42px;border-radius:12px;font-size:14px;font-weight:700}\n.bk .indtabs button.on{background:#2962ff;border-color:#2962ff;color:#fff}\n.bk .gear.inrow{display:inline-block;margin-left:6px;padding:0 8px;min-height:26px;font-size:13px;border-radius:8px;vertical-align:middle}\n.bk #bk-indlearn details{border-top:1px solid #1d1d20;padding:2px 0}\n.bk #bk-indlearn details:first-child{border-top:0}\n.bk #bk-indlearn summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;padding:11px 2px;font-weight:700;font-size:15px}\n.bk #bk-indlearn summary::-webkit-details-marker{display:none}\n.bk #bk-indlearn summary::after{content:'\uff0b';margin-left:auto;color:var(--mute);font-weight:400}\n.bk #bk-indlearn details[open] summary::after{content:'\uff0d'}\n.bk #bk-indlearn .lw{padding:0 2px 12px;font-size:14px;line-height:1.5}\n.bk #bk-indlearn .lw p{margin:0 0 8px}\n.bk #bk-indlearn .lw b{color:#fff}\n.bk #bk-indlearn .lw .lk{display:block;font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--mute);margin-top:8px}\n.bk #bk-indlearn .lw ul{margin:4px 0 8px;padding-left:18px}\n.bk #bk-indlearn .lw li{margin:2px 0}\n.bk #bk-indlearn .lsec{font-size:12px;letter-spacing:.08em;color:var(--mute);text-transform:uppercase;margin:14px 0 2px}\n.bk .indp .styles{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}\n.bk .indp .styles::-webkit-scrollbar{display:none}\n.bk .indp .styles button{flex:none;min-height:38px;padding:0 12px;font-size:13px;border-radius:999px}\n.bk .indp .styles button.on{background:#2962ff;border-color:#2962ff;color:#fff}\n.bk .indrow{display:flex;align-items:flex-start;gap:10px;padding:10px 2px;border-top:1px solid #1d1d20;cursor:pointer}\n.bk .indrow:first-of-type{border-top:0}\n.bk .indrow input{margin-top:3px;width:20px;height:20px;accent-color:#2962ff;flex:none}\n.bk .indrow b{display:block;font-size:15px}\n.bk .indrow span{display:block;font-size:12.5px;color:var(--mute);line-height:1.4;margin-top:2px}\n.bk .indrow .sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:middle}\n.bk .indlegend{position:absolute;left:8px;top:48px;z-index:3;font-size:11px;font-weight:700;display:flex;flex-direction:column;align-items:flex-start;gap:3px;max-width:calc(100% - 96px);pointer-events:none}\n.bk .indlegend i{font-style:normal;background:rgba(19,23,34,.78);padding:2px 6px;border-radius:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;line-height:1.35}\n.bk .indlegend .legmore{pointer-events:auto;background:rgba(19,23,34,.78);border:1px solid #2a2e39;color:#d1d4dc;font-size:11px;font-weight:700;min-height:0;padding:2px 8px;border-radius:6px;cursor:pointer}\n.bk .indlegend .gear{pointer-events:auto;background:none;border:0;color:#d1d4dc;font-size:13px;min-height:0;padding:0 2px;cursor:pointer}\n.bk .indset{margin-top:8px;padding:12px;border:1px solid #2a2e39;border-radius:14px;background:#1e222d;animation:bkfadein .18s ease-out}\n.bk .isethd{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}\n.bk .isethd b{font-size:16px}\n.bk .isetgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n.bk .isetgrid input[type=color]{height:40px;padding:2px;width:100%}\n.bk #bk-bigfig{background:#131722;scroll-margin-top:72px}\n.bk .bigfig #bk-lwosc{position:absolute;left:0;right:0;bottom:0;height:0;display:none}\n.bk .bigfig.haspane #bk-lw{height:auto;bottom:27%}\n.bk .bigfig.haspane #bk-lwosc{display:block;height:27%}\n.bk .bigfig .osclegend{display:none;top:calc(73% + 5px)}\n.bk .bigfig.haspane .osclegend{display:flex}\n.bk .bigfig #bk-zones{pointer-events:none}\n.bk #bk-penpad{position:absolute;inset:0;z-index:5;pointer-events:none}\n.bk .bigfig.pen #bk-penpad{pointer-events:auto;touch-action:none;cursor:crosshair}\n.bk .drawbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0 2px;padding:6px;border:1px solid var(--line);border-radius:12px;background:var(--panel)}\n.bk .drawbar .tb.on{background:#2962ff;border-color:#2962ff;color:#fff}\n.bk .pcols{display:flex;gap:6px;margin:0 4px}\n.bk .pcols button{width:28px;height:28px;min-height:28px;padding:0;border-radius:50%;border:2px solid #2a2e39}\n.bk .pcols button.on{border-color:#fff;box-shadow:0 0 0 2px #2962ff}\n@media(max-width:600px){.bk .drawbar{flex-wrap:nowrap;overflow-x:auto}.bk .drawbar>*{flex:none}}\n.bk .sub.stk{display:block;font-size:11px;line-height:1.2;margin-top:2px;font-weight:600}\n.bk{--bg:#060708;--panel:#0d0e11;--panel2:#15161b;--panel3:#1c1d23;--line:rgba(255,255,255,.07);--line2:rgba(255,255,255,.12);\n  --ink:#f2f3f5;--mute:#8d909a;--faint:#5d606a;--up:#3ddc97;--down:#ff5a5f;--warn:#f5b942;--lime:#ff7a7d;\n  --brand:#e5383b;--brand2:#b8141e;--glow:rgba(229,56,59,.32);--seg:#262830;\n  --shadow:inset 0 1px 0 rgba(255,255,255,.045),0 12px 32px -12px rgba(0,0,0,.6);\n  --font:-apple-system,BlinkMacSystemFont,\"SF Pro Text\",Inter,\"Segoe UI\",Roboto,system-ui,sans-serif;\n  --cream:#15161b;--cink:#f2f3f5;--cmute:#8d909a}\n.bk .indp{background:linear-gradient(180deg,rgba(255,255,255,.028),rgba(255,255,255,.006)),var(--panel);border:1px solid var(--line);border-radius:20px;box-shadow:var(--shadow)}\n.bk .sub{color:var(--mute)}\n.bk label.f{gap:6px;font-size:12.5px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--mute)}\n.bk button{font-family:inherit;font-weight:600;border-radius:12px;border:1px solid var(--line2);background:rgba(255,255,255,.045);color:var(--ink);letter-spacing:-.005em;transition:background .18s,border-color .18s,color .18s,transform .08s,box-shadow .18s}\n.bk button:hover{background:rgba(255,255,255,.08)}\n.bk button:active{transform:scale(.975)}\n.bk button:focus-visible,.bk input:focus-visible,.bk select:focus-visible{outline:2px solid rgba(229,56,59,.7);outline-offset:2px}\n.bk button.primary,.bk button.brand{background:linear-gradient(180deg,#f04a4d,#c81c25);border-color:rgba(255,255,255,.14);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 8px 22px -8px rgba(229,56,59,.55)}\n.bk button.primary:hover{background:linear-gradient(180deg,#f55a5d,#d02029)}\n.bk button.kill{background:rgba(229,56,59,.12);border-color:rgba(229,56,59,.45);color:#ff9a9c}\n.bk button.up{background:rgba(61,220,151,.1);border-color:rgba(61,220,151,.35);color:#7ff0bd}\n.bk button.down{background:rgba(255,90,95,.1);border-color:rgba(255,90,95,.35);color:#ff9fa2}\n.bk button.on{outline:0;background:var(--seg);border-color:rgba(255,255,255,.22);color:#fff}\n.bk .tb{border-radius:11px}\n.bk .tb.on,.bk .drawbar .tb.on{background:#fff;border-color:#fff;color:#08090b}\n.bk .tfs{gap:2px;background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:3px;width:max-content;max-width:100%}\n.bk .tfs button{min-height:32px;border-radius:9px;padding:0 12px;font-weight:600;border:0;color:var(--mute)}\n.bk .tfs button[aria-selected=true]{background:var(--seg);color:#fff;border:0;box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 2px 8px rgba(0,0,0,.45)}\n.bk .rngbar .tfs{background:transparent;border:0;padding:0}\n.bk .indtabs{background:var(--panel2);border:1px solid var(--line);border-radius:14px;padding:3px;gap:2px}\n.bk .indtabs button{border:0;background:transparent;color:var(--mute);min-height:38px;border-radius:11px}\n.bk .indtabs button.on{background:var(--seg);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 2px 8px rgba(0,0,0,.45)}\n.bk .indp .styles button,.bk .presets button{border-radius:999px;background:transparent;border-color:var(--line2);color:var(--ink);font-weight:600}\n.bk .indp .styles button.on,.bk .presets button.on{background:#fff;border-color:#fff;color:#08090b}\n.bk .presets,.bk .indp .styles{display:flex;flex-wrap:wrap;gap:6px;overflow:visible;padding-bottom:2px}\n.bk .presets button,.bk .indp .styles button{flex:none;min-height:38px;padding:0 14px;font-size:13.5px}\n.bk .presets button.ghost{border-style:dashed;color:var(--mute)}\n.bk input[type=text],.bk input[type=number],.bk .sel,.bk select{background:#0f1014;border:1px solid var(--line2);border-radius:12px;color:var(--ink);transition:border-color .18s,box-shadow .18s}\n.bk input[type=text]:focus,.bk input[type=number]:focus,.bk .sel:focus,.bk select:focus{outline:0;border-color:rgba(229,56,59,.65);box-shadow:0 0 0 3px rgba(229,56,59,.16)}\n.bk .tg input[type=checkbox],.bk .indrow input[type=checkbox]{appearance:none;-webkit-appearance:none;order:2;flex:none;margin:0 0 0 auto;width:42px;height:26px;border-radius:999px;background:#2b2d34;border:1px solid rgba(255,255,255,.08);position:relative;cursor:pointer;transition:background .22s,border-color .22s}\n.bk .tg input[type=checkbox]::before,.bk .indrow input[type=checkbox]::before{content:'';position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.45);transition:transform .22s cubic-bezier(.2,.8,.2,1)}\n.bk .tg input[type=checkbox]:checked,.bk .indrow input[type=checkbox]:checked{background:var(--brand);border-color:rgba(255,255,255,.18)}\n.bk .tg input[type=checkbox]:checked::before,.bk .indrow input[type=checkbox]:checked::before{transform:translateX(16px)}\n.bk .tg{gap:10px;border-radius:12px;background:var(--panel2);border-color:var(--line);font-weight:500;padding:0 8px 0 12px;min-height:40px}\n.bk .tg input[type=checkbox]{width:34px;height:20px}\n.bk .tg input[type=checkbox]::before{width:14px;height:14px}\n.bk .tg input[type=checkbox]:checked::before{transform:translateX(14px)}\n.bk .indrow{align-items:center;padding:12px 2px}\n.bk .indrow input[type=checkbox]{margin-top:0}\n.bk .indrow b{font-weight:600}\n.bk .cc-call .pos{text-shadow:0 0 30px rgba(61,220,151,.35)}\n.bk .cc-call .neg{text-shadow:0 0 30px rgba(255,90,95,.35)}\n.bk .cc-act.sell{background:linear-gradient(180deg,rgba(245,185,66,.25),rgba(245,185,66,.1));border-color:rgba(245,185,66,.45);color:#ffd27a}\n.bk .bigfig,.bk #bk-bigfig{background:#0b0c0f;border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow)}\n.bk .chartbar{gap:8px}\n.bk .drawhint{background:rgba(20,21,26,.92);border:1px solid var(--line2);color:#fff;font-weight:600;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}\n.bk .indlegend i,.bk .indlegend .legmore{background:rgba(11,12,15,.8);border-radius:7px}\n.bk .indlegend .legmore{border-color:var(--line2)}\n.bk .layers,.bk .drawbar{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:8px}\n.bk .indset{background:var(--panel2);border:1px solid var(--line2);border-radius:16px}\n.bk .mc-px .sub{font-size:13px;font-weight:500;letter-spacing:0}\n@keyframes bkbkfadein{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}\n.bk{font-family:-apple-system,BlinkMacSystemFont,\"SF Pro Text\",Inter,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);background:transparent}\n.bk .beatbar .bkwin{display:inline-flex}.bk .beatbar .bkwin button{min-height:30px}\n.bk [hidden]{display:none!important}";
let cssDone = false, live = null, pend = 0, pendRoot = null;
BQ.BChart = {
  mount(root) {
    if (pend && pendRoot === root && root.dataset.lwWait) return null;          // already waiting for the library for this chart
    if (live) live.destroy(); live = null; clearInterval(pend); pend = 0; pendRoot = null;
    // the chart library loads in the background (index.html) so the rest of the bot never waits for it; the chart starts the
    // moment it arrives (or after 12 s without it, as before)
    if (!window.LightweightCharts && !root.dataset.lwWait) { const t0 = Date.now(); root.dataset.lwWait = '1'; pendRoot = root; root.innerHTML = '<p class="bk-wait">Loading the chart…</p>';
      pend = setInterval(() => { if (!root.isConnected) { clearInterval(pend); pend = 0; return; } if (window.LightweightCharts || Date.now() - t0 > 12000) { clearInterval(pend); pend = 0; BQ.BChart.mount(root); } }, 80); return null; }
    delete root.dataset.lwWait;
    if (!cssDone) { const st = document.createElement('style'); st.id = 'bk-css'; st.textContent = CSS; document.head.appendChild(st); cssDone = true; } live = start(root); return live; },
  unmount() { clearInterval(pend); pend = 0; if (pendRoot) delete pendRoot.dataset.lwWait; pendRoot = null; try { if (FSOFF) FSOFF(); } catch (e) {} if (live) live.destroy(); live = null; if (BQ.Asset) BQ.Asset.chartTf = null; },
  isMounted: () => !!live,
  // outside layers, set by a page while it shows the chart: extLines (price lines), extMarks (markers), extZones (shaded time
  // stretches); refresh() redraws the marks and zones at once
  refresh: () => { if (live) live.ext(); },
  // candles of size k: the ones on screen if k is showing, otherwise the Twelve Data history loaded for k (or null)
  hist: k => (live ? (k === live.dbg.cur().k ? live.dbg.S.view : live.dbg.S.tdB[k] || null) : null),
  debug: () => live && live.dbg,
};
function start(root) {
root.classList.add('bk'); root.innerHTML = MARKUP;
let alive = true, timer = 0;
/* ---------- adapter: what BLINKO's chart code expects, wired to Bitcoin Quantum ---------- */
const $ = id => document.getElementById('bk-' + id);
const LS = (k, v) => { k = 'bq.bk.' + String(k).replace(/^oracle\./, ''); try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
function showErr(where, msg) { console.warn('[BQ chart]', where, msg); }
function safe(where, f) { return function (...a) { try { return f.apply(this, a); } catch (e) { showErr(where, e && e.message); } }; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// the asset shown follows Bitcoin Quantum's selection (asset.js); Bitcoin keeps its forecast windows, others do not
const ISB = () => !BQ.Asset || BQ.Asset.isBTC(), CUR = BQ.Asset ? BQ.Asset.cur : { sym: 'BTC' };
const AS = { sym: CUR.sym, dp: ISB() ? 2 : BQ.Asset.dp(), cdc: CUR.cdc || '', td: CUR.td || CUR.sym, avg: false, stock: CUR.kind === 'stock' };
const NFC = {}, nfmt = (mn, mx) => NFC[mn + ':' + mx] || (NFC[mn + ':' + mx] = new Intl.NumberFormat('en-US', { minimumFractionDigits: mn, maximumFractionDigits: mx }));
const fz = x => nfmt(0, AS.dp > 2 ? AS.dp : 0).format(x);
const fp = (n, d) => n == null || isNaN(n) ? '—' : '$' + n.toLocaleString('en-US', { minimumFractionDigits: d == null ? AS.dp : d, maximumFractionDigits: d == null ? AS.dp : d });
const DTF = { md: new Intl.DateTimeFormat([], { month: 'short', day: 'numeric' }), hm: new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' }), full: new Intl.DateTimeFormat([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) };
const hm = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const clip = (x, a, b) => Math.max(a, Math.min(b, x));
const OFF = () => 0;
const S = { px: null, view: [], viewNew: true, shotLevels: [], aiZones: [], aiMeta: null, demo: false, t: {}, viewVer: -1 };
// the white line: where Bitcoin Quantum's current 5- or 15-minute forecast window opened
let W = LS('oracle.mkt') === 5 ? 300000 : 900000;
const engW = () => (!ISB() ? { cur: null } : W === 300000 ? BQ.E.E5 : BQ.E.E15);
const winStart = t => { const c = engW().cur; return c && c.t0 ? c.t0 : Math.floor(t / W) * W; }, MKT = () => W / 60000;
function beatPrice() { const c = engW().cur; if (!c) return { v: null, src: '' }; return c && Number.isFinite(c.start) ? { v: c.start, src: c.sConf ? 'official' : 'estimate' } : { v: null, src: '' }; }
// deeper history for the bigger candle sizes, from the Twelve Data connector Bitcoin Quantum already uses
const TDI = { '5m': '5min', '15m': '15min', '1h': '1h', '4h': '4h', '1D': '1day' }, tdAt = {};
function parseTD(r) {
  const tx = r && Array.isArray(r.content) && r.content.find(c => c && c.type === 'text');
  let p = r && typeof r.payload === 'string' ? r.payload : tx ? tx.text : r && r.payload !== undefined ? r.payload : r;
  if (p && typeof p === 'object' && typeof p.text === 'string') p = p.text; if (p && typeof p === 'object' && typeof p.result === 'string') p = p.result;
  const rows = [];
  for (const line of String(p || '').split(/\r?\n/)) { const a = line.split(/[;,]/); if (a.length < 5 || !/^\d{4}-\d\d-\d\d/.test(a[0])) continue; const t = Date.parse(a[0].trim().replace(' ', 'T') + (a[0].includes(':') ? 'Z' : 'T00:00:00Z')); const o = +a[1], h = +a[2], l = +a[3], c = +a[4], v = +a[5] || 0; if (isFinite(t) && o > 0 && h > 0 && l > 0 && c > 0) rows.push({ t, o, h, l, c, v }); }
  if (!rows.length && p && typeof p === 'object' && Array.isArray(p.values)) for (const v of p.values) { const t = Date.parse(String(v.datetime).replace(' ', 'T') + (String(v.datetime).includes(':') ? 'Z' : 'T00:00:00Z')); if (isFinite(t)) rows.push({ t, o: +v.open, h: +v.high, l: +v.low, c: +v.close, v: +v.volume || 0 }); }
  return rows.sort((a, b) => a.t - b.t);
}
async function watchView() {
  const k = cur.k, iv = TDI[k], mcp = BQ.Feed && BQ.Feed.mcp; if (!ISB() || !iv) return;
  // history saved last time draws at once; the fresh copy replaces it when it arrives
  if (!S.tdB[k]) { const c = LS('td.' + k); if (c && c.r && Date.now() - c.at < 12 * 3600e3) { S.tdB[k] = c.r.map(a => ({ t: a[0], o: a[1], h: a[2], l: a[3], c: a[4], v: a[5] })); if (alive) buildView(); } }
  if (!mcp || (tdAt[k] && Date.now() - tdAt[k] < 600000)) return; tdAt[k] = Date.now();
  try { const rows = parseTD(await mcp.callTool('candles', 'get_time_series', { symbol: 'BTC/USD', interval: iv, outputsize: 2000 }, { cache: false })); if (rows.length && alive) { S.tdB[k] = rows; LS('td.' + k, { at: Date.now(), r: rows.slice(-600).map(b => [b.t, b.o, b.h, b.l, b.c, b.v || 0]) }); if (k === cur.k) { buildView(); safeRender(); } } }
  catch (e) { tdAt[k] = Date.now() - 480000; showErr('history ' + k, e && (e.code || e.message)); }
}

/* ---------- BLINKO helpers ---------- */
function zones(c){
  const out={s:[],d:[]};if(!c||c.length<9)return [];
  for(let i=3;i<c.length-3;i++){
    let hi=true,lo=true;for(let j=i-3;j<=i+3;j++){if(j===i)continue;if(c[j].h>c[i].h)hi=false;if(c[j].l<c[i].l)lo=false}
    const later=c.slice(i+1);
    if(hi){const top=c[i].h,bot=Math.min(Math.max(c[i].o,c[i].c),top-(top-c[i].l)*.25);if(!later.some(k=>k.c>top))out.s.push({k:'S',t:c[i].t,top,bot})}
    if(lo){const bot=c[i].l,top=Math.max(Math.min(c[i].o,c[i].c),bot+(c[i].h-bot)*.25);if(!later.some(k=>k.c<bot))out.d.push({k:'D',t:c[i].t,top,bot})}
  }
  return [...out.s.slice(-2),...out.d.slice(-2)];
}
function signals(c){
  if(!c||c.length<15)return [];
  const a=ema(c.map(x=>x.c),5),b=ema(c.map(x=>x.c),13),out=[];
  const raw=[];for(let i=14;i<c.length;i++){const p=a[i-1]-b[i-1],q=a[i]-b[i];if(p<=0&&q>0)raw.push({i,d:'LONG'});if(p>=0&&q<0)raw.push({i,d:'SHORT'})}
  // a cross that's undone within 5 candles is chop, not a signal — drop both so the labels don't pile up
  for(let k=0;k<raw.length;k++){const n=raw[k+1];if(n&&n.d!==raw[k].d&&n.i-raw[k].i<=5){k++;continue}out.push(raw[k])}
  return out;
}
function ema(a,n){const k=2/(n+1);let e=a[0];return a.map(v=>e=v*k+e*(1-k))}
function agg(c,m){const out=[];c.forEach(k=>{const b=Math.floor(k.t/(m*60000))*m*60000,l=out[out.length-1];if(l&&l.t===b){l.h=Math.max(l.h,k.h);l.l=Math.min(l.l,k.l);l.c=k.c;l.v+=k.v}else out.push({t:b,o:k.o,h:k.h,l:k.l,c:k.c,v:k.v})});return out}

/* ---------- BLINKO chart (copied) ---------- */
// ---- chart timeframes ----
// Chart works like TradingView: top buttons = candle size, bottom buttons = how much time to show.
// Live candles come from Crypto.com (BTC/USD); deeper history comes from Twelve Data and is shifted to line up with Crypto.com's dollar price.
const TF=[
  {k:'1m',cdc:'1m',td:'1min',tdn:2000,bms:6e4,lbl:'1 minute',beat:1,ms:2000},
  {k:'5m',cdc:'5m',td:'5min',tdn:2000,bms:3e5,lbl:'5 minutes',beat:1,ms:5000},
  {k:'15m',cdc:'15m',td:'15min',tdn:2000,bms:9e5,lbl:'15 minutes',beat:1,ms:8000},
  {k:'1h',cdc:'1h',td:'1h',tdn:2000,bms:36e5,lbl:'1 hour',ms:15000},
  {k:'4h',cdc:'4h',td:'4h',tdn:2000,bms:144e5,lbl:'4 hours',ms:30000},
  {k:'1D',cdc:'1D',td:'1day',tdn:2000,bms:864e5,lbl:'1 day',ms:60000}
];
// [label, span, candle size, candle size on a phone (fewer, wider candles so a narrow screen stays readable)]
const RANGES=[['1D',864e5,'1m','5m'],['5D',5*864e5,'5m','15m'],['1M',30*864e5,'1h','4h'],['3M',91*864e5,'4h','1D'],['6M',182*864e5,'1D','1D'],['1Y',365*864e5,'1D','1D']];
let cur=TF.find(t=>t.k===LS('oracle.tf'))||TF[0];S.range=null;
S.hist={'1m':(LS('oracle.h1m')||[]).filter(x=>x&&Date.now()-x.t<864e5)};S.cdcB={};S.tdB={};S.tdDelta={};
function mergeHist(k,arr,max){const mp=new Map((S.hist[k]||[]).map(x=>[x.t,x]));arr.forEach(x=>mp.set(x.t,x));const out=[...mp.values()].sort((a,b)=>a.t-b.t).slice(-(max||400));S.hist[k]=out;return out}
let lastH1=0;
const tfLabel=()=>{$('ohlcsym').textContent=AS.stock?AS.sym:AS.sym+'USD';$('tfsrc').textContent=AS.stock?'Twelve Data'+(BQ.Asset.marketOpen()?' · market open':' · market closed')+(BQ.Asset.provisional&&BQ.Asset.provisional(cur.k)?' · loading more history':''):ISB()?'Crypto.com live'+(S.tdB[cur.k]&&S.tdB[cur.k].length?' + Twelve Data history':''):'Crypto.com live + Twelve Data history';$('ohlctf').textContent=cur.lbl};
function buildView(){
  const k=cur.k,td=S.tdB[k]||[];
  const live=((ISB()?BQ.S.bars(k):BQ.Asset.bars(k))||[]).map(x=>({t:x.t,o:x.o,h:x.h,l:x.l,c:x.c,v:x.v||0}));
  // Twelve Data averages several exchanges, so its level sits a little off Crypto.com's: scale it (a ratio, so years-old candles stay right)
  let q=1;const tm=new Map(td.map(x=>[x.t,x])),rs=live.map(x=>tm.has(x.t)&&tm.get(x.t).c>0?x.c/tm.get(x.t).c:null).filter(x=>x!=null).sort((a,b)=>a-b);
  if(rs.length)q=rs[Math.floor(rs.length/2)];else if(td.length&&S.px)q=S.px/td[td.length-1].c;if(!(Math.abs(q-1)<0.03))q=1;
  S.tdDelta[k]=q;
  const mp=new Map(td.map(x=>[x.t,{t:x.t,o:x.o*q,h:x.h*q,l:x.l*q,c:x.c*q,v:x.v||0}]));live.forEach(x=>mp.set(x.t,{...x}));
  S.view=[...mp.values()].sort((a,b)=>a.t-b.t).slice(-2000);S.viewVer=ISB()?BQ.M.ver:BQ.Asset.ver();tfLabel();
}

const utcMs=str=>{const [d,t]=String(str).split(' ');const [y,m,dd]=d.split('-').map(Number);const [H,M]=(t||'00:00').split(':').map(Number);return Date.UTC(y,m-1,dd,H||0,M||0)};
function onTD(key,text){const rows=csv(text);if(!rows.length)throw new Error('no candles');S.tdB[key]=rows.map(r=>({t:utcMs(r.datetime),o:+r.open,h:+r.high,l:+r.low,c:+r.close,v:+r.volume||0})).filter(x=>isFinite(x.c)).sort((a,b)=>a.t-b.t);feedOK('History '+key);if(key===cur.k)buildView()}
function onCdcView(key,d){const c=candlesOf(d);if(!c)return;S.cdcB[key]=(()=>{const mp=new Map((S.cdcB[key]||[]).map(x=>[x.t,x]));c.forEach(x=>mp.set(x.t,x));return [...mp.values()].sort((a,b)=>a.t-b.t).slice(-600)})();feedOK('Chart '+key);if(key===cur.k)buildView()}
function selTF(){for(const x of $('tfs').querySelectorAll('button'))x.setAttribute('aria-selected',x.dataset.k===cur.k);for(const x of $('rngs').querySelectorAll('button'))x.setAttribute('aria-selected',S.range&&x.dataset.r===S.rangeK?'true':'false')}
$('tfs').innerHTML=TF.map(t=>`<button role="tab" aria-selected="${t===cur}" data-k="${t.k}">${t.k}</button>`).join('');
$('rngs').innerHTML=RANGES.map(r=>`<button data-r="${r[0]}">${r[0]}</button>`).join('');
function setTF(k){cur=TF.find(t=>t.k===k)||TF[0];LS('oracle.tf',cur.k);if(BQ.Asset)BQ.Asset.chartTf=cur.k;S.view=[];S.drawSig=null;S.drawnKey=null;buildView();selTF();watchView();render()}
$('tfs').onclick=safe('candle buttons',e=>{const b=e.target.closest('button');if(!b)return;S.range=null;S.rangeK=null;setTF(b.dataset.k)});
$('rngs').onclick=safe('range buttons',e=>{const b=e.target.closest('button');if(!b)return;const r=RANGES.find(x=>x[0]===b.dataset.r);S.range=r[1];S.rangeK=r[0];setTF(PHONE()?r[3]:r[2])});

// ---- chart ----
const cv=$('chart'),zc=$('zones');
let FSOFF=null,LW=null,ser=null,vol=null,lines={},drawnZ=[],ULINES=LS('oracle.lines')||[];
const PHONE=()=>window.innerWidth<600;
const CT=Object.assign({zones:true,sig:!(window.innerWidth<600),beat:true,vol:true,win:true},LS('oracle.ct')||{});
function ohlc(b){const v=S.view;
  // line/area/baseline styles only carry a value: look the full candle up by time
  if(b&&b.open==null){const t=b.time,c=v.find(x=>Math.floor(x.t/1000)===t);b=c?{open:c.o,high:c.h,low:c.l,close:c.c}:(b.value!=null?{open:b.value,high:b.value,low:b.value,close:b.value}:null)}
  if(b&&IND.style==='ha'){const t=b.time,c=v.find(x=>Math.floor(x.t/1000)===t);if(c)b={open:c.o,high:c.h,low:c.l,close:c.c}}   // show real prices, not Heikin Ashi averages
  if(!b&&v.length){const l=v[v.length-1];b={open:l.o,high:l.h,low:l.l,close:l.c}}if(!b||!isFinite(b.close)){$('ohlcv').textContent='—';return}
  const ch=b.close-b.open,pc=ch/b.open*100,f=x=>nfmt(AS.dp,AS.dp).format(x);
  const el=$('ohlcv');el.textContent=(PHONE()?'':'O '+f(b.open)+'  H '+f(b.high)+'  L '+f(b.low)+'  ')+'C '+f(b.close)+'  '+(ch>=0?'+':'')+f(ch)+' ('+(ch>=0?'+':'')+pc.toFixed(2)+'%)';el.style.color=ch>=0?'#26a69a':'#ef5350'}
// ---- Pen: draw on the chart. Strokes are saved as time + price, so they stay put when you zoom, scroll or change candle size.
const PENCOLS=['#facc15','#ef4444','#22c55e','#60a5fa','#ffffff'];
const PEN={on:false,color:LS('oracle.pencol')||PENCOLS[0],strokes:LS('oracle.pen')||[],live:null,armClear:0};
function idxOfT(t){const v=S.view;if(!v.length)return null;const bms=cur.bms,L=v.length-1;if(t<=v[0].t)return (t-v[0].t)/bms;if(t>=v[L].t)return L+(t-v[L].t)/bms;
  let a=0,b=L;while(b-a>1){const m=(a+b)>>1;if(v[m].t<=t)a=m;else b=m}return a+(t-v[a].t)/Math.max(1,v[b].t-v[a].t)}
function tOfIdx(l){const v=S.view,bms=cur.bms;if(!v.length)return null;const L=v.length-1;if(l<=0)return v[0].t+l*bms;if(l>=L)return v[L].t+(l-L)*bms;const a=Math.floor(l);return v[a].t+(l-a)*(v[a+1].t-v[a].t)}
function penXY(e){const r=$('lw').getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function penPt(e){if(!LW||!ser)return null;const {x,y}=penXY(e);let l=null,p=null;try{l=LW.timeScale().coordinateToLogical(x);p=ser.coordinateToPrice(y)}catch(err){}if(l==null||p==null)return null;
  const t=tOfIdx(l);return t==null?null:[Math.round(t),+p.toFixed(AS.dp+1)]}
function drawPen(g,right){
  const all=[...PEN.strokes,...(PEN.live?[PEN.live]:[])];if(!all.length||!LW||!ser)return;let ph=0;try{ph=LW.paneSize().height}catch(e){}if(!ph)return;const tsc=LW.timeScale();
  g.save();g.beginPath();g.rect(0,0,right,ph);g.clip();g.lineJoin='round';g.lineCap='round';
  all.forEach(s=>{if(!s.pts||!s.pts.length)return;g.strokeStyle=s.c;g.fillStyle=s.c;g.lineWidth=s.w||2.5;g.beginPath();let n=0,x0=0,y0=0;
    s.pts.forEach(([t,p])=>{const l=idxOfT(t),x=l==null?null:tsc.logicalToCoordinate(l),y=ser.priceToCoordinate(p);if(x==null||y==null)return;if(!n){g.moveTo(x,y);x0=x;y0=y}else g.lineTo(x,y);n++});
    if(n===1){g.beginPath();g.arc(x0,y0,(s.w||2.5)*1.2,0,7);g.fill()}else g.stroke()});
  g.restore()}
function penUI(){$('bigfig').classList.toggle('pen',PEN.on);$('dtpen').classList.toggle('on',PEN.on);$('dtline').classList.toggle('on',!!S.drawMode);
  $('pcols').innerHTML=PENCOLS.map(c=>`<button data-c="${c}" class="${c===PEN.color?'on':''}" style="background:${c}" aria-label="Pen color"></button>`).join('');
  $('pcols').querySelectorAll('button').forEach(b=>b.onclick=()=>{PEN.color=b.dataset.c;LS('oracle.pencol',PEN.color);PEN.on=true;S.drawMode=false;penUI();drawUI()});
  $('dtclear').textContent=Date.now()-PEN.armClear<3000?'Tap again to clear all':'Clear';
  $('drawhint').textContent=PEN.on?'Draw with your finger — tap Done to move the chart again':'Tap the chart where you want the line'}
function penWire(){
  const pad=$('penpad');
  pad.addEventListener('pointerdown',e=>{if(!PEN.on)return;e.preventDefault();const p=penPt(e);if(!p)return;try{pad.setPointerCapture(e.pointerId)}catch(err){}PEN.live={c:PEN.color,w:PHONE()?3:2.5,pts:[p]};PEN.last=penXY(e);drawZones()});
  pad.addEventListener('pointermove',e=>{if(!PEN.live)return;e.preventDefault();const xy=penXY(e);if(Math.hypot(xy.x-PEN.last.x,xy.y-PEN.last.y)<2.5||PEN.live.pts.length>600)return;const p=penPt(e);if(!p)return;PEN.live.pts.push(p);PEN.last=xy;drawZones()});
  const end=()=>{if(!PEN.live)return;PEN.strokes.push(PEN.live);PEN.strokes=PEN.strokes.slice(-60);PEN.live=null;LS('oracle.pen',PEN.strokes);drawZones()};
  pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end);pad.addEventListener('lostpointercapture',end);
  $('drawbtn').onclick=safe('Draw',()=>{const bar=$('drawbar'),open=bar.hidden;bar.hidden=!open;$('drawbtn').classList.toggle('on',open);if(open){PEN.on=true;S.drawMode=false}else{PEN.on=false;S.drawMode=false}penUI();drawUI()});
  $('dtpen').onclick=()=>{PEN.on=!PEN.on;if(PEN.on)S.drawMode=false;penUI();drawUI()};
  $('dtline').onclick=()=>{S.drawMode=!S.drawMode;if(S.drawMode)PEN.on=false;penUI();drawUI()};
  $('dtundo').onclick=safe('Undo',()=>{if(PEN.strokes.length){PEN.strokes.pop();LS('oracle.pen',PEN.strokes)}else if(ULINES.length){ULINES.pop();LS('oracle.lines',ULINES);if(LW)lwDraw(beatPrice(Date.now()).v)}drawZones()});
  $('dtclear').onclick=safe('Clear drawings',()=>{if(Date.now()-PEN.armClear>3000){PEN.armClear=Date.now();penUI();setTimeout(penUI,3100);return}
    PEN.armClear=0;PEN.strokes=[];LS('oracle.pen',[]);ULINES=[];LS('oracle.lines',[]);if(LW)lwDraw(beatPrice(Date.now()).v);drawZones();penUI()});
  $('dtdone').onclick=()=>{PEN.on=false;S.drawMode=false;$('drawbar').hidden=true;$('drawbtn').classList.remove('on');penUI();drawUI()};
  penUI()}
// ---- Full screen (owner request, Dec 9): the browser's own full screen where it is allowed; where it is not (iPhone, the Claude app) the
// chart fills the screen itself. Horizontal / Vertical: the phone's landscape lock where allowed, otherwise the chart is turned 90° and
// drag, pinch and tap are re-mapped so they still scroll, zoom and place the crosshair.
const FS={pseudo:false,rot:false,locked:false,home:null,root:null};
const fsNative=()=>document.fullscreenElement||document.webkitFullscreenElement;
function fsLabel(){const b=$('fsrot');if(b)b.textContent=FS.rot||FS.locked?'↺ Vertical':'↻ Horizontal'}
function pseudoOn(){if(FS.pseudo)return;const el=$('bigfig');if(!el)return;FS.home=document.createComment('bk-fs');el.parentNode.insertBefore(FS.home,el);
  const r=FS.root=document.createElement('div');r.className='bk bk-fsroot';document.body.appendChild(r);r.appendChild(el);el.classList.add('pfs');
  document.documentElement.classList.add('bk-pfs');FS.pseudo=true;fsLabel()}
function pseudoOff(){if(!FS.pseudo)return;rotate(false);const el=$('bigfig');if(el){el.classList.remove('pfs');if(FS.home&&FS.home.parentNode)FS.home.parentNode.insertBefore(el,FS.home)}
  if(FS.home)FS.home.remove();if(FS.root)FS.root.remove();FS.root=FS.home=null;document.documentElement.classList.remove('bk-pfs');FS.pseudo=false;fsLabel()}
async function rotate(on){
  if(!on&&FS.locked){try{screen.orientation.unlock()}catch(e){}FS.locked=false;fsLabel();return}
  if(on===FS.rot)return;
  if(on&&fsNative()&&screen.orientation&&screen.orientation.lock){try{await screen.orientation.lock('landscape');FS.locked=true;fsLabel();return}catch(e){}}
  if(on&&!FS.pseudo){try{if(fsNative())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}pseudoOn()}
  FS.rot=on;if(FS.root)FS.root.classList.toggle('rot',on);rotPad(on);fsLabel()}
function rotPad(on){
  const fig=$('bigfig');let pad=$('rotpad');const charts=[LW,OC].filter(Boolean);
  if(!on){if(pad)pad.remove();charts.forEach(c=>{try{c.applyOptions({handleScroll:true,handleScale:true})}catch(e){}});return}
  if(pad||!fig||!LW)return;pad=document.createElement('div');pad.id='bk-rotpad';fig.appendChild(pad);
  charts.forEach(c=>{try{c.applyOptions({handleScroll:false,handleScale:false})}catch(e){}});
  const loc=e=>({x:e.clientY,y:innerWidth-e.clientX});           // turned 90° clockwise about the screen's top-right corner
  const P=new Map();let g=null;
  const start=()=>{const ts=LW.timeScale(),r0=ts.getVisibleLogicalRange();if(!r0)return null;const pts=[...P.values()];
    if(pts.length===1)return{k:1,x0:pts[0].x,r0,t0:Date.now(),moved:false};
    const [a,b]=pts,mx=(a.x+b.x)/2;return{k:2,d0:Math.hypot(a.x-b.x,a.y-b.y)||1,r0,c:ts.coordinateToLogical(mx)}};
  pad.addEventListener('pointerdown',e=>{e.preventDefault();try{pad.setPointerCapture(e.pointerId)}catch(x){}P.set(e.pointerId,loc(e));g=start()});
  pad.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!g)return;P.set(e.pointerId,loc(e));const ts=LW.timeScale(),w0=g.r0.to-g.r0.from;
    if(g.k===1){const dx=P.get(e.pointerId).x-g.x0;if(Math.abs(dx)>5){g.moved=true;try{LW.clearCrosshairPosition()}catch(x){}}if(!g.moved)return;
      const sh=-dx/(ts.width()/w0);ts.setVisibleLogicalRange({from:g.r0.from+sh,to:g.r0.to+sh})}
    else if(P.size>=2&&g.c!=null){const [a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y),w=Math.min(3000,Math.max(8,w0*g.d0/d)),f=(g.c-g.r0.from)/w0,from=g.c-f*w;ts.setVisibleLogicalRange({from,to:from+w})}});
  const end=e=>{if(!P.has(e.pointerId))return;const pt=P.get(e.pointerId);P.delete(e.pointerId);
    if(g&&g.k===1&&!g.moved&&Date.now()-g.t0<500&&ser){const t=LW.timeScale().coordinateToTime(pt.x),p=ser.coordinateToPrice(pt.y);if(t!=null&&p!=null)try{LW.setCrosshairPosition(p,t,ser)}catch(x){}}
    g=P.size?start():null};
  pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end)}
function fsWire(){
  const go=()=>{const el=$('bigfig'),f=el.requestFullscreen||el.webkitRequestFullscreen;
    try{if(!f)return pseudoOn();const r=f.call(el);if(r&&r.catch)r.catch(()=>pseudoOn())}catch(e){pseudoOn()}};
  $('fsbtn').onclick=go;$('fsbtn2').onclick=go;
  $('fsexit').onclick=()=>{if(FS.pseudo)return pseudoOff();rotate(false);try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}};
  $('fsrot').onclick=()=>rotate(!(FS.rot||FS.locked));
  if(!FS.wired){FS.wired=true;const onx=()=>{if(!fsNative()&&FS.locked){try{screen.orientation.unlock()}catch(e){}FS.locked=false;fsLabel()}};
    document.addEventListener('fullscreenchange',onx);document.addEventListener('webkitfullscreenchange',onx);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&FS.pseudo)pseudoOff()})}
  FSOFF=pseudoOff;fsLabel()}
function chartButtons(){
  penWire();
  $('clrlines').onclick=safe('Clear lines',()=>{ULINES=[];LS('oracle.lines',[]);if(LW)lwDraw(beatPrice(Date.now()).v)});
  $('fitbtn').onclick=safe('Fit',()=>{if(LW)LW.timeScale().fitContent()});
  $('livebtn').onclick=safe('Live',()=>{if(LW)LW.timeScale().scrollToRealTime()});
  fsWire();
  try{if(BQ.OF)BQ.OF.mountUI(root,()=>{try{drawZones()}catch(e){}})}catch(e){console.warn('[BQ orderflow ui]',e)}
  $('indbtn').onclick=()=>{const P=$('indp'),open=P.classList.toggle('open');if(open)indUI()};
  $('layersbtn').onclick=()=>{const L=$('layers'),open=L.classList.toggle('open');$('layersbtn').classList.toggle('on',open)};
}
function drawUI(){$('drawhint').style.display=S.drawMode||PEN.on?'block':'none';if($('dtline'))$('dtline').classList.toggle('on',!!S.drawMode)}
[['tgZones','zones'],['tgSig','sig'],['tgBeat','beat'],['tgVol','vol'],['tgWin','win']].forEach(([id,k])=>{const el=$(id);el.checked=CT[k];el.onchange=safe(id,()=>{CT[k]=el.checked;LS('oracle.ct',CT);S.viewNew=true;S.drawSig=null;safeRender()})});

// ================= Indicators & chart styles (TradingView-style) =================
const STYLES=[['candles','Candles'],['hollow','Hollow candles'],['ha','Heikin Ashi'],['bars','Bars'],['line','Line'],['area','Area'],['baseline','Above/below line']];
// [key, name, swatch, one-line hint]. Math follows TradingView's built-ins / the original public scripts, with their default settings.
const INDS=[
  ['gc','Gaussian Channel','#089981','Smoothed trend channel (DonovanWall). Green rising = uptrend, red = downtrend.'],
  ['rib','EMA Ribbon','#facc15','8 EMAs 20→55. Fanned out = strong trend; twisted = chop.'],
  ['ut','UT Bot (buy/sell)','#22d3ee','ATR trailing stop that prints Buy / Sell when price flips through it.'],
  ['st','Supertrend','#089981','Green line under price = uptrend, red above = downtrend.'],
  ['ms','Market structure (BOS / CHoCH)','#e5e7eb','Labels when price breaks a swing high/low: BOS = trend continues, CHoCH = trend may be turning.'],
  ['vp','Volume profile','#2962ff','How much traded at each price on screen. POC = busiest price, acts like a magnet.'],
  ['eq','Equal highs & lows','#f5b942','Matching swing highs/lows where stops pile up — price often sweeps them, then reverses.'],
  ['fvg','Fair value gaps','#a78bfa','Gaps left by one fast candle. Price often comes back to fill them.'],
  ['vwap','VWAP','#2962ff','Volume-weighted average price since 00:00 UTC. Above = buyers in control today.'],
  ['bb','Bollinger Bands','#2962ff','20 SMA ± 2 standard deviations. Tight bands come before big moves.'],
  ['e921','EMA 9 / 21','#38bdf8','Fast averages. 9 above 21 = short-term up.'],
  ['e50','EMA 50 / 200','#f472b6','Slow averages for the bigger trend.'],
  ['pd','Previous day high / EQ / low','#e5e7eb','Yesterday\'s high, low and 50% level — big levels traders watch.'],
  ['dopen','Today\'s open','#60a5fa','Where the day opened (00:00 UTC). Above it = the day is up so far.'],
];
const PANES=[['none','None'],['rsi','RSI'],['srsi','Stoch RSI'],['macd','MACD'],['sqz','Squeeze'],['wt','WaveTrend']];
// One-tap setups (overlays + lower panel). "My setup" saves whatever you have on now.
const PRESETS=[
  ['scalp','Scalp',['ut','e921','vwap'],'srsi','UT Bot + EMA 9/21 + VWAP, Stoch RSI below — fast entries on the 1m chart.'],
  ['trend','Trend',['rib','st'],'macd','EMA Ribbon + Supertrend, MACD below — ride the direction.'],
  ['break','Breakout',['bb','ms'],'sqz','Bollinger + structure, Squeeze below — catch the move out of a tight range.'],
  ['levels','Levels',['ms','vp','eq','pd'],'none','Structure, volume profile, equal highs/lows and yesterday\'s levels — where price reacts.'],
  ['clean','Clean',[],'none','Just price and the line.']];
const presetOf=()=>{const on=INDS.map(x=>x[0]).filter(k=>IND[k]).sort().join(),my=LS('oracle.mysetup');
  if(my&&my.on.slice().sort().join()===on&&my.pane===IND.pane)return 'mine';
  const p=PRESETS.find(([k,n,ks,pane])=>ks.slice().sort().join()===on&&pane===IND.pane);return p?p[0]:null};
function applyPreset(k){const my=LS('oracle.mysetup'),p=k==='mine'?(my&&['mine','My setup',my.on,my.pane]):PRESETS.find(x=>x[0]===k);if(!p)return;
  INDS.forEach(([x])=>IND[x]=p[2].includes(x));IND.pane=p[3];saveInd();paneLayout();indUI();indRedraw()}
const IND=Object.assign({gc:false,rib:false,ut:false,st:false,ms:false,vp:false,eq:false,dopen:false,fvg:false,e921:false,e50:false,vwap:false,bb:false,pd:false,pane:'none',style:'candles'},LS('oracle.ind')||{});
if(!PANES.some(x=>x[0]===IND.pane))IND.pane='none';
const IS={};                                    // live indicator series
let EQ=[],FVG=[],MSB=[];                        // drawn on the overlay canvas
// TradingView default settings for every indicator with a ⚙
const INDDEF={gc:{period:144,poles:4,mult:1.414,src:'hlc3'},rib:{lens:[20,25,30,35,40,45,50,55],fill:true},
  rsi:{len:14,ob:70,os:30,color:'#7e57c2',sma:true,smaLen:14},srsi:{k:3,d:3,rsiLen:14,stochLen:14,ob:80,os:20},macd:{fast:12,slow:26,sig:9},
  sqz:{bbLen:20,bbMult:1.5,kcLen:20,kcMult:1.5,tr:true},wt:{n1:10,n2:21,ob:60,os:-60},ut:{key:1,atr:10,line:true},st:{atr:10,factor:3},
  bb:{len:20,mult:2},ms:{len:5},vp:{rows:24,va:70}};
const INDP=(()=>{const d=JSON.parse(JSON.stringify(INDDEF)),st=LS('oracle.indp')||{};Object.keys(d).forEach(k=>d[k]=Object.assign(d[k],st[k]||{}));return d})();
function saveInd(){LS('oracle.ind',IND);LS('oracle.indp',INDP)}
// Settings forms: [field, label, min, max, step] · [field,label,'bool'] · [field,label,'color'] · [field,label,[options]]
const INDSET={
  gc:{n:'Gaussian Channel',f:[['period','Sampling period',2,500,1],['poles','Poles (1–4)',1,4,1],['mult','True range multiplier',.1,10,.001],['src','Source',['close','hlc3','ohlc4']]]},
  rsi:{n:'RSI',f:[['len','RSI length',2,100,1],['ob','Overbought',50,99,1],['os','Oversold',1,50,1],['color','Line color','color'],['sma','Show 14 SMA (yellow)','bool'],['smaLen','SMA length',2,100,1]]},
  srsi:{n:'Stoch RSI',f:[['k','K smoothing',1,20,1],['d','D smoothing',1,20,1],['rsiLen','RSI length',2,100,1],['stochLen','Stochastic length',2,100,1],['ob','Upper band',50,100,1],['os','Lower band',0,50,1]]},
  macd:{n:'MACD',f:[['fast','Fast length',2,100,1],['slow','Slow length',2,200,1],['sig','Signal length',1,50,1]]},
  sqz:{n:'Squeeze Momentum',f:[['bbLen','BB length',5,100,1],['bbMult','BB multiplier',.5,5,.1],['kcLen','KC length',5,100,1],['kcMult','KC multiplier',.5,5,.1],['tr','Use true range (KC)','bool']]},
  wt:{n:'WaveTrend',f:[['n1','Channel length',2,100,1],['n2','Average length',2,100,1],['ob','Overbought',20,100,1],['os','Oversold',-100,-20,1]]},
  ut:{n:'UT Bot',f:[['key','Key value (higher = fewer signals)',.1,10,.1],['atr','ATR period',1,100,1],['line','Show the trailing stop line','bool']]},
  st:{n:'Supertrend',f:[['atr','ATR length',1,100,1],['factor','Factor',.5,10,.1]]},
  bb:{n:'Bollinger Bands',f:[['len','Length',2,200,1],['mult','Standard deviations',.5,5,.1]]},
  ms:{n:'Market structure',f:[['len','Swing length (bars each side)',2,30,1]]},
  vp:{n:'Volume profile',f:[['rows','Rows',8,60,1],['va','Value area %',50,95,1]]},
};
function indUI(){
  {const cur0=presetOf(),my=LS('oracle.mysetup');
   $('presetbtns').innerHTML=PRESETS.map(([k,n])=>`<button data-k="${k}" class="${cur0===k?'on':''}">${n}</button>`).join('')+(my?`<button data-k="mine" class="${cur0==='mine'?'on':''}">My setup</button>`:'')+`<button data-k="save" class="ghost">${my?'Save as My setup':'＋ Save my setup'}</button>`;
   const P0=PRESETS.find(x=>x[0]===cur0);$('presethint').textContent=P0?P0[4]:cur0==='mine'?'Your saved setup.':'Tap a setup to switch everything at once, or save yours.';
   $('presetbtns').querySelectorAll('button').forEach(b=>b.onclick=safe('preset',()=>{if(b.dataset.k==='save'){LS('oracle.mysetup',{on:INDS.map(x=>x[0]).filter(k=>IND[k]),pane:IND.pane});indUI();return}applyPreset(b.dataset.k)}))}
  $('stylebtns').innerHTML=STYLES.map(([k,n])=>`<button data-k="${k}" class="${IND.style===k?'on':''}">${n}</button>`).join('');
  $('indlist').innerHTML=INDS.map(([k,n,c,d])=>`<label class="indrow"><input type="checkbox" data-k="${k}" ${IND[k]?'checked':''}><div><b><span class="sw" style="background:${c}"></span>${n}${INDSET[k]||k==='rib'?` <button class="gear inrow" data-k="${k}" aria-label="${esc(n)} settings">⚙</button>`:''}</b><span>${d}</span></div></label>`).join('');
  $('panebtns').innerHTML=PANES.map(([k,n])=>`<button data-k="${k}" class="${IND.pane===k?'on':''}">${n}</button>`).join('');
  $('panehint').textContent={none:'A second chart under the price for an oscillator. Pick one.',rsi:'RSI: momentum 0–100. Over 70 = stretched up, under 30 = stretched down.',srsi:'Stoch RSI: faster timing. Blue crossing orange from under 20 = up turn; from over 80 = down turn.',macd:'MACD: blue vs orange line, bars = the gap. Growing green bars = upside momentum building.',sqz:'Squeeze: orange dots = energy building, gray dot = it fired. Bars show which way.',wt:'WaveTrend: green dot = buy cross, red dot = sell cross; best near ±60.'}[IND.pane]||'';
  $('inddone').onclick=()=>{$('indp').classList.remove('open');$('bigfig').scrollIntoView({behavior:'smooth',block:'start'})};
  $('indnone').onclick=safe('clear indicators',()=>{INDS.forEach(([k])=>IND[k]=false);IND.pane='none';saveInd();paneLayout();indUI();indRedraw()});
  $('stylebtns').querySelectorAll('button').forEach(b=>b.onclick=safe('chart style',()=>{IND.style=b.dataset.k;saveInd();makeMain();indUI()}));
  $('indlist').querySelectorAll('input').forEach(i=>i.onchange=safe('indicator',()=>{IND[i.dataset.k]=i.checked;saveInd();indRedraw()}));
  $('indlist').querySelectorAll('.gear').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();openSettings(b.dataset.k)});
  $('panebtns').querySelectorAll('button').forEach(b=>b.onclick=safe('lower panel',()=>{IND.pane=b.dataset.k;saveInd();paneLayout();indUI();indRedraw()}));
  $('indtabs').querySelectorAll('button').forEach(b=>b.onclick=()=>indTab(b.dataset.v));
  indTab(S.indView||'set');
}
function indTab(v){S.indView=v;$('indtabs').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));$('indsetv').hidden=v!=='set';$('indlearn').hidden=v!=='learn';if(v==='learn')learnUI()}
function openSettings(k){
  const P=INDP[k],box=$('indset');if(!P)return;const D=INDDEF[k];
  const num=(f,l,mn,mx,st)=>`<label class="f">${l}<input type="number" data-f="${f}" value="${P[f]}" min="${mn}" max="${mx}" step="${st}" inputmode="decimal"></label>`;
  let h=`<div class="isethd"><b>${k==='rib'?'EMA Ribbon':INDSET[k].n} settings</b><button class="tb" id="bk-indsetx">Done</button></div><div class="isetgrid">`;
  if(k==='rib')h+=P.lens.map((x,i)=>`<label class="f">EMA ${i+1}<input type="number" data-l="${i}" value="${x}" min="1" max="500" step="1" inputmode="numeric"></label>`).join('')+`<label class="tg" style="grid-column:1/-1"><input type="checkbox" data-f="fill" ${P.fill?'checked':''}> Fill between fastest and slowest</label>`;
  else INDSET[k].f.forEach(([f,l,a,b,st])=>{
    if(a==='bool')h+=`<label class="tg" style="grid-column:1/-1"><input type="checkbox" data-f="${f}" ${P[f]?'checked':''}> ${l}</label>`;
    else if(a==='color')h+=`<label class="f">${l}<input type="color" data-f="${f}" value="${P[f]}"></label>`;
    else if(Array.isArray(a))h+=`<label class="f">${l}<select data-f="${f}" class="sel">${a.map(o=>`<option ${P[f]===o?'selected':''}>${o}</option>`).join('')}</select></label>`;
    else h+=num(f,l,a,b,st)});
  h+=`</div><div class="sub" style="margin-top:8px">Defaults are TradingView's.</div><button class="tb" id="bk-indsetreset" style="margin-top:8px">Reset to TradingView defaults</button>`;
  box.innerHTML=h;box.hidden=false;
  const apply=safe('indicator settings',()=>{box.querySelectorAll('[data-f]').forEach(el=>{const f=el.dataset.f;P[f]=el.type==='checkbox'?el.checked:el.type==='number'?(el.value===''||!isFinite(+el.value)?P[f]:Math.min(+el.max||Infinity,Math.max(el.min===''?-Infinity:+el.min,+el.value))):el.value});
    box.querySelectorAll('[data-l]').forEach(el=>{P.lens[+el.dataset.l]=Math.min(500,Math.max(1,+el.value||P.lens[+el.dataset.l]))});saveInd();S.indSig=null;indRedraw()});
  box.querySelectorAll('input,select').forEach(el=>{el.oninput=apply;el.onchange=apply});
  $('indsetx').onclick=()=>{box.hidden=true};
  $('indsetreset').onclick=()=>{Object.assign(P,JSON.parse(JSON.stringify(D)));saveInd();indRedraw();openSettings(k)};
}
// ---- Learn: what each indicator means and how to read it (written for 5- and 15-minute windows) ----
const LEARN=[
 {sec:'Start here'},
 {k:'how',n:'How to read this chart for Up/Down',h:`<p>A 5- or 15-minute call only asks one thing: <b>will the price finish above the window-open line?</b> So you're reading three things:</p>
  <ul><li><b>Where price is vs the line</b> and how much time is left.</li><li><b>Which way the trend is pushing</b> — use one trend tool (EMA Ribbon, Supertrend, UT Bot or Gaussian Channel).</li><li><b>What's in the way</b> — supply above, demand below, equal highs/lows, the previous day's levels, the POC.</li></ul>
  <p>Add <b>one</b> lower-panel oscillator (RSI, Stoch RSI or Squeeze) for timing. More indicators don't make better calls — they mostly agree with each other.</p>
  <p><b>Best setups</b> line up: trend + price pulling back into demand (for Up) or supply (for Down) + the oscillator turning your way. <b>Worst setups</b>: betting against a strong trend only because RSI says "overbought".</p>
  <p>Look at the chart size that matches your market: the <b>1m</b> chart for a 5-minute market, the <b>5m</b> chart for a 15-minute market, and a bigger one (15m–1h) to see the main trend.</p>`},
 {sec:'On the price chart'},
 {k:'gc',n:'Gaussian Channel',h:`<span class="lk">What it shows</span><p>A very smooth trend line (a Gaussian filter, DonovanWall's script) with a band above and below it based on volatility.</p>
  <span class="lk">How to read it</span><ul><li><b>Green and rising</b> = uptrend. <b>Red and falling</b> = downtrend.</li><li>Price riding the <b>upper band</b> = strong push up; pinned to the <b>lower band</b> = strong push down.</li><li>Price slipping back inside the channel = the push is fading.</li></ul>
  <span class="lk">Settings</span><p>TradingView default: period 144, 4 poles, multiplier 1.414. Lower the period (50–100) for faster turns on 1m–5m charts.</p><span class="lk">Watch out</span><p>Smooth means late: it turns after the move has started, and it flips back and forth in a flat market.</p>`},
 {k:'rib',n:'EMA Ribbon',h:`<span class="lk">What it shows</span><p>8 exponential moving averages, from 20 to 55 bars.</p><span class="lk">How to read it</span><ul><li><b>Yellow/orange, fanned out</b> = strong uptrend. <b>Cyan/blue, fanned out</b> = strong downtrend.</li><li>Lines <b>twisted together or flat</b> = chop — calls are close to a coin flip.</li><li>In a trend, price pulling back into the ribbon and bouncing is a classic "go with it" spot.</li></ul><span class="lk">Watch out</span><p>It's a lagging tool: it confirms trends, it doesn't predict turns.</p>`},
 {k:'ut',n:'UT Bot (Buy / Sell)',h:`<span class="lk">What it shows</span><p>An ATR trailing stop (QuantNomad's UT Bot Alerts). It prints <b>Buy</b> when price closes above the stop and <b>Sell</b> when it closes below.</p>
  <span class="lk">How to read it</span><ul><li>Cyan line under price = you're on the long side; pink line above = short side.</li><li>The last label tells you which side the trend is on; the line is where that flips.</li></ul>
  <span class="lk">Settings</span><p>Default key 1, ATR 10. Higher key (2–3) = fewer, later signals and fewer fake-outs. Lower key = faster but more whipsaws.</p><p>A faded label with a <b>?</b> is on a candle that hasn't closed yet — it can still disappear. It locks in when the candle closes.</p><span class="lk">Watch out</span><p>In a sideways market it flips Buy/Sell over and over. Use it with a trend filter (Ribbon or Supertrend agreeing).</p>`},
 {k:'st',n:'Supertrend',h:`<span class="lk">What it shows</span><p>A line set a few ATRs away from price (TradingView's built-in: ATR 10, factor 3).</p><span class="lk">How to read it</span><ul><li><b>Green under price</b> = uptrend; <b>red above</b> = downtrend.</li><li>The color flip is the trend change, and the line is a natural "I'm wrong" level.</li></ul><span class="lk">Watch out</span><p>Late at turns and choppy in ranges.</p>`},
 {k:'ms',n:'Market structure — BOS / CHoCH',h:`<span class="lk">What it shows</span><p>Swing highs and lows, and the moment price <b>closes</b> past one.</p><ul><li><b>BOS</b> (break of structure) = price broke a swing in the same direction as the trend → the trend continues.</li><li><b>CHoCH</b> (change of character) = the first break the <b>other</b> way → an early warning the trend may be turning.</li></ul>
  <span class="lk">How to use it</span><p>After a bullish CHoCH, look for Up on the next pullback; after a bearish CHoCH, look for Down. A BOS in your direction is confirmation.</p><span class="lk">Settings</span><p>Swing length 5 = bars on each side of a swing. Smaller = more (smaller) swings.</p>`},
 {k:'vp',n:'Volume profile',h:`<span class="lk">What it shows</span><p>Sideways bars on the right: how much traded at each price in the candles on screen (green part = up candles, red = down).</p>
  <ul><li><b>POC</b> (orange dashed line) = the price with the most trading. Price is often pulled back to it and it acts as support/resistance.</li><li><b>Value area</b> (brighter bars) = where 70% of the trading happened. Its top and bottom edges often hold.</li><li><b>Thin spots</b> (short bars) = little trading → price tends to move through them fast.</li></ul><span class="lk">Tip</span><p>It changes as you zoom: it's built from what's on screen.</p>`},
 {k:'eq',n:'Equal highs & lows',h:`<p>Two swing highs (or lows) at almost the same price. Stop orders pile up just past them, so price often runs through (a "sweep") and then reverses. Swept levels turn grey.</p><p><b>Use:</b> a quick poke above equal highs that closes back below = a Down setup (and the reverse at equal lows).</p>`},
 {k:'fvg',n:'Fair value gaps (FVG)',h:`<p>A gap left by one fast candle (the wick of the candle before and after don't overlap). Price often comes back to fill them. Purple boxes stay until filled.</p><p><b>Use:</b> an unfilled gap below price can act as a magnet or support; above price as a magnet or resistance.</p>`},
 {k:'vwap',n:'VWAP',h:`<p>The average price of the day weighted by volume, restarting at 00:00 UTC (TradingView's default for crypto).</p><ul><li>Price <b>above</b> VWAP = buyers in control today; <b>below</b> = sellers.</li><li>The first pullback to VWAP after a move often bounces.</li></ul>`},
 {k:'bb',n:'Bollinger Bands',h:`<p>A 20-bar average (blue) with bands 2 standard deviations above (red) and below (green).</p><ul><li>Bands <b>squeezing tight</b> = a big move is coming (direction unknown).</li><li>Price <b>walking along</b> a band = strong trend.</li><li>A close outside the band then back inside = the move is fading.</li></ul>`},
 {k:'e921',n:'EMA 9 / 21',h:`<p>Fast moving averages, very popular for 5-minute scalps. <b>9 above 21</b> = short-term momentum up; a cross = momentum shifting.</p>`},
 {k:'e50',n:'EMA 50 / 200',h:`<p>Slow averages for the bigger trend. Price above both = strong; below both = weak. The 50 crossing the 200 is the slow "golden/death cross".</p>`},
 {k:'pd',n:'Previous day high / EQ / low',h:`<p>Yesterday's high (PDH), low (PDL) and the middle (EQ, the 50% level). Big levels traders watch. Above EQ = "premium" (pricey), below = "discount".</p>`},
 {k:'dopen',n:'Today\'s open',h:`<p>Where the day opened at 00:00 UTC. Above it = the day is up so far. Price often reacts the first time it comes back to it.</p>`},
 {sec:'Lower panel'},
 {k:'panel',n:'What is the lower panel?',h:`<p>A small second chart under the price that shows an <b>oscillator</b> — a gauge of momentum that moves up and down in a range. It shares the time axis with the price chart, so a spike in the panel lines up with the candle right above it.</p><p>Pick one in <b>ƒx Indicators → Lower panel</b>. Tap ⚙ in its label to change settings.</p>`},
 {k:'rsi',n:'RSI',h:`<span class="lk">What it shows</span><p>Momentum from 0 to 100 (14 bars, like TradingView), with its 14-bar average in yellow.</p><ul><li><b>Over 70</b> = stretched up (overbought). <b>Under 30</b> = stretched down (oversold).</li><li><b>Above 50</b> = buyers stronger; <b>below 50</b> = sellers stronger.</li><li>RSI crossing its yellow average = momentum turning.</li><li><b>Divergence:</b> price makes a new high but RSI doesn't → the push is weakening.</li></ul><span class="lk">Watch out</span><p>In a strong trend RSI can stay over 70 (or under 30) for a long time. Overbought is not a sell signal on its own.</p>`},
 {k:'srsi',n:'Stoch RSI',h:`<span class="lk">What it shows</span><p>"RSI of the RSI" — a faster timing tool (TradingView default 3, 3, 14, 14). Blue = K, orange = D.</p><ul><li>Blue crossing <b>above</b> orange from <b>under 20</b> = upturn.</li><li>Blue crossing <b>below</b> orange from <b>over 80</b> = downturn.</li></ul><span class="lk">Best use</span><p>Time entries <b>with</b> the trend: in an uptrend, buy the cross up from under 20. For faster scalping on 1m charts some traders use 7 / 7 lengths.</p><span class="lk">Watch out</span><p>It hits the extremes a lot — on its own it's noisy.</p>`},
 {k:'macd',n:'MACD',h:`<p>Blue line = the gap between the 12 and 26 EMAs; orange = its 9-bar average; bars = the difference between them.</p><ul><li>Bars <b>above 0 and growing</b> (dark green) = upside momentum building; light green = fading.</li><li>Bars <b>below 0 and growing</b> (bright red) = downside momentum building; pink = fading.</li><li>Blue crossing orange = momentum shift; crossing 0 = trend shift.</li></ul><span class="lk">Watch out</span><p>Slow on short charts — it confirms more than it predicts.</p>`},
 {k:'sqz',n:'Squeeze Momentum',h:`<span class="lk">What it shows</span><p>LazyBear's Squeeze Momentum, the most-liked indicator on TradingView. The dots on the zero line show the "squeeze"; the bars show momentum.</p><ul><li><b>Orange dots</b> = squeeze ON: volatility is compressed, energy is building for a breakout.</li><li><b>Gray dot</b> = the squeeze just <b>fired</b> — the move is starting.</li><li><b>Blue dots</b> = no squeeze.</li><li>Bars: <b>bright green</b> = up momentum rising, <b>dark green</b> = up but fading, <b>bright red</b> = down momentum rising, <b>dark red</b> = down but fading.</li></ul>
  <span class="lk">Classic play</span><p>Wait for the squeeze to fire, go with the color of the bars, get out when they start fading.</p><span class="lk">Settings</span><p>20 / 1.5 / 20 / 1.5 with true range — matches the version published on TradingView.</p>`},
 {k:'wt',n:'WaveTrend',h:`<span class="lk">What it shows</span><p>LazyBear's WaveTrend (10, 21) — the engine inside Market Cipher B. Green line = WT1, red dashed = WT2, blue area = the gap.</p><ul><li><b>Over +60</b> = overbought, <b>under −60</b> = oversold (±53 = early zone).</li><li><b>Green dot</b> = green crosses up through red → buy signal (strongest down near −60).</li><li><b>Red dot</b> = crosses down → sell signal (strongest up near +60).</li></ul><span class="lk">Watch out</span><p>Crosses in the middle (near 0) are weak — trust the ones at the extremes.</p>`},
 {sec:'Other things on the chart'},
 {k:'zones',n:'Supply & demand zones (and AI zones)',h:`<p><b>Supply</b> (red) = an area where sellers stepped in hard before — price often stalls or turns down there. <b>Demand</b> (green) = where buyers stepped in — price often bounces.</p><ul><li><b>Rejected/holds</b>: price touches the zone and turns → trade the bounce.</li><li><b>Breaks and holds</b>: price closes through and stays → the zone flips (old supply becomes support).</li><li><b>"Price inside"</b> means price is in the zone right now — that's the decision point.</li></ul><p><b>Analyze this chart</b> reads the timeframe you're on and marks the nearest supply above and demand below. It re-reads by itself every 5 minutes, when price moves a lot, or when you change the candle size.</p>`},
 {k:'beat',n:'The window-open line',h:`<p>Where Lodestar\'s current forecast window opened (5- or 15-minute, picked above the chart). The engines call UP or DOWN against this price. Green when price is above it, red when below.</p>`},
 {k:'sig',n:'Signal arrows',h:`<p>LONG/SHORT arrows mark where the 5 and 13 EMAs cross. Crosses that reverse within 5 candles are dropped as chop. A faded arrow with a <b>?</b> is on a candle that hasn't closed yet. Turn them on/off in <b>Layers & tools</b>.</p>`},
 {k:'win',n:'Window lines',h:`<p>The dashed lines mark where the current Lodestar forecast window <b>opened</b> and where it <b>closes</b>, with the time left.</p>`},
 {k:'presets',n:'Quick setups',h:`<ul><li><b>Scalp</b>: UT Bot + EMA 9/21 + VWAP, Stoch RSI — fast entries on the 1m chart.</li><li><b>Trend</b>: Ribbon + Supertrend, MACD — ride the direction.</li><li><b>Breakout</b>: Bollinger + structure, Squeeze — the move out of a tight range.</li><li><b>Levels</b>: structure, volume profile, equal highs/lows, yesterday's levels.</li><li><b>My setup</b>: save whatever you have on and bring it back in one tap.</li></ul>`},
 {k:'pen',n:'Drawing',h:`<p>Tap <b>✏️ Draw</b>, then draw with your finger: circle a level, mark a pattern. <b>— Line</b> drops a straight line at a price. Drawings stick to their price and time, so they stay in place when you zoom, scroll or change candle size. <b>Undo</b> removes the last one; tap <b>Done</b> to move the chart again.</p>`},
 {k:'styles',n:'Chart styles',h:`<ul><li><b>Candles / hollow</b>: the standard. Hollow = up candles drawn as outlines.</li><li><b>Heikin Ashi</b>: averaged candles that make trends easier to see (fewer color flips) — but they aren't real trade prices.</li><li><b>Bars, line, area</b>: simpler views.</li><li><b>Above/below line</b>: shades green above the window-open price and red below — the clearest Up/Down view.</li></ul>`},
];
function learnUI(){const el=$('indlearn');if(el.dataset.done)return;el.dataset.done='1';
  el.innerHTML=LEARN.map(x=>x.sec?`<div class="lsec">${x.sec}</div>`:`<details${x.k==='how'?' open':''}><summary>${x.n}</summary><div class="lw">${x.h}</div></details>`).join('')}
function indRedraw(){S.drawSig=null;S.viewNew=true;S.indSig=null;if(LW)lwDraw(beatPrice(Date.now()).v)}
// main series in the chosen style
function makeMain(){
  if(!LW)return;
  if(ser){try{LW.removeSeries(ser)}catch(e){}}
  lines={};
  const pf={priceFormat:{type:'price',precision:AS.dp,minMove:Math.pow(10,-AS.dp)}},st=IND.style;
  if(st==='bars')ser=LW.addBarSeries(Object.assign({upColor:'#089981',downColor:'#f23645',thinBars:false},pf));
  else if(st==='line')ser=LW.addLineSeries(Object.assign({color:'#e5e7eb',lineWidth:2},pf));
  else if(st==='area')ser=LW.addAreaSeries(Object.assign({lineColor:'#ff3b3b',topColor:'rgba(255,59,59,.35)',bottomColor:'rgba(255,59,59,0)',lineWidth:2},pf));
  else if(st==='baseline')ser=LW.addBaselineSeries(Object.assign({baseValue:{type:'price',price:0},topLineColor:'#26a69a',topFillColor1:'rgba(38,166,154,.3)',topFillColor2:'rgba(38,166,154,.03)',bottomLineColor:'#ef5350',bottomFillColor1:'rgba(239,83,80,.03)',bottomFillColor2:'rgba(239,83,80,.3)',lineWidth:2},pf));
  else if(st==='hollow')ser=LW.addCandlestickSeries(Object.assign({upColor:'rgba(0,0,0,0)',downColor:'#f23645',borderVisible:true,borderUpColor:'#089981',borderDownColor:'#f23645',wickUpColor:'#089981',wickDownColor:'#f23645'},pf));
  else ser=LW.addCandlestickSeries(Object.assign({upColor:'#089981',downColor:'#f23645',borderVisible:false,wickUpColor:'#089981',wickDownColor:'#f23645'},pf));
  S.drawSig=null;S.viewNew=true;S.baseSet=null;S.mkSig=null;
  if(S.view&&S.view.length)lwDraw(beatPrice(Date.now()).v);
}
function mainData(v){
  const T=c=>Math.floor(c.t/1000),st=IND.style;
  if(st==='line'||st==='area'||st==='baseline')return v.map(c=>({time:T(c),value:c.c}));
  if(st==='ha'){let po=null,pc=null;return v.map(c=>{const hc=(c.o+c.h+c.l+c.c)/4,ho=po==null?(c.o+c.c)/2:(po+pc)/2;po=ho;pc=hc;return {time:T(c),open:ho,high:Math.max(c.h,ho,hc),low:Math.min(c.l,ho,hc),close:hc}})}
  return v.map(c=>({time:T(c),open:c.o,high:c.h,low:c.l,close:c.c}));
}
function paneLayout(){
  if(!LW)return;const on=IND.pane!=='none';
  $('bigfig').classList.toggle('haspane',on);
  try{LW.priceScale('right').applyOptions({scaleMargins:{top:.08,bottom:.22}})}catch(e){}
  try{LW.priceScale('vol').applyOptions({scaleMargins:{top:PHONE()?.88:.82,bottom:0}})}catch(e){}
  try{LW.timeScale().applyOptions({visible:!on})}catch(e){}
  if(on)oscChart();else{S.psw=null;S.ocReady=false;try{LW.applyOptions({rightPriceScale:{minimumWidth:0}})}catch(e){}}
}
// ---- math ----
function atrArr(v,n=14){const tr=v.map((c,i)=>i?Math.max(c.h-c.l,Math.abs(c.h-v[i-1].c),Math.abs(c.l-v[i-1].c)):c.h-c.l);let a=tr[0];return tr.map((x,i)=>a=i<n?(a*i+x)/(i+1):(a*(n-1)+x)/n)}
function smaArr(a,n){let s=0;return a.map((x,i)=>{s+=x;if(i>=n)s-=a[i-n];return i>=n-1?s/n:null})}
function rsiArr(a,n=14){let g=0,l=0;return a.map((x,i)=>{if(!i)return null;const d=x-a[i-1];if(i<=n){g+=Math.max(d,0)/n;l+=Math.max(-d,0)/n;return i===n?100-100/(1+g/(l||1e-9)):null}
  g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;return 100-100/(1+g/(l||1e-9))})}
function supertrend(v,n=10,m=3){const at=atrArr(v,n);let up=0,dn=0,dir=1;return v.map((c,i)=>{const hl=(c.h+c.l)/2,bu=hl-m*at[i],bd=hl+m*at[i];
  if(!i){up=bu;dn=bd;return null}const pc=v[i-1].c;up=pc>up?Math.max(bu,up):bu;dn=pc<dn?Math.min(bd,dn):bd;
  if(c.c>dn)dir=1;else if(c.c<up)dir=-1;return {v:dir>0?up:dn,dir}})}
// Equal highs / lows: swing points (3 bars each side) within 10% of ATR of each other.
function findEqual(v){
  const out=[],n=v.length,L=3,at=atrArr(v),from=Math.max(L,n-220);
  const ph=[],pl=[];
  for(let i=from;i<n-L;i++){let H=true,Lo=true;for(let k=1;k<=L;k++){if(v[i].h<=v[i-k].h||v[i].h<v[i+k].h)H=false;if(v[i].l>=v[i-k].l||v[i].l>v[i+k].l)Lo=false}
    if(H)ph.push(i);if(Lo)pl.push(i)}
  const pair=(P,hi)=>{const res=[];for(let a=0;a<P.length;a++)for(let b=a+1;b<P.length;b++){const i=P[a],j=P[b];if(j-i<3)continue;
      const pa=hi?v[i].h:v[i].l,pb=hi?v[j].h:v[j].l,tol=Math.max(at[j]*.1,pb*.00004);if(Math.abs(pa-pb)>tol)continue;
      const lvl=hi?Math.max(pa,pb):Math.min(pa,pb);let broke=false;for(let k=i+1;k<j;k++)if(hi?v[k].h>lvl+tol:v[k].l<lvl-tol){broke=true;break}if(broke)continue;
      let sw=null;for(let k=j+1;k<n;k++)if(hi?v[k].h>lvl:v[k].l<lvl){sw=k;break}
      res.push({hi,lvl,i,j,sw,t1:v[i].t,t2:v[j].t,ts:sw!=null?v[sw].t:null})}
    // keep the most recent per level, newest first
    res.sort((x,y)=>y.j-x.j);const kept=[];res.forEach(r=>{if(!kept.some(k=>Math.abs(k.lvl-r.lvl)<=Math.max(at[n-1]*.15,r.lvl*.00005)))kept.push(r)});return kept};
  const H=pair(ph,true),Lw=pair(pl,false);
  return [...H.filter(x=>x.sw==null).slice(0,3),...H.filter(x=>x.sw!=null).slice(0,2),...Lw.filter(x=>x.sw==null).slice(0,3),...Lw.filter(x=>x.sw!=null).slice(0,2)];
}
function findFVG(v){
  const at=atrArr(v),out=[],n=v.length;
  for(let i=Math.max(2,n-200);i<n;i++){const a=v[i-2],c=v[i];
    if(c.l>a.h&&c.l-a.h>at[i]*.35)out.push({up:true,top:c.l,bot:a.h,t:v[i-1].t,i});
    if(c.h<a.l&&a.l-c.h>at[i]*.35)out.push({up:false,top:a.l,bot:c.h,t:v[i-1].t,i})}
  // keep only unfilled gaps; a gap shrinks as price trades into it
  const open=[];out.forEach(g=>{let top=g.top,bot=g.bot,ok=true;for(let k=g.i+1;k<n;k++){if(g.up){if(v[k].l<=bot){ok=false;break}top=Math.min(top,v[k].l)}else{if(v[k].h>=top){ok=false;break}bot=Math.max(bot,v[k].h)}}
    if(ok&&top-bot>at[n-1]*.15)open.push(Object.assign({},g,{top,bot}))});
  return open.slice(-3);
}
// Gaussian filter (DonovanWall): N cascaded 1-pole stages with beta/alpha from the sampling period.
function gaussF(x,period,poles){
  const beta=(1-Math.cos(2*Math.PI/period))/(Math.pow(1.414,2/poles)-1),alpha=-beta+Math.sqrt(beta*beta+2*beta);
  let y=x.slice();for(let p=0;p<poles;p++){let prev=y[0];y=y.map((v,i)=>prev=i?alpha*v+(1-alpha)*prev:v)}return y;
}
function gaussChannel(v,P){
  const src=v.map(c=>P.src==='close'?c.c:P.src==='ohlc4'?(c.o+c.h+c.l+c.c)/4:(c.h+c.l+c.c)/3);
  const tr=v.map((c,i)=>i?Math.max(c.h-c.l,Math.abs(c.h-v[i-1].c),Math.abs(c.l-v[i-1].c)):c.h-c.l);
  const per=Math.max(2,+P.period||144),po=Math.min(4,Math.max(1,Math.round(+P.poles||4))),m=+P.mult||1.414;
  const mid=gaussF(src,per,po),ftr=gaussF(tr,per,po);
  return mid.map((x,i)=>({mid:x,up:x+ftr[i]*m,lo:x-ftr[i]*m,rise:i?x>mid[i-1]:true}));
}
// ---- TradingView-exact building blocks (Pine's ta.* functions) ----
// ta.ema: blank for the first length-1 bars, then seeded with the SMA of the first `length` values (TradingView / TA-Lib convention).
function emaTV(a,n){n=Math.max(1,Math.round(n));const out=new Array(a.length).fill(null),k=2/(n+1);let s=0,c=0,e=null;
  for(let i=0;i<a.length;i++){const x=a[i];if(x==null||!isFinite(x)){if(e==null){s=0;c=0}continue}
    if(e==null){s+=x;c++;if(c===n){e=s/n;out[i]=e}}else{e=x*k+e*(1-k);out[i]=e}}return out}
// ta.sma over values that may start blank: needs `n` real values in a row
function smaN(a,n){n=Math.max(1,Math.round(n));const out=new Array(a.length).fill(null);let s=0,c=0;
  for(let i=0;i<a.length;i++){const x=a[i];if(x==null||!isFinite(x)){s=0;c=0;continue}s+=x;c++;if(c>n){s-=a[i-n];c=n}if(c===n)out[i]=s/n}return out}
// ta.stdev (population, like TradingView)
function stdevN(a,n){const m=smaN(a,n);return a.map((x,i)=>{if(m[i]==null)return null;let q=0;for(let k=i-n+1;k<=i;k++)q+=(a[k]-m[i])**2;return Math.sqrt(q/n)})}
const highestN=(a,n)=>a.map((x,i)=>{if(i<n-1)return null;let h=-Infinity;for(let k=i-n+1;k<=i;k++)h=Math.max(h,a[k]);return h});
const lowestN=(a,n)=>a.map((x,i)=>{if(i<n-1)return null;let l=Infinity;for(let k=i-n+1;k<=i;k++)l=Math.min(l,a[k]);return l});
// ta.linreg(src, length, 0): value of the least-squares line at the current bar
function linregN(a,n){return a.map((x,i)=>{if(i<n-1)return null;let sx=0,sy=0,sxy=0,sxx=0;for(let k=0;k<n;k++){const y=a[i-n+1+k];if(y==null||!isFinite(y))return null;sx+=k;sy+=y;sxy+=k*y;sxx+=k*k}
  const sl=(n*sxy-sx*sy)/(n*sxx-sx*sx),ic=(sy-sl*sx)/n;return ic+sl*(n-1)})}
const trArr=v=>v.map((c,i)=>i?Math.max(c.h-c.l,Math.abs(c.h-v[i-1].c),Math.abs(c.l-v[i-1].c)):c.h-c.l);
// Stoch RSI (TradingView built-in): K = sma(stoch(rsi), k), D = sma(K, d)
function stochRsi(C,P){const r=rsiArr(C,Math.max(2,Math.round(P.rsiLen))),n=Math.max(2,Math.round(P.stochLen));
  const st=r.map((x,i)=>{if(x==null||i<n-1)return null;let h=-Infinity,l=Infinity;for(let k=i-n+1;k<=i;k++){if(r[k]==null)return null;h=Math.max(h,r[k]);l=Math.min(l,r[k])}return h===l?0:(x-l)/(h-l)*100});
  const K=smaN(st,P.k),D=smaN(K,P.d);return {K,D}}
// Squeeze Momentum [LazyBear], as published on TradingView
function squeeze(v,P){const C=v.map(c=>c.c),H=v.map(c=>c.h),L=v.map(c=>c.l),bl=Math.round(P.bbLen),kl=Math.round(P.kcLen);
  const basis=smaN(C,bl),dev=stdevN(C,bl).map(x=>x==null?null:x*P.bbMult),ma=smaN(C,kl),rng=P.tr?trArr(v):v.map(c=>c.h-c.l),rma=smaN(rng,kl);
  const hh=highestN(H,kl),ll=lowestN(L,kl),sm=smaN(C,kl);
  const d=C.map((x,i)=>hh[i]==null||sm[i]==null?null:x-((hh[i]+ll[i])/2+sm[i])/2),val=linregN(d,kl);
  return C.map((x,i)=>{if(basis[i]==null||ma[i]==null||rma[i]==null)return null;const ub=basis[i]+dev[i],lb=basis[i]-dev[i],uk=ma[i]+rma[i]*P.kcMult,lk=ma[i]-rma[i]*P.kcMult;
    const on=lb>lk&&ub<uk,off=lb<lk&&ub>uk;return {val:val[i],on,off}})}
// WaveTrend [LazyBear]: wt1 = ema(ci, n2), wt2 = sma(wt1, 4)
function waveTrend(v,P){const ap=v.map(c=>(c.h+c.l+c.c)/3),esa=emaTV(ap,P.n1),d=emaTV(ap.map((x,i)=>esa[i]==null?null:Math.abs(x-esa[i])),P.n1);
  const ci=ap.map((x,i)=>esa[i]==null||d[i]==null||!d[i]?null:(x-esa[i])/(0.015*d[i])),w1=emaTV(ci,P.n2),w2=smaN(w1,4);return {w1,w2}}
// UT Bot Alerts (QuantNomad): ATR trailing stop on the close; Buy/Sell when price crosses it
function utBot(v,P){const at=atrArr(v,Math.max(1,Math.round(P.atr))),C=v.map(c=>c.c);let ts=0;const out=[];
  for(let i=0;i<v.length;i++){const src=C[i],loss=P.key*at[i],pts=ts,psrc=i?C[i-1]:src;
    ts=src>pts&&psrc>pts?Math.max(pts,src-loss):src<pts&&psrc<pts?Math.min(pts,src+loss):src>pts?src-loss:src+loss;
    const buy=i>0&&src>ts&&psrc<=pts,sell=i>0&&src<ts&&psrc>=pts;out.push({ts,long:src>ts,buy,sell})}
  return out.map((x,i)=>i<Math.max(2,Math.round(P.atr))?null:x)}
// Supertrend (TradingView's ta.supertrend). dir 1 = up (line under price), -1 = down.
function superTV(v,P){const n=Math.max(1,Math.round(P.atr)),f=+P.factor||3,at=atrArr(v,n);let pu=null,pl=null,pst=null,dir=1;
  return v.map((c,i)=>{const hl=(c.h+c.l)/2;let up=hl+f*at[i],lo=hl-f*at[i];const pc=i?v[i-1].c:c.c;
    if(pl!=null)lo=lo>pl||pc<pl?lo:pl;if(pu!=null)up=up<pu||pc>pu?up:pu;
    if(i<n)dir=-1;else if(pst===pu)dir=c.c>up?1:-1;else dir=c.c<lo?-1:1;
    const st=dir>0?lo:up;pu=up;pl=lo;pst=st;return i<n?null:{v:st,dir}})}
// Market structure: swing highs/lows (len bars each side); a close beyond the last swing = BOS with the trend, CHoCH against it.
function structure(v,len){const n=v.length,L=Math.max(2,Math.round(len)),out=[];let hi=null,lo=null,trend=0;
  for(let i=L;i<n;i++){const j=i-L;if(j>=L){let H=true,Lw=true;for(let k=1;k<=L;k++){if(v[j].h<=v[j-k].h||v[j].h<v[j+k].h)H=false;if(v[j].l>=v[j-k].l||v[j].l>v[j+k].l)Lw=false}
      if(H)hi={p:v[j].h,t:v[j].t,used:false};if(Lw)lo={p:v[j].l,t:v[j].t,used:false}}
    const c=v[i].c;
    if(hi&&!hi.used&&c>hi.p){out.push({bull:true,kind:trend<0?'CHoCH':'BOS',p:hi.p,t1:hi.t,t2:v[i].t});hi.used=true;trend=1}
    if(lo&&!lo.used&&c<lo.p){out.push({bull:false,kind:trend>0?'CHoCH':'BOS',p:lo.p,t1:lo.t,t2:v[i].t});lo.used=true;trend=-1}}
  return {breaks:out.slice(-6),trend,hi:hi&&!hi.used?hi:null,lo:lo&&!lo.used?lo:null}}
const RIB_BULL=['#fff176','#ffee58','#ffd54f','#ffca28','#ffb300','#ffa000','#fb8c00','#f57c00'],RIB_BEAR=['#84ffff','#4dd0e1','#26c6da','#00acc1','#0097a7','#1e88e5','#1565c0','#0d47a1'];
// ---- draw ----
const ISC={};
function lineSer(key,opt,ch){ch=ch||LW;if(!IS[key]){IS[key]=ch.addLineSeries(Object.assign({lineWidth:1.5,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false},opt));ISC[key]=ch}return IS[key]}
function dropSer(key){if(IS[key]){try{(ISC[key]||LW).removeSeries(IS[key])}catch(e){}delete IS[key];delete ISC[key]}}
function indDraw(v){
  if(!LW||!v.length)return;
  // Full recalculation when a candle opens or a setting changes; live ticks inside the same candle refresh at most every 2s.
  const shape=v.length+'|'+v[0].t+'|'+v[v.length-1].t+'|'+JSON.stringify(IND)+JSON.stringify(INDP)+'|'+(S.legOpen?1:0),sig=shape+'|'+v[v.length-1].c,now=Date.now();
  if(sig===S.indSig)return;if(S.indSig&&S.indShape===shape&&now-(S.indAt||0)<2000)return;const tick=S.indShape===shape;S.indSig=sig;S.indShape=shape;S.indAt=now;
  // live tick: only the newest point changes, so update it instead of resending every point
  const setS=(ser0,data)=>{if(tick&&ser0.__n===data.length&&data.length){try{ser0.update(data[data.length-1]);return}catch(e){}}ser0.setData(data);ser0.__n=data.length};const _t0=performance.now();S.indRuns=(S.indRuns||0)+1;
  const T=c=>Math.floor(c.t/1000),C=v.map(c=>c.c);let lg=[];
  const put=(key,on,vals,opt)=>{if(!on){dropSer(key);return}const s=lineSer(key,opt);setS(s,vals.map((x,i)=>x==null?null:{time:T(v[i]),value:x}).filter(Boolean))};
  // same, but a blank value breaks the line (TradingView's "line with breaks")
  const putBr=(key,on,vals,opt,colF)=>{if(!on){dropSer(key);return}const s=lineSer(key,opt);setS(s,vals.map((x,i)=>x==null?{time:T(v[i])}:colF?{time:T(v[i]),value:x,color:colF(i)}:{time:T(v[i]),value:x}))};
  // Gaussian Channel
  S.gcd=null;
  if(IND.gc){const g=gaussChannel(v,INDP.gc),col=x=>x.rise?'#089981':'#f23645',skip=Math.min(v.length-1,Math.floor((+INDP.gc.period||144)/4));
    const mk=f=>g.map((x,i)=>i<skip?null:{time:T(v[i]),value:f(x),color:col(x)}).filter(Boolean);
    setS(lineSer('gcm',{lineWidth:2}),mk(x=>x.mid));setS(lineSer('gcu',{lineWidth:1}),mk(x=>x.up));setS(lineSer('gcl',{lineWidth:1}),mk(x=>x.lo));
    S.gcd={g,skip};const l=g[g.length-1];lg.push([col(l),'GC '+INDP.gc.period+' '+INDP.gc.poles+'p · '+fz(l.lo)+' / '+fz(l.mid)+' / '+fz(l.up),'gc'])}
  else ['gcm','gcu','gcl'].forEach(dropSer);
  // EMA ribbon (TradingView EMAs: seeded with an SMA, blank until each has enough bars)
  S.ribd=null;
  for(let k=0;k<8;k++){if(!IND.rib){dropSer('rb'+k);continue}}
  if(IND.rib){const L=INDP.rib.lens.map(x=>Math.max(1,Math.round(+x||20))),E=L.map(n=>emaTV(C,n)),n1=C.length-1,bull=(E[0][n1]||0)>(E[7][n1]||0),pal=bull?RIB_BULL:RIB_BEAR;
    E.forEach((e,k)=>put('rb'+k,true,e,{color:pal[k],lineWidth:k===0||k===7?2:1}));
    S.ribd={E,L,bull};lg.push([pal[0],'Ribbon '+L[0]+'–'+L[7]+' '+(bull?'bull':'bear'),'rib'])}
  // EMAs
  const e9=IND.e921?emaTV(C,9):null,e21=IND.e921?emaTV(C,21):null;
  put('e9',IND.e921,e9,{color:'#38bdf8'});put('e21',IND.e921,e21,{color:'#0ea5e9',lineStyle:0,lineWidth:2});
  put('e50',IND.e50,IND.e50?emaTV(C,50):[],{color:'#f472b6'});put('e200',IND.e50,IND.e50?emaTV(C,200):[],{color:'#db2777',lineWidth:2});
  if(IND.e921)lg.push(['#38bdf8','EMA 9 '+fz(e9[e9.length-1])],['#0ea5e9','EMA 21 '+fz(e21[e21.length-1])]);
  if(IND.e50)lg.push(['#f472b6','EMA 50'],['#db2777','EMA 200']);
  // Bollinger Bands (TradingView colors: blue basis, red upper, green lower)
  if(IND.bb){const P=INDP.bb,n=Math.max(2,Math.round(P.len)),m=smaN(C,n),sd=stdevN(C,n);
    put('bbm',true,m,{color:'#2962ff',lineWidth:1});put('bbu',true,m.map((x,i)=>x==null?null:x+P.mult*sd[i]),{color:'#f23645',lineWidth:1});put('bbl',true,m.map((x,i)=>x==null?null:x-P.mult*sd[i]),{color:'#089981',lineWidth:1});
    S.bbd={m,sd,mult:P.mult};lg.push(['#2962ff','BB '+n+', '+P.mult,'bb'])}
  else{['bbm','bbu','bbl'].forEach(dropSer);S.bbd=null}
  // VWAP (anchored to the 00:00 UTC session, hlc3, like TradingView's default)
  if(IND.vwap){let day=null,pv=0,vv=0;const w=v.map(c=>{const d=Math.floor(c.t/864e5);if(d!==day){day=d;pv=0;vv=0}const tp=(c.h+c.l+c.c)/3,vol=c.v>0?c.v:1;pv+=tp*vol;vv+=vol;return pv/vv});
    put('vwap',true,w,{color:'#2962ff',lineWidth:2});lg.push(['#2962ff','VWAP '+fz(w[w.length-1])])}else dropSer('vwap');
  // Supertrend: separate up / down lines with breaks at each flip (like TradingView)
  if(IND.st){const st=superTV(v,INDP.st);
    putBr('stu',true,st.map(x=>x&&x.dir>0?x.v:null),{color:'#089981',lineWidth:2});putBr('std',true,st.map(x=>x&&x.dir<0?x.v:null),{color:'#f23645',lineWidth:2});
    const l=st[st.length-1];if(l)lg.push([l.dir>0?'#089981':'#f23645','Supertrend '+INDP.st.atr+', '+INDP.st.factor+' · '+(l.dir>0?'UP':'DOWN')+' '+fz(l.v),'st'])}
  else ['stu','std','st'].forEach(dropSer);
  // UT Bot: trailing stop + Buy/Sell labels
  S.utMk=[];
  if(IND.ut){const u=utBot(v,INDP.ut);
    putBr('ut',!!INDP.ut.line,u.map(x=>x?x.ts:null),{lineWidth:1,lineStyle:0},i=>u[i]&&u[i].long?'rgba(34,211,238,.85)':'rgba(244,114,182,.85)');
    const forming=v[v.length-1].t+cur.bms>Date.now();
    u.forEach((x,i)=>{if(!x||!(x.buy||x.sell))return;const pend=forming&&i===v.length-1;
      S.utMk.push({time:T(v[i]),position:x.buy?'belowBar':'aboveBar',color:pend?(x.buy?'rgba(34,211,238,.45)':'rgba(244,114,182,.45)'):(x.buy?'#22d3ee':'#f472b6'),shape:x.buy?'arrowUp':'arrowDown',text:pend?(x.buy?'Buy?':'Sell?'):(x.buy?'Buy':'Sell')})});
    S.utMk=S.utMk.slice(PHONE()?-6:-14);const l=u[u.length-1];if(l)lg.push([l.long?'#22d3ee':'#f472b6','UT Bot '+INDP.ut.key+'/'+INDP.ut.atr+' · '+(l.long?'long':'short')+' side · stop '+fz(l.ts),'ut'])}
  else dropSer('ut');
  applyMarkers();
  // Previous day high/low
  if(IND.pd){const today=Math.floor(v[v.length-1].t/864e5),pv=v.filter(c=>Math.floor(c.t/864e5)===today-1);
    if(pv.length>=1&&(cur.bms<864e5?pv.length>10:true)){const H=Math.max(...pv.map(c=>c.h)),L=Math.min(...pv.map(c=>c.l));setLine('pdh',H,{color:'#e5e7eb',lineStyle:1,title:'PDH'});setLine('pdeq',+((H+L)/2).toFixed(AS.dp),{color:'#9ca3af',lineStyle:3,title:'PD EQ'});setLine('pdl',L,{color:'#e5e7eb',lineStyle:1,title:'PDL'});
      const c=v[v.length-1].c;lg.push(['#e5e7eb','PDH '+fz(H)+' · EQ '+fz((H+L)/2)+' · PDL '+fz(L)+(c>(H+L)/2?' · premium':' · discount')])}
    else{['pdh','pdeq','pdl'].forEach(k=>setLine(k,null));lg.push(['#e5e7eb','Prev day levels: need yesterday on the chart'])}}
  else ['pdh','pdeq','pdl'].forEach(k=>setLine(k,null));
  if(IND.dopen){const today=Math.floor(v[v.length-1].t/864e5),f=v.find(c=>Math.floor(c.t/864e5)===today);if(f&&f!==v[0]){setLine('dopen',f.o,{color:'#60a5fa',lineStyle:2,title:'Day open'});lg.push(['#60a5fa','Day open '+fz(f.o)])}else setLine('dopen',null)}
  else setLine('dopen',null);
  // Lower panel (its own synced chart). Blank values stay as whitespace so both charts line up bar for bar.
  const PANEKEYS=['rsi','rsis','mh','mm','ms','srk','srd','sqh','sqd','wtd','wt1','wt2','opm','ofr'];
  if(IND.pane!=='none'&&oscChart()){
    const wsData=vals=>v.map((c,i)=>vals[i]==null||!isFinite(vals[i])?{time:T(c)}:{time:T(c),value:vals[i]});
    const putO=(key,vals,opt)=>{setS(lineSer(key,Object.assign({lastValueVisible:false},opt),OC),wsData(vals));return IS[key]};
    const keep=k=>PANEKEYS.filter(x=>!k.includes(x)).forEach(dropSer);
    const levels=(srs,lv,col)=>{const key=lv.join();if(srs.__lv!==key){(srs.__pl||[]).forEach(h=>{try{srs.removePriceLine(h)}catch(e){}});srs.__pl=lv.map((p,i)=>srs.createPriceLine({price:p,color:col&&col[i]||'#787b86',lineStyle:2,lineWidth:1,axisLabelVisible:false}));srs.__lv=key}};
    const fix=(srs,a,b)=>{if(srs.__fx!==a+':'+b){srs.__fx=a+':'+b;srs.applyOptions({autoscaleInfoProvider:()=>({priceRange:{minValue:a,maxValue:b}})})}};
    OCV.clear();const first=!S.ocReady,pane=IND.pane;
    if(pane==='rsi'){keep(['rsi','rsis']);const R=INDP.rsi,r=rsiArr(C,Math.max(2,Math.round(+R.len||14)));
      ocMain=putO('rsi',r,{color:R.color,lineWidth:2,lastValueVisible:true,crosshairMarkerVisible:true,priceFormat:{type:'price',precision:1,minMove:.1}});ocMain.applyOptions({color:R.color});
      r.forEach((x,i)=>{if(x!=null)OCV.set(T(v[i]),x)});levels(ocMain,[+R.ob||70,50,+R.os||30],['#787b86','#434651','#787b86']);fix(ocMain,0,100);
      if(R.sma){putO('rsis',smaN(r,Math.max(2,Math.round(+R.smaLen||14))),{color:'#f5b942',lineWidth:1})}else dropSer('rsis');
      lg.push([R.color,'RSI '+R.len+' · '+Math.round(r[r.length-1]||0),'rsi'])}
    else if(pane==='srsi'){keep(['srk','srd']);const P=INDP.srsi,{K,D}=stochRsi(C,P);
      ocMain=putO('srk',K,{color:'#2962ff',lineWidth:1.5,lastValueVisible:true,crosshairMarkerVisible:true,priceFormat:{type:'price',precision:1,minMove:.1}});putO('srd',D,{color:'#ff6d00',lineWidth:1.5});
      K.forEach((x,i)=>{if(x!=null)OCV.set(T(v[i]),x)});levels(ocMain,[+P.ob,50,+P.os],['#787b86','#434651','#787b86']);fix(ocMain,0,100);
      const k=K[K.length-1],d=D[D.length-1];lg.push(['#2962ff','Stoch RSI '+P.k+' '+P.d+' '+P.rsiLen+' '+P.stochLen+' · K '+Math.round(k||0)+' D '+Math.round(d||0)+(k>d?' ↑':' ↓'),'srsi'])}
    else if(pane==='macd'){keep(['mh','mm','ms']);const P=INDP.macd,f=emaTV(C,P.fast),sl=emaTV(C,P.slow),m=f.map((x,i)=>x==null||sl[i]==null?null:x-sl[i]),sg=emaTV(m,P.sig);
      if(!IS.mh){IS.mh=OC.addHistogramSeries({priceLineVisible:false,lastValueVisible:false,priceFormat:{type:'price',precision:AS.dp,minMove:Math.pow(10,-AS.dp)}});ISC.mh=OC}
      const hs=m.map((x,i)=>x==null||sg[i]==null?null:x-sg[i]);
      setS(IS.mh,hs.map((x,i)=>x==null?{time:T(v[i])}:{time:T(v[i]),value:x,color:x>=0?(hs[i-1]!=null&&hs[i-1]<x?'#26a69a':'#b2dfdb'):(hs[i-1]!=null&&hs[i-1]<x?'#ffcdd2':'#ff5252')}));
      ocMain=putO('mm',m,{color:'#2962ff',lineWidth:1.5,lastValueVisible:true});putO('ms',sg,{color:'#ff6d00',lineWidth:1.5});
      m.forEach((x,i)=>{if(x!=null)OCV.set(T(v[i]),x)});
      lg.push(['#2962ff','MACD '+P.fast+' '+P.slow+' '+P.sig+' · '+((m[m.length-1]||0)>=(sg[sg.length-1]||0)?'above signal':'below signal'),'macd'])}
    else if(pane==='sqz'){keep(['sqh','sqd']);const P=INDP.sqz,q=squeeze(v,P);
      if(!IS.sqh){IS.sqh=OC.addHistogramSeries({priceLineVisible:false,lastValueVisible:false,priceFormat:{type:'price',precision:AS.dp,minMove:Math.pow(10,-AS.dp)}});ISC.sqh=OC}
      setS(IS.sqh,q.map((x,i)=>{if(!x||x.val==null)return {time:T(v[i])};const pv=q[i-1]&&q[i-1].val!=null?q[i-1].val:0;return {time:T(v[i]),value:x.val,color:x.val>0?(x.val>pv?'#00e676':'#1b8a3a'):(x.val<pv?'#ff1744':'#8b1a1a')}}));
      if(!IS.sqd){IS.sqd=OC.addLineSeries({lineVisible:false,pointMarkersVisible:true,pointMarkersRadius:PHONE()?2:2.5,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false});ISC.sqd=OC}
      setS(IS.sqd,q.map((x,i)=>!x?{time:T(v[i])}:{time:T(v[i]),value:0,color:x.on?'#ff9800':x.off?'#9ca3af':'#2962ff'}));
      ocMain=IS.sqh;q.forEach((x,i)=>{if(x&&x.val!=null)OCV.set(T(v[i]),x.val)});
      const l=q[q.length-1];if(l)lg.push([l.on?'#ff9800':l.val>0?'#00e676':'#ff1744','Squeeze '+(l.on?'ON — building':'off')+' · momentum '+(l.val>0?'up':'down'),'sqz'])}
    else if(pane==='wt'){keep(['wtd','wt1','wt2']);const P=INDP.wt,{w1,w2}=waveTrend(v,P);
      if(!IS.wtd){IS.wtd=OC.addBaselineSeries({baseValue:{type:'price',price:0},topLineColor:'rgba(0,0,0,0)',bottomLineColor:'rgba(0,0,0,0)',topFillColor1:'rgba(41,98,255,.28)',topFillColor2:'rgba(41,98,255,.05)',bottomFillColor1:'rgba(41,98,255,.05)',bottomFillColor2:'rgba(41,98,255,.28)',priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false});ISC.wtd=OC}
      setS(IS.wtd,wsData(w1.map((x,i)=>x==null||w2[i]==null?null:x-w2[i])));
      ocMain=putO('wt1',w1,{color:'#26a69a',lineWidth:1.5,lastValueVisible:true});const w2s=putO('wt2',w2,{color:'#ef5350',lineWidth:1,lineStyle:2});
      levels(ocMain,[+P.ob,53,0,-53,+P.os],['#ef5350','rgba(239,83,80,.5)','#434651','rgba(38,166,154,.5)','#26a69a']);
      const mk=[];for(let i=1;i<v.length;i++){if(w1[i]==null||w2[i]==null||w1[i-1]==null||w2[i-1]==null)continue;const up=w1[i-1]<=w2[i-1]&&w1[i]>w2[i],dn=w1[i-1]>=w2[i-1]&&w1[i]<w2[i];
        if(up||dn)mk.push({time:T(v[i]),position:'inBar',color:up?'#00e676':'#ff1744',shape:'circle',size:.6})}
      const mks=JSON.stringify(mk.slice(-40));if(ocMain.__mk!==mks){ocMain.__mk=mks;try{ocMain.setMarkers(mk.slice(-40))}catch(e){}}
      w1.forEach((x,i)=>{if(x!=null)OCV.set(T(v[i]),x)});
      const a=w1[w1.length-1],b=w2[w2.length-1];lg.push(['#26a69a','WaveTrend '+P.n1+' '+P.n2+' · '+Math.round(a||0)+(a>b?' ↑':' ↓')+(a>=P.ob?' overbought':a<=P.os?' oversold':''),'wt'])}
    else if(pane==='odds'){keep(['opm','ofr']);const L=oddsSeries(v);
      ocMain=putO('opm',L.pm,{color:'#e6e8ee',lineWidth:2,lastValueVisible:true,crosshairMarkerVisible:true,priceFormat:{type:'price',precision:0,minMove:1}});
      putO('ofr',L.fr,{color:'#f5b942',lineWidth:1.5,lineStyle:2});levels(ocMain,[50],['#434651']);fix(ocMain,0,100);
      L.pm.forEach((x,i)=>{if(x!=null)OCV.set(T(v[i]),x)});
      const a=L.lastPm,b=L.lastFr;
      lg.push(['#e6e8ee',cur.bms>15*60000?'Odds: use a 1m–15m chart':a!=null&&b!=null?'Polymarket '+Math.round(a)+'¢ · Blinko '+Math.round(b)+'% · Up '+(b>=a?'cheap by ':'pricey by ')+Math.abs(Math.round(b-a)):'Odds: recording — fills in as you watch','odds']);
      oddsBackfill()}
    if(first){S.ocReady=true;try{const r=LW.timeScale().getVisibleLogicalRange();if(r)OC.timeScale().setVisibleLogicalRange(r)}catch(e){}}
    alignScales();
  }
  else{PANEKEYS.forEach(dropSer);ocMain=null;S.ocReady=false}
  // Overlay shapes
  const vClosed=v[v.length-1].t+cur.bms>Date.now()?v.slice(0,-1):v;      // the live candle can still change: confirm breaks on closes only
  EQ=IND.eq?findEqual(v):[];FVG=IND.fvg?findFVG(v):[];MSB=IND.ms?structure(vClosed.slice(-400),INDP.ms.len):null;
  if(IND.eq){const a=EQ.filter(x=>x.sw==null);lg.push(['#f5b942',a.length?'Equal H/L: '+a.map(x=>(x.hi?'EQH ':'EQL ')+fz(x.lvl)).join(' · '):'Equal H/L: none open'])}
  if(IND.fvg)lg.push(['#a78bfa','FVG '+FVG.length+' open']);
  if(MSB&&MSB.breaks){const b=MSB.breaks[MSB.breaks.length-1];lg.push([MSB.trend>0?'#26a69a':MSB.trend<0?'#ef5350':'#9ca3af','Structure '+(MSB.trend>0?'bullish':MSB.trend<0?'bearish':'—')+(b?' · last '+b.kind+' '+(b.bull?'up':'down'):''),'ms'])}
  if(IND.vp)lg.push(['#2962ff','Volume profile '+INDP.vp.rows+' rows','vp']);
  const isPane=x=>['rsi','srsi','macd','sqz','wt','odds'].includes(x[2]),pl=lg.filter(isPane);lg=lg.filter(x=>!isPane(x));
  $('osclegend').innerHTML=pl.map(([c,t,k])=>`<i style="color:${c}">${k&&INDSET[k]?`<button class="gear" data-k="${k}" aria-label="${esc(t)} settings">⚙</button> `:''}${esc(t)}</i>`).join('');
  $('osclegend').querySelectorAll('.gear').forEach(b=>b.onclick=e=>{e.stopPropagation();openSettings(b.dataset.k)});
  const MAXL=PHONE()?3:6,more=lg.length>MAXL+1&&!S.legOpen,shown=more?lg.slice(0,MAXL):lg;
  $('indlegend').innerHTML=shown.map(([c,t,k])=>`<i style="color:${c}">${k&&(INDSET[k]||k==='rib')?`<button class="gear" data-k="${k}" aria-label="${esc(t)} settings">⚙</button> `:''}${esc(t)}</i>`).join('')
    +(lg.length>MAXL+1?`<button class="legmore">${S.legOpen?'▴ less':'▾ '+(lg.length-MAXL)+' more'}</button>`:'');
  const lm=$('indlegend').querySelector('.legmore');if(lm)lm.onclick=e=>{e.stopPropagation();S.legOpen=!S.legOpen;S.indSig=null;indDraw(S.view)};
  $('indlegend').querySelectorAll('.gear').forEach(b=>b.onclick=e=>{e.stopPropagation();openSettings(b.dataset.k)});
  $('indbtn').classList.toggle('on',INDS.some(([k])=>IND[k])||IND.pane!=='none'||IND.style!=='candles');
  S.indMs=Math.round((performance.now()-_t0)*10)/10;
}
// One marker list on the price series: Blinko's signal arrows + UT Bot labels (sorted by time, only resent when they change)
// Odds history for the lower panel: Polymarket's Up price and Blinko's fair Up odds, per candle of the chart you're on.
S.oddsLog=(LS('oracle.oddslog')||[]).map(a=>({t:a[0]*1000,len:a[1]*60000,pm:a[2],fr:a[3]}));
function oddsRecord(now,m){const q=S.lo&&S.lo.ws===winStart(now)&&S.lo.len===W&&now-S.lo.at<15000?S.lo:null,L=S.oddsLog,l=L[L.length-1];
  if(l&&l.len===W&&now-l.t<2000)return;L.push({t:now,len:W,pm:q?q.up:null,fr:m.pUp!=null?Math.round(m.pUp*10)/10:null});
  if(L.length>9000)L.splice(0,L.length-8000);
  if(now-(S.oddsSaved||0)>30000){S.oddsSaved=now;LS('oracle.oddslog',L.filter(x=>x.t>now-2*36e5).map(x=>[Math.round(x.t/1000),x.len/60000,x.pm,x.fr]))}}
function oddsSeries(v){const n=v.length,pm=new Array(n).fill(null),fr=new Array(n).fill(null),bms=cur.bms;let lastPm=null,lastFr=null;
  if(bms>15*60000||!n)return {pm,fr,lastPm,lastFr};
  const M=new Map(),put=(t,a,b)=>{const k=Math.floor(t/bms)*bms,o=M.get(k)||{};if(a!=null)o.pm=a;if(b!=null)o.fr=b;M.set(k,o)};
  if(S.oddsBack&&S.oddsBack.len===W)S.oddsBack.pts.forEach(([t,a])=>put(t,a,null));
  S.oddsLog.forEach(x=>{if(x.len===W)put(x.t,x.pm,x.fr)});
  v.forEach((c,i)=>{const o=M.get(c.t);if(o){if(o.pm!=null)pm[i]=o.pm;if(o.fr!=null)fr[i]=o.fr}});
  for(let i=n-1;i>=0;i--){if(lastPm==null&&pm[i]!=null)lastPm=pm[i];if(lastFr==null&&fr[i]!=null)lastFr=fr[i];if(lastPm!=null&&lastFr!=null)break}
  return {pm,fr,lastPm,lastFr}}
async function oddsBackfill(){const B=S.oddsBack;if(!MCP||S.demo||S.oddsBusy||(B&&B.len===W&&B.ak===AK&&Date.now()-B.at<180000))return;S.oddsBusy=true;
  try{const h=parse(await MCP.callTool(LINE,'get_history',{asset:AK,market:MKT()+'m',from:Math.floor((Date.now()-6*36e5)/1000)},{cache:false})),pts=[];
    (h&&h.windows||[]).forEach(r=>{const k=r[0]*1000;(r[3]||[]).forEach((u,mi)=>{if(u!=null&&isFinite(u))pts.push([k+mi*60000,+u])})});
    S.oddsBack={len:W,ak:AK,at:Date.now(),pts};S.indSig=null;S.indShape=null;indRedraw()}catch(e){S.oddsBack={len:W,ak:AK,at:Date.now(),pts:[]}}finally{S.oddsBusy=false}}
function applyMarkers(){if(!ser)return;const ut=S.utMk||[],gap=2*cur.bms/1000,sig=(S.sigMk||[]).filter(m=>!ut.some(u=>Math.abs(u.time-m.time)<=gap&&u.position===m.position));
  let xm=[];if(BQ.BChart.extMarks){try{const vt=new Set((S.view||[]).map(c=>Math.floor(c.t/1000)));xm=(BQ.BChart.extMarks()||[]).filter(m=>vt.has(m.time))}catch(e){}}   // Ultra chart marks (ui.js), only on candles the chart shows
  const mk=[...sig,...ut,...xm].sort((a,b)=>a.time-b.time),js=JSON.stringify(mk);if(js!==S.mkSig){S.mkSig=js;try{ser.setMarkers(mk)}catch(e){}}}
// called from drawZones (same overlay canvas): equal highs/lows and fair value gaps
function drawInd(g,right){
  if(!LW||!ser)return;const tsc=LW.timeScale(),X=t=>{const x=tsc.timeToCoordinate(Math.floor(t/1000));return x};
  // Shaded bands: only the candles on screen, one filled shape per run of the same color.
  const v=S.view;let lr=null;try{lr=tsc.getVisibleLogicalRange()}catch(e){}
  const i0=lr?Math.max(0,Math.floor(lr.from)-1):0,i1=lr?Math.min(v.length-1,Math.ceil(lr.to)+1):v.length-1;
  const band=(get,upF,loF,colF)=>{let run=[],col=null;const flush=()=>{if(run.length>1){g.fillStyle=col;g.beginPath();g.moveTo(run[0].x,run[0].yu);for(let k=1;k<run.length;k++)g.lineTo(run[k].x,run[k].yu);for(let k=run.length-1;k>=0;k--)g.lineTo(run[k].x,run[k].yl);g.closePath();g.fill()}};
    for(let i=i0;i<=i1;i++){const d=get(i);if(!d){flush();run=[];continue}const x=X(v[i].t);if(x==null||x>right){flush();run=[];continue}
      const yu=ser.priceToCoordinate(upF(d)),yl=ser.priceToCoordinate(loF(d));if(yu==null||yl==null){flush();run=[];continue}
      const c=colF(d),pt={x,yu,yl};if(c!==col){if(run.length){const last=run[run.length-1];flush();run=[last]}else run=[];col=c}run.push(pt)}
    flush()};
  if(S.gcd&&S.gcd.g.length===v.length)band(i=>i<S.gcd.skip?null:S.gcd.g[i],d=>d.up,d=>d.lo,d=>d.rise?'rgba(8,153,129,.10)':'rgba(242,54,69,.10)');
  if(S.ribd&&INDP.rib.fill&&S.ribd.E[0].length===v.length){const E=S.ribd.E,L=S.ribd.L;band(i=>E[0][i]==null||E[7][i]==null?null:i,i=>E[0][i],i=>E[7][i],()=>S.ribd.bull?'rgba(255,193,7,.10)':'rgba(30,136,229,.12)')}
  if(paneOn()){const y0=$('lw').offsetHeight;
    if(IND.pane==='rsi'&&IS.rsi){const a=IS.rsi.priceToCoordinate(+INDP.rsi.ob||70),b=IS.rsi.priceToCoordinate(+INDP.rsi.os||30);if(a!=null&&b!=null){g.fillStyle='rgba(126,87,194,.09)';g.fillRect(0,y0+Math.min(a,b),right,Math.abs(b-a))}}
    if(IND.pane==='srsi'&&IS.srk){const a=IS.srk.priceToCoordinate(+INDP.srsi.ob),b=IS.srk.priceToCoordinate(+INDP.srsi.os);if(a!=null&&b!=null){g.fillStyle='rgba(33,150,243,.08)';g.fillRect(0,y0+Math.min(a,b),right,Math.abs(b-a))}}
    const cw=g.canvas.width/(window.devicePixelRatio||1);g.strokeStyle='#2a2e39';g.lineWidth=1;g.beginPath();g.moveTo(0,y0+.5);g.lineTo(cw,y0+.5);g.stroke()}
  g.font='bold '+(PHONE()?10:10)+'px -apple-system, BlinkMacSystemFont, Inter, Roboto, Helvetica, Arial, sans-serif';
  FVG.forEach(f=>{const y1=ser.priceToCoordinate(f.top),y2=ser.priceToCoordinate(f.bot);if(y1==null||y2==null)return;let x=X(f.t);if(x==null)x=0;if(x>=right)return;
    const top=Math.min(y1,y2),hh=Math.max(2,Math.abs(y2-y1)),c=f.up?'52,211,153':'167,139,250';g.fillStyle='rgba('+c+',.10)';g.fillRect(x,top,right-x,hh);
    g.strokeStyle='rgba('+c+',.35)';g.lineWidth=1;g.beginPath();g.moveTo(x,top+.5);g.lineTo(right,top+.5);g.moveTo(x,top+hh-.5);g.lineTo(right,top+hh-.5);g.stroke();
    if(hh>=11){g.font='600 9px -apple-system, BlinkMacSystemFont, Inter, Roboto, Helvetica, Arial, sans-serif';const t=f.up?'FVG ↑':'FVG ↓',tw=g.measureText(t).width;g.fillStyle='rgba('+c+',.9)';g.fillText(t,right-tw-6,top+Math.min(hh-2,10))}});
  if(MSB&&MSB.breaks)MSB.breaks.forEach(b=>{const y=ser.priceToCoordinate(b.p);if(y==null)return;let x1=X(b.t1),x2=X(b.t2);if(x2==null||x2<0)return;if(x1==null)x1=0;x2=Math.min(x2,right);if(x1>=right)return;
    const col=b.bull?'#26a69a':'#ef5350';g.strokeStyle=col;g.lineWidth=1;g.setLineDash([5,4]);g.beginPath();g.moveTo(x1,y+.5);g.lineTo(x2,y+.5);g.stroke();g.setLineDash([]);
    g.font='700 '+(PHONE()?9:10)+'px -apple-system, BlinkMacSystemFont, Inter, Roboto, Helvetica, Arial, sans-serif';const t=b.kind,tw=g.measureText(t).width,lx=Math.max(2,Math.min((x1+x2)/2-tw/2,right-tw-2)),ly=b.bull?y-4:y+11;
    g.fillStyle='rgba(19,23,34,.75)';g.fillRect(lx-2,ly-9,tw+4,11);g.fillStyle=col;g.fillText(t,lx,ly)});
  if(IND.vp)drawVP(g,right,X,i0,i1);
  EQ.forEach(e=>{const y=ser.priceToCoordinate(e.lvl);if(y==null)return;let x1=X(e.t1),x2=e.ts?X(e.ts):right;if(x1==null)x1=0;if(x2==null)x2=right;if(x1>=right)return;
    const live=e.sw==null,col=live?'#f5b942':'#6b7280';
    g.strokeStyle=col;g.lineWidth=live?1.5:1;g.setLineDash(live?[]:[4,3]);g.beginPath();g.moveTo(x1,y+.5);g.lineTo(Math.min(x2,right),y+.5);g.stroke();g.setLineDash([]);
    const xb=X(e.t2);[x1,xb].forEach(x=>{if(x!=null&&x<right){g.fillStyle=col;g.beginPath();g.arc(x,y,2.5,0,7);g.fill()}});
    const lbl=(e.hi?'EQH':'EQL')+(live?' '+fz(e.lvl):' swept'),tw=g.measureText(lbl).width+8,lx=Math.max(2,Math.min((live?right-tw-4:Math.min(x2,right)-tw/2),right-tw-2)),ly=e.hi?y-14:y+3;
    g.fillStyle='rgba(0,0,0,.78)';g.fillRect(lx,ly,tw,12);g.fillStyle=col;g.fillText(lbl,lx+4,ly+9)});
}
// Volume profile for the candles on screen: each candle's volume spread over the prices it traded; POC = busiest row,
// value area = the rows around it holding INDP.vp.va % of the volume.
function drawVP(g,right,X,i0,i1){
  const v=S.view,P=INDP.vp,rows=Math.max(8,Math.min(60,Math.round(P.rows)));if(i1-i0<5)return;
  let hi=-Infinity,lo=Infinity,anyVol=false;for(let i=i0;i<=i1;i++){const c=v[i];if(!c)continue;hi=Math.max(hi,c.h);lo=Math.min(lo,c.l);if(c.v>0)anyVol=true}
  if(!(hi>lo))return;const step=(hi-lo)/rows,vol=new Array(rows).fill(0),upv=new Array(rows).fill(0);
  for(let i=i0;i<=i1;i++){const c=v[i];if(!c)continue;const w=anyVol?(c.v||0):1,a=Math.max(0,Math.floor((c.l-lo)/step)),b=Math.min(rows-1,Math.floor((c.h-lo)/step)),n=b-a+1;
    for(let r=a;r<=b;r++){vol[r]+=w/n;if(c.c>=c.o)upv[r]+=w/n}}
  const tot=vol.reduce((a,x)=>a+x,0);if(!tot)return;let poc=0;vol.forEach((x,r)=>{if(x>vol[poc])poc=r});
  let lo2=poc,hi2=poc,acc=vol[poc];while(acc<tot*P.va/100&&(lo2>0||hi2<rows-1)){const dn=lo2>0?vol[lo2-1]:-1,up=hi2<rows-1?vol[hi2+1]:-1;if(up>=dn){hi2++;acc+=vol[hi2]}else{lo2--;acc+=vol[lo2]}}
  const maxW=right*(PHONE()?.32:.24),mx=Math.max(...vol);
  for(let r=0;r<rows;r++){const yT=ser.priceToCoordinate(lo+(r+1)*step),yB=ser.priceToCoordinate(lo+r*step);if(yT==null||yB==null)continue;
    const h=Math.max(1,Math.abs(yB-yT)-1),w=vol[r]/mx*maxW,inVA=r>=lo2&&r<=hi2,uw=vol[r]?w*upv[r]/vol[r]:0;
    g.fillStyle=inVA?'rgba(38,166,154,.38)':'rgba(38,166,154,.16)';g.fillRect(right-w,Math.min(yT,yB),uw,h);
    g.fillStyle=inVA?'rgba(239,83,80,.38)':'rgba(239,83,80,.16)';g.fillRect(right-w+uw,Math.min(yT,yB),w-uw,h)}
  const yp=ser.priceToCoordinate(lo+(poc+.5)*step);if(yp!=null){g.strokeStyle='#ff9800';g.lineWidth=1;g.setLineDash([2,3]);g.beginPath();g.moveTo(0,yp+.5);g.lineTo(right,yp+.5);g.stroke();g.setLineDash([]);
    g.font='700 10px -apple-system, BlinkMacSystemFont, Inter, Roboto, Helvetica, Arial, sans-serif';const t='POC '+fz(lo+(poc+.5)*step),tw=g.measureText(t).width,lx=Math.max(4,right-vol[poc]/mx*maxW-tw-14);g.fillStyle='rgba(19,23,34,.85)';g.fillRect(lx,yp-13,tw+8,12);g.fillStyle='#ff9800';g.fillText(t,lx+4,yp-4)}
  S.vpd={poc:lo+(poc+.5)*step,vah:lo+(hi2+1)*step,val:lo+lo2*step};
}
const LWLOOK=()=>({autoSize:true,layout:{background:{type:'solid',color:'#0b0c0f'},textColor:'#9a9da6',fontFamily:"-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",fontSize:PHONE()?12:11.5},
    grid:{vertLines:{color:PHONE()?'rgba(0,0,0,0)':'rgba(255,255,255,.035)'},horzLines:{color:'rgba(255,255,255,.04)'}},crosshair:{mode:0,vertLine:{color:'rgba(255,255,255,.35)',style:3,labelBackgroundColor:'#26282f'},horzLine:{color:'rgba(255,255,255,.35)',style:3,labelBackgroundColor:'#26282f'}},
    rightPriceScale:{borderColor:'rgba(255,255,255,.06)'},timeScale:{borderColor:'rgba(255,255,255,.06)',timeVisible:true,secondsVisible:false,minBarSpacing:.1,tickMarkFormatter:(t,type)=>{const d=new Date(t*1000);return type<=2?DTF.md.format(d):DTF.hm.format(d)}},localization:{timeFormatter:t=>DTF.full.format(new Date(t*1000))}});
// ---- RSI / MACD pane: a second chart under the main one, sharing the time axis, zoom, pan and crosshair (like TradingView) ----
let OC=null,ocSyncing=false,ocMain=null;const OCV=new Map();
function oscChart(){
  if(OC||!LW)return OC;
  OC=LightweightCharts.createChart($('lwosc'),Object.assign(LWLOOK(),{rightPriceScale:{borderColor:'#2a2e39',scaleMargins:{top:.14,bottom:.1},entireTextOnly:true}}));
  try{OC.applyOptions({layout:{attributionLogo:false}})}catch(e){}
  const a=LW.timeScale(),b=OC.timeScale();
  // keep both time axes together, but never hand a chart the range it already has (that would make it redraw for nothing)
  const same=(x,y)=>x&&y&&Math.abs(x.from-y.from)<1e-6&&Math.abs(x.to-y.to)<1e-6;
  a.subscribeVisibleLogicalRangeChange(r=>{if(ocSyncing||!r||!paneOn())return;let cur0=null;try{cur0=b.getVisibleLogicalRange()}catch(e){}if(same(cur0,r))return;ocSyncing=true;try{b.setVisibleLogicalRange(r)}catch(e){}ocSyncing=false});
  b.subscribeVisibleLogicalRangeChange(r=>{if(ocSyncing||!r)return;let cur0=null;try{cur0=a.getVisibleLogicalRange()}catch(e){}if(!same(cur0,r)){ocSyncing=true;try{a.setVisibleLogicalRange(r)}catch(e){}ocSyncing=false}drawZones()});
  LW.subscribeCrosshairMove(p=>{if(ocSyncing||!paneOn()||!ocMain)return;ocSyncing=true;try{const v=p&&p.time!=null?OCV.get(p.time):null;if(v!=null)OC.setCrosshairPosition(v,p.time,ocMain);else OC.clearCrosshairPosition()}catch(e){}ocSyncing=false});
  OC.subscribeCrosshairMove(p=>{if(ocSyncing)return;ocSyncing=true;try{const c=p&&p.time!=null?S.view.find(x=>Math.floor(x.t/1000)===p.time):null;if(c){LW.setCrosshairPosition(c.c,p.time,ser);ohlc({time:p.time,open:c.o,high:c.h,low:c.l,close:c.c})}else{LW.clearCrosshairPosition();ohlc(null)}}catch(e){}ocSyncing=false});
  return OC;
}
const paneOn=()=>IND.pane!=='none'&&!!OC;
function alignScales(){if(!OC||!paneOn())return;try{const w=Math.max(LW.priceScale('right').width(),OC.priceScale('right').width(),60);
  if(S.psw!==w){S.psw=w;LW.applyOptions({rightPriceScale:{minimumWidth:w}});OC.applyOptions({rightPriceScale:{minimumWidth:w}})}}catch(e){}}
function initLW(){
  if(!window.LightweightCharts)return false;
  try{LW=LightweightCharts.createChart($('lw'),Object.assign(LWLOOK(),{rightPriceScale:{borderColor:'#2a2e39',scaleMargins:{top:.08,bottom:.22}}}));
  makeMain();
  vol=LW.addHistogramSeries({priceFormat:{type:'volume'},priceScaleId:'vol',lastValueVisible:false,priceLineVisible:false});
  try{LW.priceScale('vol').applyOptions({scaleMargins:{top:PHONE()?.88:.82,bottom:0}})}catch(e){}
  paneLayout();
  LW.subscribeCrosshairMove(p=>{const b=p&&p.seriesData&&p.seriesData.get(ser);ohlc(b||null)});
  LW.subscribeClick(safe('Draw line',p=>{if(!S.drawMode||!p||!p.point)return;const pr=ser.coordinateToPrice(p.point.y);if(pr==null)return;ULINES.push(+pr.toFixed(AS.dp));LS('oracle.lines',ULINES);S.drawMode=false;drawUI();penUI();lwDraw(beatPrice(Date.now()).v)}));
  LW.timeScale().subscribeVisibleLogicalRangeChange(()=>drawZones());
  cv.style.display='none';return true}catch(e){LW=null;return false}
}
function setLine(key,price,opt){
  const old=lines[key];if(old&&old.price===price)return;
  if(old){try{ser.removePriceLine(old.h)}catch(e){}delete lines[key]}
  if(price!=null)lines[key]={price,h:ser.createPriceLine(Object.assign({price,lineWidth:1,axisLabelVisible:true},opt))};
}
function lwDraw(beat){try{lwDraw0(beat)}catch(e){showErr('the chart',e&&e.message);S.drawSig=null}}
function lwDraw0(beat){
  const v=S.view;if(!v.length)return;
  const BMS=cur.bms;
  if(BMS&&S.px&&!S.demo&&v.length){const lb=v[v.length-1],now=Date.now(),A=BQ.Asset,open=ISB()||!A||A.liveNow();
    // the forming candle follows the live price; a new one starts on the market's own grid (stocks: 9:30 New York session), never while the market is closed
    const bt=ISB()||!A?Math.floor(now/BMS)*BMS:A.candleStart(now,BMS);
    if(now<lb.t+BMS){if(open){lb.c=S.px;lb.h=Math.max(lb.h,S.px);lb.l=Math.min(lb.l,S.px)}}
    else if(open&&Number.isFinite(bt)&&bt>lb.t)v.push({t:bt,o:lb.c,h:Math.max(lb.c,S.px),l:Math.min(lb.c,S.px),c:S.px});}
  const last=v[v.length-1];
  const bar=c=>({time:Math.floor(c.t/1000),open:c.o,high:c.h,low:c.l,close:c.c});
  const vb=c=>({time:Math.floor(c.t/1000),value:c.v||0,color:c.c>=c.o?'rgba(38,166,154,.5)':'rgba(239,83,80,.5)'});
  const sig=v.length+'|'+v[0].t+'|'+(v.length>1?v[v.length-2].t+':'+v[v.length-2].c:'')+'|'+CT.vol+CT.sig;
  if(S.viewNew||sig!==S.drawSig){S.drawSig=sig;S.viewNew=false;
    // New candle size: empty the volume and indicator series before the candles change. Lightweight Charts 4.2 throws "Value is null"
    // on every paint when another series still holds points from the old time grid as the candles are replaced (found Dec 11:
    // Volume on, daily candles, then the 5D range). The indicators are refilled a few lines below (indDraw) in the same pass.
    if(S.gridK!==cur.k){S.gridK=cur.k;try{vol.setData([])}catch(e){}for(const k in IS){try{IS[k].setData([]);IS[k].__n=0}catch(e){}}S.indSig=null;S.indShape=null}
    ser.setData(mainData(v));try{vol.setData(CT.vol?v.map(vb):[])}catch(e){}
    {const forming=v[v.length-1].t+cur.bms>Date.now();
    S.sigMk=!CT.sig?[]:signals(v.slice(-300)).slice(PHONE()?-4:-10).map(s=>{const o=v.length-Math.min(300,v.length),i=s.i+o,pend=forming&&i===v.length-1,L=s.d==='LONG';
      return {time:Math.floor(v[i].t/1000),position:L?'belowBar':'aboveBar',color:pend?(L?'rgba(38,166,154,.45)':'rgba(239,83,80,.45)'):(L?'#26a69a':'#ef5350'),shape:L?'arrowUp':'arrowDown',text:PHONE()?'':(pend?s.d+'?':s.d)}});S.mkSig=null;applyMarkers();}
}
  else{try{const md=IND.style==='ha'?mainData(v.slice(-400)):mainData([last]);ser.update(md[md.length-1]);if(CT.vol)vol.update(vb(last))}catch(e){try{vol.setData([])}catch(x){}ser.setData(mainData(v));try{vol.setData(CT.vol?v.map(vb):[])}catch(x){}}}
  // Starting zoom: only once the chart is on screen (a hidden chart is 0px wide and the zoom would stick at the minimum).
  let tsw=0;try{tsw=LW.timeScale().width()}catch(e){tsw=$('lw').clientWidth}
  if(S.drawnKey!==cur.k&&tsw>50){S.drawnKey=cur.k;const ts=LW.timeScale(),now=Date.now();
    try{if(S.range)ts.setVisibleRange({from:Math.floor((now-S.range)/1000),to:Math.floor(now/1000)+cur.bms/1000*3});else ts.setVisibleLogicalRange({from:Math.max(0,v.length-(PHONE()?70:150)),to:v.length+(PHONE()?3:5)})}catch(e){ts.fitContent()}}
  if(IND.style==='baseline'&&beat){const bv=+(beat-OFF()).toFixed(2);if(S.baseSet!==bv){S.baseSet=bv;ser.applyOptions({baseValue:{type:'price',price:bv}})}}
  try{indDraw(v)}catch(e){console.warn('indicators',e)}
  ohlc(null);
  const o0=OFF();
  {const bp=beatPrice(Date.now()),off=/official/i.test(bp.src||''),pxn=S.px!=null?S.px+o0:last.c+o0,above=beat!=null&&pxn>=beat;
   setLine('beat',CT.beat&&cur.beat&&beat?+(beat-o0).toFixed(AS.dp):null,{color:above?'#3ddc97':'#ff5a5f',lineStyle:off?0:2,lineWidth:off?2:1,axisLabelVisible:true,title:'Window open'+(off?'':' (est.)')});}
  {const XL=(BQ.BChart.extLines&&BQ.BChart.extLines())||[];for(let i=0;i<12;i++){const L=XL[i],k='x'+i,o=lines[k];if(!L){if(o){try{ser.removePriceLine(o.h)}catch(e){}delete lines[k]}continue}const pr=+(L.p-o0).toFixed(AS.dp),opt={price:pr,color:L.color,lineStyle:L.dash?2:0,lineWidth:L.w||1,title:L.title||'',axisLabelVisible:L.axis!==false};if(!o)lines[k]={price:pr,sig:'',h:ser.createPriceLine(opt)};const sig=pr+'|'+opt.title+'|'+opt.color+'|'+opt.axisLabelVisible;if(lines[k].sig!==sig){try{lines[k].h.applyOptions(opt)}catch(e){}lines[k].price=pr;lines[k].sig=sig}}}   /* Trading Simulator positions (entry, stop, target) */
  {const T=BQ.BChart.extTag&&BQ.BChart.extTag(),fig=$('bigfig');let tg=fig&&fig.querySelector('.bk-ptag');   /* Trading Simulator: live P&L tag beside the price label */
   if(!T||!fig||S.px==null){if(tg)tg.style.display='none'}else{if(!tg){tg=document.createElement('div');tg.className='bk-ptag';fig.appendChild(tg)}
    const y=ser.priceToCoordinate(S.px-o0);let w=56;try{w=LW.priceScale('right').width()}catch(e){}
    if(y==null){tg.style.display='none'}else{tg.style.display='block';tg.textContent=T.text;tg.style.background=T.color;tg.style.top=(Math.round(y)-10)+'px';tg.style.right=(w+4)+'px'}}}
  for(let i=0;i<12;i++){setLine('u'+i,ULINES[i]!=null?ULINES[i]:null,{color:'#2962ff',lineWidth:PHONE()?1:2,lineStyle:0,title:''})}
  for(let i=0;i<6;i++){const L=S.shotLevels[i];setLine('shot'+i,L?L.price:null,{color:'#f5b942',lineStyle:1,title:L?L.kind:''})}
  drawnZ=!CT.zones?[]:pickZones(zones(v.slice(-80)),S.px?S.px:v[v.length-1].c);drawZones();
}
function pickZones(zs,p){
  const sup=zs.filter(z=>z.k==='S'&&z.bot>=p*0.9995).sort((a,b)=>a.bot-b.bot)[0];
  const dem=zs.filter(z=>z.k==='D'&&z.top<=p*1.0005).sort((a,b)=>b.top-a.top)[0];
  return [sup,dem].filter(Boolean);
}
// The current window on the chart: thin lines where it opened and where it closes (with time left), and the final
// 60 seconds shaded — that minute's average is what settles the market. In the last minute: the running average, and
// what the rest of the minute has to average for the result to flip.
function settleInfo(now){
  if(!AS.avg)return null;const ws=winStart(now),end=ws+W,left=end-now;if(left>60000||left<0)return null;
  const sa=S.cl&&S.cl.sa&&S.cl.ws===ws&&S.cl.len===W&&Date.now()-S.cl.at<5000?S.cl.sa:null,b=beatPrice(now).v;if(!sa||!(sa.seconds_in>0)||!b)return null;
  const n=Math.min(60,sa.seconds_in),rest=60-n,need=rest>0?(60*b-sa.average_so_far*n)/rest:null,P=S.px!=null?S.px+OFF():null;
  return {n,rest,avg:sa.average_so_far,beat:b,need,P,up:sa.average_so_far>=b,left};
}
function drawWindow(g,right,tsc){
  if(!CT.win||!ser||!(cur.bms<W)||!S.view.length)return;
  let ph=0;try{ph=LW.paneSize().height}catch(e){}if(!ph)return;
  const now=Date.now(),ws=winStart(now),end=ws+W,X=t=>{const l=idxOfT(t);return l==null?null:tsc.logicalToCoordinate?tsc.logicalToCoordinate(l):tsc.timeToCoordinate(Math.floor(t/1000))};
  const x0=X(ws),x1=X(end),xs=X(end-60000),FONT='600 10.5px -apple-system, BlinkMacSystemFont, Inter, Roboto, sans-serif',o=OFF();
  const tag=(t,x,y,col,al)=>{g.font=FONT;const tw=g.measureText(t).width+10;let lx=al==='r'?x-tw-4:x+4;lx=Math.max(2,Math.min(right-tw-2,lx));g.fillStyle='rgba(9,10,13,.82)';g.beginPath();g.roundRect?g.roundRect(lx,y,tw,16,5):g.rect(lx,y,tw,16);g.fill();g.fillStyle=col;g.fillText(t,lx+5,y+11.5)};
  // settle minute (always faint; brighter once it's running)
  const si=settleInfo(now);
  if(AS.avg&&xs!=null&&x1!=null&&xs<right){const a=Math.max(0,xs),b=Math.min(right,x1);if(b>a){g.fillStyle=si?'rgba(245,185,66,.10)':'rgba(245,185,66,.045)';g.fillRect(a,0,b-a,ph)}}
  g.lineWidth=1;g.setLineDash([3,4]);
  if(x0!=null&&x0>=0&&x0<right){g.strokeStyle='rgba(255,255,255,.28)';g.beginPath();g.moveTo(x0+.5,0);g.lineTo(x0+.5,ph);g.stroke()}
  const left=end-now,mm=Math.floor(left/60000)+':'+String(Math.floor(left%60000/1000)).padStart(2,'0');
  if(x1!=null&&x1>=0&&x1<right){g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();g.moveTo(x1+.5,0);g.lineTo(x1+.5,ph);g.stroke()}
  g.setLineDash([]);
  const ty=ph-22;
  const ct=x1!=null&&x1<right?'Close '+hm(end)+' · '+mm:'Closes in '+mm+' →',cx=x1!=null&&x1<right?x1:right;
  if(x0!=null&&x0>=0&&x0<right-40){g.font=FONT;const ow=g.measureText('Open '+hm(ws)).width+10,cw=g.measureText(ct).width+10,hit=x0+4+ow>cx-4-cw;tag('Open '+hm(ws),x0,hit?ty-20:ty,'#c9cbd1','l')}
  tag(ct,cx,ty,'#ffffff','r');
  // the running 60-second average and what the rest of the minute needs
  if(si){const a=Math.max(0,xs!=null?xs:0),b=Math.min(right,x1!=null?x1:right),ya=ser.priceToCoordinate(si.avg-o);
    if(ya!=null&&b>a){g.strokeStyle='#f5b942';g.lineWidth=2;g.beginPath();g.moveTo(a,ya);g.lineTo(b,ya);g.stroke();tag('60s avg '+fz(si.avg)+' ('+si.n+'/60s)',b,ya-19,'#f5b942','r')}
    if(si.need!=null&&si.rest>0){const yn=ser.priceToCoordinate(si.need-o);if(yn!=null&&yn>0&&yn<ph){g.strokeStyle='rgba(245,185,66,.75)';g.lineWidth=1;g.setLineDash([2,3]);g.beginPath();g.moveTo(a,yn);g.lineTo(b,yn);g.stroke();g.setLineDash([]);
      tag((si.up?'Down needs ≤ ':'Up needs ≥ ')+fz(si.need),b,yn+3,'rgba(245,185,66,.95)','r')}}}
}
// Overlay redraws are batched to one per screen frame (panning can ask for several per frame).
function drawZones(){if(S.dzQ)return;S.dzQ=true;const run=()=>{S.dzQ=false;drawZonesNow()};if(document.hidden)setTimeout(run,50);else requestAnimationFrame(run)}
function drawZonesNow(){const _dz=performance.now();try{drawZones0()}finally{S.dzMs=Math.round((performance.now()-_dz)*10)/10;S.dzRuns=(S.dzRuns||0)+1}}
function drawZones0(){
  const box=zc.parentElement,dpr=window.devicePixelRatio||1,w=box.clientWidth,h=box.clientHeight;
  if(!w)return;
  if(zc.width!==Math.round(w*dpr)||zc.height!==Math.round(h*dpr)){zc.width=Math.round(w*dpr);zc.height=Math.round(h*dpr)}   // only reallocate when the size changes
  const g=zc.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);g.setLineDash([]);g.globalAlpha=1;
  let XZ=[];try{XZ=(BQ.BChart.extZones&&BQ.BChart.extZones())||[]}catch(e){}   // Ultra chart: shaded stretches (ui.js)
  if(!LW||(!drawnZ.length&&!S.aiZones.length&&!EQ.length&&!FVG.length&&!S.gcd&&!S.ribd&&!paneOn()&&!MSB&&!IND.vp&&!(PEN.strokes.length||PEN.live)&&!(CT.win&&cur.bms<W)&&!(BQ.OF&&BQ.OF.anyOn())&&!XZ.length))return;
  let psw=60;try{psw=LW.priceScale('right').width()}catch(e){}
  const right=w-psw,tsc=LW.timeScale();
  if(XZ.length&&S.view&&S.view.length){let ph=h;try{ph=LW.paneSize().height}catch(e){}let hb=3;try{hb=tsc.options().barSpacing/2}catch(e){}   // drawn first, behind everything else
    XZ.forEach(z=>{const l0=idxOfT(z.t0),l1=idxOfT(z.t1);if(l0==null||l1==null)return;let x0=tsc.logicalToCoordinate(l0),x1=tsc.logicalToCoordinate(l1);if(x0==null||x1==null)return;
      x0=Math.max(0,x0-hb);x1=Math.min(right,x1-hb);if(x1>x0){g.fillStyle=z.color;g.fillRect(x0,0,x1-x0,ph)}})}
  g.font='bold '+(PHONE()?11:10)+'px -apple-system, BlinkMacSystemFont, Inter, Roboto, Helvetica, Arial, sans-serif';
  try{drawWindow(g,right,tsc)}catch(e){}g.setLineDash([]);
  // Order Flow layers (orderflow.js), drawn first so the chart's own marks sit on top
  if(BQ.OF&&BQ.OF.anyOn()){let ph=h;try{ph=LW.paneSize().height}catch(e){}try{BQ.OF.draw(g,right,{h:ph,bms:cur.bms,phone:PHONE(),x:t=>{const l=idxOfT(t);return l==null?null:tsc.logicalToCoordinate(l)},y:p=>ser.priceToCoordinate(p)})}catch(e){console.warn('[BQ orderflow draw]',e)}g.setLineDash([]);g.globalAlpha=1}
  drawInd(g,right);
  (S.aiZones.length&&(!S.aiMeta||S.aiMeta.tf===cur.k)?[]:drawnZ).forEach(z=>{const y1=ser.priceToCoordinate(z.top),y2=ser.priceToCoordinate(z.bot);if(y1==null||y2==null)return;
    let x=tsc.timeToCoordinate(Math.floor(z.t/1000));if(x==null)x=0;if(x>=right)return;
    const sup=z.k==='S',top=Math.min(y1,y2),hh=Math.max(Math.abs(y2-y1),3);
    g.fillStyle=sup?'rgba(255,59,59,.12)':'rgba(34,197,94,.12)';g.fillRect(x,top,right-x,hh);
    g.strokeStyle=sup?'rgba(255,59,59,.5)':'rgba(34,197,94,.5)';g.lineWidth=1;g.strokeRect(x+.5,top+.5,right-x-1,hh-1);
    const lbl=PHONE()?(sup?'Supply ':'Demand ')+fz(sup?z.bot:z.top):(sup?'SUPPLY ':'DEMAND ')+fz(z.bot)+'–'+fz(z.top),tw=g.measureText(lbl).width+8,lx=Math.max(4,Math.min(x+4,right-tw-4)),ly=sup?top-14:top+hh+2;
    g.fillStyle='rgba(0,0,0,.75)';g.fillRect(lx,ly,tw,12);g.fillStyle=sup?'#ff6b6b':'#4ade80';g.fillText(lbl,lx+4,ly+9)});
  drawAIZones(g,right,tsc);
  drawPen(g,right);
}
function drawAIZones(g,right,tsc){
  if(!S.aiZones.length||!ser||(S.aiMeta&&S.aiMeta.tf!==cur.k))return;
  let ph=0;try{ph=LW.paneSize().height}catch(e){}if(!ph)ph=$('lw').offsetHeight-28;
  const FONT=' -apple-system, BlinkMacSystemFont, Inter, Roboto, Helvetica, Arial, sans-serif',placed=[];
  // things a label must not cover: the price header (top-left), other labels, and the candles themselves
  const fr=$('bigfig').getBoundingClientRect(),hr=$('ohlc').getBoundingClientRect(),hdr={x1:hr.right-fr.left+4,y1:hr.bottom-fr.top+3};
  let bs=3;try{bs=Math.max(2,(tsc.options().barSpacing||6)*.5)}catch(e){}
  const bars=[];(S.view||[]).forEach(c=>{const x=tsc.timeToCoordinate(Math.floor(c.t/1000));if(x==null||x<-bs||x>right+bs)return;
    const yh=ser.priceToCoordinate(c.h),yl=ser.priceToCoordinate(c.l);if(yh!=null&&yl!=null)bars.push([x,yh,yl])});
  const cost=(x,y,w,h)=>{let n=(x<hdr.x1&&y<hdr.y1)?1e4:0;
    for(const q of placed)if(x<q[0]+q[2]+4&&q[0]<x+w+4&&y<q[1]+q[3]+3&&q[1]<y+h+3)n+=1e3;
    for(const b of bars)if(b[0]+bs>=x-2&&b[0]-bs<=x+w+2&&b[2]>=y-2&&b[1]<=y+h+2)n+=10;
    return n};
  // try a few spots around the zone and keep the one that covers the least
  // texts: full label first, then shorter ones; spots: [x or 'R' (right edge) or 'M' (middle of the zone), y]
  const chip=(texts,col,spots,x0)=>{g.font='700 11px'+FONT;const h=15;let best=null;
    texts.forEach((txt,ti)=>{const w=g.measureText(txt).width+12;
      spots.forEach(([x,y],k)=>{if(x==='R')x=right-w-6;else if(x==='M')x=(x0+right-w)/2;x=Math.max(4,Math.min(right-w-4,x));y=Math.max(2,Math.min(ph-h-2,y));
        const c=cost(x,y,w,h)+k+ti*6;if(!best||c<best.c)best={x,y,c,w,txt}})});
    placed.push([best.x,best.y,best.w,h]);g.fillStyle='rgba(19,23,34,.92)';g.beginPath();g.roundRect?g.roundRect(best.x,best.y,best.w,h,5):g.rect(best.x,best.y,best.w,h);g.fill();
    g.strokeStyle=col;g.lineWidth=1;g.stroke();g.fillStyle=col;g.fillText(best.txt,best.x+6,best.y+11)};
  // zones above/below what's on screen: an arrow tag on the price scale with the distance (details are in the panel).
  // The tag covers the scale's full width so no price digits peek out next to it.
  let tagsUp=0,tagsDn=0;const psw=Math.max(40,$('bigfig').clientWidth-right);
  const axisTag=(full,short,col,up)=>{g.font='800 10.5px'+FONT;const tw=psw-2,x=right+1,txt=g.measureText(full).width<=tw-8?full:short;
    const y=up?2+tagsUp++*17:ph-17-tagsDn++*17;g.fillStyle=col;g.beginPath();g.roundRect?g.roundRect(x,y,tw,15,4):g.rect(x,y,tw,15);g.fill();g.fillStyle='#0b0d12';g.fillText(txt,x+5,y+11,tw-8)};
  S.aiZones.forEach(z=>{
    const sup=z.kind==='supply',col=sup?'#ff5c66':'#4ade80',rgb=sup?'255,92,102':'74,222,128';
    const yT=ser.priceToCoordinate(z.top),yB=ser.priceToCoordinate(z.bottom),gap=z.dist!=null&&!z.inside?(sup?'+':'−')+'$'+Math.abs(z.dist).toFixed(AS.dp>2?AS.dp:0):'';
    // off the visible price range → small tag at the edge so you still know it's there
    if(yT==null||yB==null||(yT<0&&yB<0)||(yT>ph&&yB>ph)){const up=(yB!=null&&yB<0)||(yT!=null&&yT<0)||(yT==null&&sup);const d=gap||fz(up?z.bottom:z.top),ar=up?'▲ ':'▼ ';axisTag(ar+(sup?'Supply ':'Demand ')+d,ar+d,col,up);return}
    const top=Math.max(0,Math.min(yT,yB)),bot=Math.min(ph,Math.max(yT,yB)),hh=Math.max(bot-top,2);
    let x0=null;if(z.t!=null){const xx=tsc.timeToCoordinate(Math.floor(z.t/1000));if(xx!=null&&xx<right-30)x0=xx}
    if(x0==null)x0=Math.round(right*.45);            // no origin on screen: keep the zone to the recent side so the older candles stay clear
    const grd=g.createLinearGradient(x0,0,right,0);grd.addColorStop(0,'rgba('+rgb+',.04)');grd.addColorStop(1,'rgba('+rgb+',.16)');
    g.fillStyle=grd;g.fillRect(x0,top,right-x0,hh);
    g.strokeStyle='rgba('+rgb+',.75)';g.lineWidth=1;g.beginPath();g.moveTo(x0,top+.5);g.lineTo(right,top+.5);g.moveTo(x0,top+hh-.5);g.lineTo(right,top+hh-.5);g.stroke();
    const name=sup?'AI supply':'AI demand',tail=z.inside?' · price inside':gap?' · '+gap:'';
    const texts=PHONE()?[name+tail,name]:[name+(z.inside?' (price inside)':'')+' '+fz(z.bottom)+'–'+fz(z.top)+(gap?' · '+gap:''),name+tail,name];
    // just outside the zone on the side away from price is best; the spot that covers the fewest candles wins
    const away=sup?top-18:bot+3,near=sup?bot+3:top-18,mid=top+(hh-15)/2;
    chip(texts,col,[['R',away],['M',away],[x0+6,away],['R',near],['M',near],[x0+6,near]].concat(hh>=17?[[x0+6,mid],['M',mid]]:[]),x0);
  });
}
function drawFallback(beat){
  if(!cur.beat)beat=null;
  const box=cv.parentElement,dpr=window.devicePixelRatio||1,w=box.clientWidth,h=box.clientHeight;if(!w)return;
  cv.width=w*dpr;cv.height=h*dpr;const g=cv.getContext('2d');g.scale(dpr,dpr);g.fillStyle='#050505';g.fillRect(0,0,w,h);
  const c=S.view.slice(-120);if(!c.length){g.fillStyle='#9a9aa0';g.font='14px -apple-system, BlinkMacSystemFont, Inter, Roboto, Helvetica, Arial, sans-serif';g.fillText('Loading candles…',12,24);return}
  const pr=56,lo=Math.min(...c.map(x=>x.l),beat||Infinity),hi=Math.max(...c.map(x=>x.h),beat||-Infinity),pad=(hi-lo)*.12||10;
  const y=v=>12+(h-36)*(1-(v-(lo-pad))/((hi+pad)-(lo-pad))),cw=(w-pr-8)/c.length,x=i=>8+i*cw+cw/2;
  g.font='11px -apple-system, BlinkMacSystemFont, Inter, Roboto, Helvetica, Arial, sans-serif';g.fillStyle='#9a9aa0';g.strokeStyle='#1c1c1c';
  for(let k=0;k<=4;k++){const v=lo-pad+(hi-lo+2*pad)*k/4,yy=y(v);g.beginPath();g.moveTo(8,yy);g.lineTo(w-pr,yy);g.stroke();g.fillText(Math.round(v).toLocaleString(),w-pr+4,yy+4)}
  ohlc(null);(CT.zones?pickZones(zones(c.slice(-80)),c[c.length-1].c):[]).forEach(z=>{const i=c.findIndex(k=>k.t===z.t),sup=z.k==='S';g.fillStyle=sup?'rgba(255,59,59,.16)':'rgba(34,197,94,.16)';g.fillRect(x(i),y(z.top),w-pr-x(i),Math.max(y(z.bot)-y(z.top),3))});
  c.forEach((k,i)=>{g.strokeStyle=g.fillStyle=k.c>=k.o?'#22c55e':'#ff3b3b';g.beginPath();g.moveTo(x(i),y(k.h));g.lineTo(x(i),y(k.l));g.stroke();
    const t=y(Math.max(k.o,k.c)),b=y(Math.min(k.o,k.c));g.fillRect(x(i)-Math.max(cw*.32,1),t,Math.max(cw*.64,2),Math.max(b-t,1))});
  if(beat){g.strokeStyle='#ffffff';g.setLineDash([4,4]);g.beginPath();g.moveTo(8,y(beat));g.lineTo(w-pr,y(beat));g.stroke();g.setLineDash([])}
  signals(c).slice(-4).forEach(s=>{const k=c[s.i],L=s.d==='LONG',yy=L?y(k.l)+16:y(k.h)-26,xx=clip(x(s.i)-22,8,w-pr-50);
    g.fillStyle=L?'#22c55e':'#ff3b3b';g.fillRect(xx,yy,48,16);g.fillStyle='#000000';g.font='bold 10px -apple-system, BlinkMacSystemFont, Inter, Roboto, Helvetica, Arial, sans-serif';g.fillText(s.d,xx+6,yy+12)});
}
const drawChart=b=>LW?lwDraw(b):drawFallback(b);



/* ---------- boot and refresh (Bitcoin Quantum) ---------- */
function render() {
  if (!alive) return;
  const px = ISB() ? BQ.M.price : BQ.Asset.price(); S.px = Number.isFinite(px) ? px : null;
  if (S.viewVer !== (ISB() ? BQ.M.ver : BQ.Asset.ver()) || !S.view.length) buildView();
  drawChart(beatPrice().v); winUI(); if (S.fcOn) drawForecast();
}
function safeRender() { try { render(); } catch (e) { showErr('drawing the chart', e && e.message); } }
function winUI() {
  $('winsel').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.w * 60000 === W)));
  const c = engW().cur, b = beatPrice(); let t = '';
  if (c && c.t1) { const left = Math.max(0, c.t1 - Date.now()); t = (b.v ? 'open ' + fp(b.v) + ' · ' : '') + Math.floor(left / 60000) + ':' + String(Math.floor(left % 60000 / 1000)).padStart(2, '0') + ' left' + (c.call ? ' · call ' + c.call : ''); }
  $('cbeatinfo').textContent = t || (c && c.waiting) || '';
}
function drawForecast() {
  const c = engW().cur, el = $('fcmsg');
  if (!ISB()) { ['fc', 'fch', 'fcl'].forEach(k => setLine(k, null)); el.hidden = false; el.textContent = 'Forecasts are Bitcoin-only for now.'; return; }
  if (!c || c.waiting || !c.range) { ['fc', 'fch', 'fcl'].forEach(k => setLine(k, null)); el.hidden = false; el.textContent = (c && c.waiting) || 'No forecast yet — the engine is still collecting data.'; return; }
  const q05 = c.range[0], q50 = c.range[2], q95 = c.range[4];
  setLine('fc', +q50.toFixed(2), { color: '#facc15', lineStyle: 2, axisLabelVisible: false, title: 'Forecast ' + fz(q50) });
  setLine('fch', +q95.toFixed(2), { color: 'rgba(250,204,21,.5)', lineStyle: 3, axisLabelVisible: false, title: '95%' });
  setLine('fcl', +q05.toFixed(2), { color: 'rgba(250,204,21,.5)', lineStyle: 3, axisLabelVisible: false, title: '5%' });
  const P = c.P || [NaN, NaN, NaN], cls = c.call === 'UP' ? 'pos' : c.call === 'DOWN' ? 'neg' : '';
  el.hidden = false; el.innerHTML = `<b>${MKT()}-min close forecast (Lodestar):</b> ${fp(q50)} (90% range ${fp(q05)}–${fp(q95)}) · open ${fp(c.start)} → <b class="${cls}">${esc(c.call || '—')}</b> · up ${Math.round(P[0] * 100)}% · down ${Math.round(P[2] * 100)}% · ${Math.max(0, Math.ceil((c.t1 - Date.now()) / 60000))} min left`;
}
$('fcbtn').onclick = safe('forecast', () => { S.fcOn = !S.fcOn; $('fcbtn').textContent = S.fcOn ? 'Forecast ✓' : 'Forecast'; if (S.fcOn) drawForecast(); else { ['fc', 'fch', 'fcl'].forEach(k => { try { setLine(k, null); } catch (e) {} }); $('fcmsg').hidden = true; } });
$('winsel').onclick = safe('window', e => { const b = e.target.closest('button'); if (!b) return; W = +b.dataset.w * 60000; LS('oracle.mkt', +b.dataset.w); S.viewNew = true; S.drawSig = null; safeRender(); });
if (BQ.Asset) BQ.Asset.chartTf = cur.k;
initLW(); chartButtons(); drawUI(); buildView(); selTF(); watchView(); safeRender();
timer = setInterval(() => { if (!document.hidden) safeRender(); }, 1000);
return {
  destroy() { alive = false; clearInterval(timer); try { if (OC) OC.remove(); } catch (e) {} try { if (LW) LW.remove(); } catch (e) {} root.innerHTML = ''; root.classList.remove('bk'); },
  ext() { S.mkSig = null; applyMarkers(); drawZones(); },   // redraw the outside marks and zones now (the Ultra chart's rule changed)
  dbg: { LW: () => LW, OC: () => OC, ser: () => ser, IND: () => IND, cur: () => cur, S, applyPreset: k => applyPreset(k), setTF: k => setTF(k), PEN: () => PEN },
};
}
})();
