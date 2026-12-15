// Animated Meghalaya scene: layered hills, drifting clouds, a waterfall, the river,
// and a route with one pin per day that fills in as places are ticked off.
export const ROUTE_D = "M60 268 C160 220 200 300 300 250 S440 200 520 236 S660 300 740 240 S900 200 960 250 S1080 290 1140 232";
export const heroSVG = (route = true) => `
<svg class="scene" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky1)"/><stop offset="1" style="stop-color:var(--sky2)"/></linearGradient>
  <linearGradient id="river" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#29d3c0"/><stop offset="1" stop-color="#8ff0e3"/></linearGradient>
 </defs>
 <rect width="1200" height="400" fill="url(#sky)"/>
 <circle cx="960" cy="90" r="46" fill="#fff6d8" opacity=".85"/>
 <g class="cloud c1"><ellipse cx="120" cy="70" rx="90" ry="20" fill="var(--cloud)" opacity=".8"/><ellipse cx="170" cy="58" rx="50" ry="18" fill="var(--cloud)" opacity=".8"/></g>
 <path d="M0 210 C120 150 220 170 320 140 C430 110 520 170 640 130 C760 92 860 150 980 120 C1080 96 1150 130 1200 118 V400 H0Z" fill="var(--h1)"/>
 <g class="cloud c2"><ellipse cx="300" cy="150" rx="140" ry="16" fill="var(--cloud)" opacity=".55"/></g>
 <path d="M0 250 C140 200 240 230 360 196 C470 166 560 220 700 186 C820 158 900 210 1040 180 C1120 164 1170 180 1200 176 V400 H0Z" fill="var(--h2)"/>
 <path d="M760 400 L760 200 C790 186 830 186 860 196 L880 400Z" fill="var(--h3)"/>
 <path d="M760 200 C790 186 830 186 860 196 L862 206 C830 198 792 198 762 210Z" fill="#9cc9b2" opacity=".5"/>
 <g stroke="#ffffff" stroke-width="5" opacity=".9" fill="none"><path class="fall" d="M806 196 V330"/><path class="fall" d="M818 196 V330" style="animation-delay:-.4s"/><path class="fall" d="M796 200 V320" style="animation-delay:-.7s" stroke-width="3"/></g>
 <ellipse cx="808" cy="332" rx="40" ry="8" fill="#fff" opacity=".55"/>
 <g class="cloud c3"><ellipse cx="520" cy="200" rx="120" ry="14" fill="var(--cloud)" opacity=".5"/></g>
 <path d="M0 300 C160 262 260 290 400 262 C520 238 640 284 760 268 C900 250 1000 290 1200 258 V400 H0Z" fill="var(--h3)"/>
 <path d="M0 330 C200 316 380 352 560 330 S900 300 1200 330 V400 H0Z" fill="var(--h4)"/>
 <path d="M300 400 C420 360 520 372 640 352 S860 350 980 340" stroke="url(#river)" stroke-width="10" fill="none" opacity=".6"/>
 <g fill="#0a3328"><path d="M70 330 l16 -46 l16 46z"/><path d="M96 334 l12 -34 l12 34z"/><path d="M1090 322 l18 -52 l18 52z"/><path d="M1124 326 l12 -36 l12 36z"/><path d="M470 336 l12 -34 l12 34z"/></g>
 ${route ? `<g transform="translate(0,-95)"><path d="${ROUTE_D}" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/>
 <path id="route" d="${ROUTE_D}" stroke="var(--sun)" stroke-width="4" stroke-linecap="round" fill="none"/>
 <g id="pins"></g></g>` : ""}
</svg>`;
