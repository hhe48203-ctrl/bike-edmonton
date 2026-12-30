// @ts-nocheck
export const textContent = `
.ride {
  --ink: #fff; --faint: #ffffffb8; --warm: #ffd27a; --edge: 26px;
  --lift: 0 0 2px #000000c0, 0 1px 3px #000000a0, 0 0 16px #00000070;
  position: absolute; inset: 0; color: var(--ink); font: 500 15px/1.35 Figtree, system-ui, sans-serif; letter-spacing: .003em;
  user-select: none; -webkit-user-select: none; -webkit-font-smoothing: antialiased; -webkit-tap-highlight-color: transparent;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
}
:where(.ride) button { all: unset; box-sizing: border-box; cursor: pointer; }
.ride button:focus-visible { outline: 2px solid var(--warm); outline-offset: 3px; border-radius: 6px; }
.stage { position: absolute; inset: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
.soft { opacity: 0; transition: opacity .7s ease; }
.soft.on { opacity: 1; transition-duration: .3s; }

.here { position: absolute; left: var(--edge); bottom: var(--edge); display: flex; align-items: center; gap: 16px; }
.here::before { content: ''; position: absolute; z-index: -1; inset: -40px -70px -60px -60px; background: radial-gradient(closest-side, #0000002e, #0000001a 50%, #00000008 78%, #0000); }
.here { isolation: isolate; }
.here.on .dial { pointer-events: auto; }
.dial { position: relative; flex: none; width: 124px; height: 124px; border-radius: 50%; }
.disc { position: absolute; inset: 0; overflow: hidden; border-radius: 50%; background: #1c2226; opacity: .86; box-shadow: 0 0 0 1px #ffffff30, 0 2px 14px #0000004d;
  contain: strict; }
.disc canvas { position: absolute; left: 50%; top: 60%; transform-origin: 0 0; will-change: transform; }
.dial svg { position: absolute; left: calc(50% - 9px); top: calc(60% - 10px); width: 18px; height: 20px; filter: drop-shadow(0 1px 2px #000a); }
.north { position: absolute; inset: 0; will-change: transform; }
.north i { position: absolute; left: calc(50% - 7px); top: 1px; width: 14px; height: 14px; font: 700 10px/14px Figtree, system-ui, sans-serif; text-align: center; text-shadow: 0 0 3px #000, 0 0 3px #000; }
.line { text-shadow: var(--lift); transition: opacity 1.6s ease; }
.line.old { opacity: .8; }
.line b { display: block; font-size: 19px; font-weight: 700; line-height: 1.2; letter-spacing: -.006em; }
.line span { display: block; font-size: 14px; margin-top: 2px; }

.card { position: absolute; left: var(--edge); bottom: calc(var(--edge) + 148px); max-width: min(560px, 76vw); text-shadow: var(--lift); }
.card b { display: block; font-size: clamp(30px, 3.6vw, 52px); font-weight: 700; line-height: 1.02; letter-spacing: -.025em; text-wrap: balance; }
.card span { display: block; margin-top: 8px; font-size: 16px; text-wrap: pretty; }
.card.find b { font-size: clamp(24px, 2.4vw, 34px); }
.card.find b::before { content: ''; display: inline-block; width: .42em; height: .42em; margin: 0 .42em .1em 0; border-radius: 50%; background: var(--warm); box-shadow: 0 0 3px #0009; }
.card.bare { transition-duration: .12s; }

.pace { position: absolute; right: var(--edge); bottom: var(--edge); text-shadow: var(--lift); text-align: right; }
.pace b { font-size: 40px; font-weight: 700; line-height: .9; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.pace span { margin-left: 5px; font-size: 14px; }

.tell { position: absolute; left: 0; right: 0; bottom: max(19%, 130px); display: flex; justify-content: center; }
.one { position: absolute; bottom: 0; }
.nudge { text-align: center; text-shadow: var(--lift); font-size: 16px; max-width: 30em; text-wrap: balance; }
.nudge i { display: inline-flex; gap: 7px; align-items: center; font-style: normal; font-weight: 700; color: var(--warm); margin-right: 9px; }
.tell > * { display: flex; align-items: center; gap: 8px 18px; flex-wrap: wrap; justify-content: center; max-width: 88vw; box-sizing: border-box; }
.pill { display: inline-flex; align-items: center; gap: 18px; padding: 9px 18px 9px 12px; border-radius: 30px; background: #14181bd9; box-shadow: 0 0 0 1px #ffffff1f; white-space: nowrap; }
.touching .pill { white-space: normal; text-align: center; text-wrap: balance; padding-left: 18px; }
.pill.nokey { padding-left: 18px; }
.tell .on button { pointer-events: auto; }
.pill small { font-size: 14px; color: var(--faint); margin-left: -8px; }
.pill i { font-style: normal; display: inline-flex; align-items: center; gap: 8px; }
.key { display: inline-block; min-width: 24px; height: 24px; padding: 0 7px; box-sizing: border-box; border-radius: 6px; background: #fffffff0; color: #14181b; font: 700 13px/24px Figtree, system-ui, sans-serif; text-align: center; text-shadow: none; white-space: nowrap; }
.key + .key { margin-left: -4px; }

/* What somebody says (../sound/lines/voice.ts). */
.fw-words{position:absolute;inset:auto 0 max(5%,18px);margin:auto;width:fit-content;max-width:min(30em,50vw);padding:.3em .8em;
border-radius:.5em;background:#14181b8c;color:#fff;font:500 clamp(13px,1.9vh,18px)/1.35 Figtree,system-ui,sans-serif;text-wrap:balance;text-align:center;
pointer-events:none;opacity:0;transition:opacity .2s}.fw-words.on{opacity:1}
@media (pointer:coarse){.fw-words{bottom:calc(16px + env(safe-area-inset-bottom));max-width:86vw}}

.corner { position: absolute; right: var(--edge); top: 20px; }
.corner button { padding: 7px 14px; border-radius: 30px; background: #14181bb8; font-size: 14px; }
.corner.on button { pointer-events: auto; }

.pause { position: absolute; inset: 0; box-sizing: border-box; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); display: none; pointer-events: auto; color: var(--ink); background: linear-gradient(90deg, #0c0f11f2 0, #0c0f11e6 min(300px, 40%), #0c0f1199 min(760px, 75%), #0c0f1126 100%); }
.pause.open { display: flex; }
.pause nav { flex: none; width: 270px; box-sizing: border-box; padding: 44px 12px 30px 44px; display: flex; flex-direction: column; gap: 2px; overflow: auto; }
.pause nav button { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 9px 14px; margin-left: -14px; border-radius: 8px; font-size: 18px; }
.pause nav button:hover, .pause nav button.at { background: #ffffff1c; }
.pause nav button small { font-size: 14px; color: var(--faint); font-variant-numeric: tabular-nums; }
.pause nav footer { margin-top: auto; padding-top: 20px; font-size: 12px; color: var(--faint); }
.pause nav, .leaf { touch-action: pan-y; -webkit-overflow-scrolling: touch; }
.leaf { flex: 0 1 470px; min-width: 0; overflow: auto; padding: 48px 24px 40px; box-sizing: border-box; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #ffffff40 transparent; }
.leaf h2 { margin: 0 0 20px; font-size: 22px; font-weight: 700; letter-spacing: -.015em; }
.leaf h3 { margin: 26px 0 8px; font-size: 16px; font-weight: 700; display: flex; justify-content: space-between; }
.leaf h3 small { font-weight: 500; font-size: 14px; color: var(--faint); }
.leaf .back { display: none; }
.row { display: grid; grid-template-columns: 130px 1fr; gap: 8px 18px; align-items: center; padding: 13px 0; }
.row > label, .row > span { font-size: 16px; }
.row p, .leaf > p { grid-column: 2; margin: 0; font-size: 14px; color: var(--faint); text-wrap: pretty; }
.row .runs { font-size: 13px; user-select: text; overflow-wrap: anywhere; }
.picks { display: inline-flex; flex-wrap: wrap; gap: 4px; justify-self: start; padding: 3px; border-radius: 10px; background: #ffffff17; }
.picks button { padding: 6px 13px; border-radius: 7px; font-size: 15px; }
.picks button:hover { background: #ffffff17; }
.picks button[aria-checked=true] { background: #f5f3ee; color: #14181b; }
.hours { display: flex; align-items: center; gap: 14px; }
.hours output { flex: none; width: 72px; font-variant-numeric: tabular-nums; }
.hours input { flex: 1; min-width: 0; height: 24px; margin: 0; background: none; appearance: none; -webkit-appearance: none; cursor: pointer; }
.hours input::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: linear-gradient(90deg, #26325c 0 20%, #e79a6b 27%, #a9d3f2 36% 62%, #f2b46c 68%, #7a5a8c 73%, #26325c 80%); }
.hours input::-moz-range-track { height: 6px; border-radius: 3px; background: linear-gradient(90deg, #26325c 0 20%, #e79a6b 27%, #a9d3f2 36% 62%, #f2b46c 68%, #7a5a8c 73%, #26325c 80%); }
.hours input::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; margin-top: -7px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px #0008; }
.hours input::-moz-range-thumb { width: 20px; height: 20px; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px #0008; }
.hours input:focus-visible { outline: 2px solid var(--warm); outline-offset: 2px; border-radius: 6px; }
.go { justify-self: start; padding: 8px 16px; border-radius: 9px; background: #f5f3ee !important; color: #14181b; font-weight: 700; font-size: 15px; }
.deeds { display: grid; grid-template-columns: auto 1fr; gap: 9px 18px; align-items: center; margin: 0; }
.deeds dt { display: flex; justify-content: flex-end; gap: 5px; } .deeds .key + .key { margin: 0; }
.deeds dd { margin: 0; font-size: 15px; }
.finds { list-style: none; margin: 0; padding: 0; }
.finds li { position: relative; padding: 6px 0 6px 22px; font-size: 15px; color: #ffffffc9; text-wrap: pretty; }
.finds li::before { content: ''; position: absolute; left: 2px; top: 13px; width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; border: 1.5px solid #ffffff8c; }
.finds li.got { color: var(--ink); } .finds li.got::before { border: 0; background: var(--warm); }
.finds li b { display: block; font-weight: 700; }

.frame { position: absolute; inset: 0; }
.frame .tell { bottom: 34px; }
.flash { position: absolute; inset: 0; background: #fff; opacity: 0; }
.flash.go-off { animation: flash .45s ease-out; }
@keyframes flash { from { opacity: .75; } to { opacity: 0; } }

.glass { position: fixed; inset: 0; touch-action: none; pointer-events: auto; }
.ring { position: absolute; left: 0; top: 0; width: 132px; height: 132px; margin: -66px; box-sizing: border-box; border: 1.5px solid #fff; border-radius: 50%; box-shadow: 0 0 3px #0006, inset 0 0 3px #0006; opacity: 0; will-change: transform, opacity; transition: opacity .35s ease; }
.ring.on { opacity: .42; transition-duration: .1s; } .ring.known.on { opacity: .16; }
.ring.on.braking { border-color: var(--warm); opacity: .6; }
.touching { --lift: 0 0 2px #000d, 0 0 4px #000a, 0 1px 8px #0009, 0 0 20px #0008; --edge: 14px; font-size: 15px; }
.touching .here { left: 10px; bottom: auto; top: 10px; gap: 11px; } .touching .here::before { inset: -30px -40px -40px; }
.touching .dial { width: 72px; height: 72px; }
.touching .picks button { min-height: 42px; padding: 8px 15px; } .touching .hours input { height: 42px; } .touching .hours input::-webkit-slider-thumb { width: 28px; height: 28px; margin-top: -11px; } .touching .hours input::-moz-range-thumb { width: 28px; height: 28px; } .touching .go { min-height: 42px; }
.touching .line { max-width: calc(100vw - 176px); } .touching .line b { font-size: 16px; } .touching .line span { font-size: 13px; } .touching .line > * { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 6px 10px; margin: -6px -10px; } .touching .line span { margin-top: -10px; }
.touching .card { bottom: auto; top: 104px; max-width: 86vw; }
.touching .pace { right: 14px; bottom: auto; top: 62px; } .touching .pace b { font-size: 22px; } .touching .pace span { font-size: 12px; margin-left: 3px; }
.touching .corner { top: 8px; right: 4px; display: flex; flex-direction: row-reverse; }
.touching .corner button { width: 46px; height: 46px; padding: 0; display: grid; place-content: center; background: none; } .touching .corner button:active { opacity: .5; }
.corner svg { width: 25px; height: 25px; fill: none; stroke: #fff; stroke-width: 2; stroke-linecap: round; filter: drop-shadow(0 0 1px #000c) drop-shadow(0 0 5px #000a); }
.touching .tell { bottom: 41%; } .touching .frame .tell { bottom: calc(22px + env(safe-area-inset-bottom)); } .touching .frame .pill { gap: 6px 4px; padding: 8px 10px 8px 20px; } .frame .pill button { white-space: nowrap; padding: 9px 13px; } .touching .pill { font-size: 15px; padding: 11px 20px; } .touching .pill small { margin-left: 0; }

#ui.aloft .stage, .ride.away .stage { visibility: hidden; }

@media (max-width: 760px) {
  .pause { background: #0c0f11eb; }
  .pause nav { width: 100%; padding: 32px 26px; } .pause nav button { padding: 12px 14px; }
  .pause.in nav { display: none; }
  .leaf { flex: 1; padding: 22px 22px 40px; } .leaf .back { display: inline-block; padding: 8px 14px 8px 0; margin-bottom: 8px; color: var(--faint); }
  .row { grid-template-columns: 1fr; } .row p { grid-column: 1; }
}
@media (max-height: 560px) {
  .pause nav { padding-top: 20px; padding-bottom: 16px; } .pause nav button { padding: 5px 14px; font-size: 16px; }
  .leaf { padding-top: 22px; }
  .touching .stage .tell { bottom: 39%; } .touching .card { top: 92px; }
}
@media (prefers-reduced-motion: reduce) { .ride * { transition: none !important; animation: none !important; } }
`;
