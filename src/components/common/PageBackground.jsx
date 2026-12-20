export function PageBackground() {
  return (
    <div
      aria-hidden="true"
      className="page-background pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Top-right botanical bloom branch */}
      <svg
        viewBox="0 0 380 380"
        fill="none"
        className="absolute -right-12 -top-10 h-64 w-64 text-cream opacity-25 sm:h-80 sm:w-80 lg:h-[26rem] lg:w-[26rem]"
      >
        <g stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Main stem */}
          <path d="M355 20C310 68 272 114 236 176C205 229 175 268 124 318" />
          {/* Secondary stems */}
          <path d="M276 114C238 92 204 82 162 84" />
          <path d="M236 176C260 198 286 218 320 226" />
          <path d="M188 242C152 232 122 216 96 196" />

          {/* Large open cosmos flower (upper-left branch tip) */}
          <g transform="translate(152 84)">
            <circle cx="0" cy="0" r="6" />
            <circle cx="0" cy="0" r="2.2" fill="currentColor" fillOpacity="0.4" />
            <path d="M0 -8C-10 -24 -12 -46 0 -54C12 -46 10 -24 0 -8Z" />
            <path d="M7 -4C21 -14 40 -22 48 -12C46 2 24 8 7 -4Z" />
            <path d="M6 5C20 18 28 38 18 46C6 44 -2 24 6 5Z" />
            <path d="M-4 6C-14 22 -28 36 -38 28C-40 16 -22 4 -4 6Z" />
            <path d="M-7 -2C-25 -10 -46 -12 -52 -2C-46 10 -24 10 -7 -2Z" />
            <path d="M0 -14V-36" strokeOpacity="0.5" />
            <path d="M12 -2L30 -9" strokeOpacity="0.5" />
            <path d="M10 12L17 30" strokeOpacity="0.5" />
            <path d="M-10 10L-26 22" strokeOpacity="0.5" />
            <path d="M-13 -2L-34 -3" strokeOpacity="0.5" />
          </g>

          {/* Mid flower (right branch tip) */}
          <g transform="translate(324 228) rotate(22) scale(0.68)">
            <circle cx="0" cy="0" r="5" />
            <path d="M0 -6C-9 -20 -10 -38 0 -46C10 -38 9 -20 0 -6Z" />
            <path d="M6 -3C19 -12 34 -16 40 -7C36 6 20 8 6 -3Z" />
            <path d="M5 4C16 16 20 32 10 38C0 36 -3 20 5 4Z" />
            <path d="M-5 4C-16 16 -24 28 -32 22C-34 10 -18 2 -5 4Z" />
            <path d="M-6 -2C-22 -8 -38 -8 -44 1C-38 11 -20 10 -6 -2Z" />
          </g>

          {/* Lower bud */}
          <path d="M96 196C80 184 68 172 64 156C80 158 94 170 96 196Z" />
          <path d="M96 196C82 186 74 176 70 165" strokeOpacity="0.55" />

          {/* Graceful leaves along main stem */}
          <path d="M294 90C318 76 340 76 356 88C342 102 320 104 294 90Z" />
          <path d="M262 136C288 130 310 138 322 154C302 162 280 156 262 136Z" />
          <path d="M214 210C188 198 164 202 148 214C166 226 192 228 214 210Z" />
          <path d="M164 274C182 286 192 308 188 328C170 318 158 298 164 274Z" />
          <path d="M124 318C104 334 90 342 74 344" strokeOpacity="0.7" />

          {/* Delicate floating stamen dots & petals */}
          <circle cx="96" cy="52" r="2" fill="currentColor" fillOpacity="0.45" />
          <circle cx="212" cy="40" r="1.75" fill="currentColor" fillOpacity="0.35" />
          <path d="M242 36C248 28 258 28 260 36C252 40 245 40 242 36Z" strokeOpacity="0.6" />
        </g>
      </svg>

      {/* Bottom-left sweeping wildflower bouquet */}
      <svg
        viewBox="0 0 400 400"
        fill="none"
        className="absolute -bottom-14 -left-14 h-72 w-72 text-cream opacity-25 sm:h-[22rem] sm:w-[22rem] lg:h-[28rem] lg:w-[28rem]"
      >
        <g stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Two curving stems */}
          <path d="M20 385C72 320 112 266 156 192C184 146 218 106 254 80" />
          <path d="M84 328C136 286 186 258 252 246C282 240 310 232 332 218" />
          <path d="M138 228C110 198 84 172 64 134" />

          {/* Poppy / anemone hero flower */}
          <g transform="translate(260 76) rotate(-18)">
            <circle cx="0" cy="0" r="9" />
            <circle cx="-3" cy="-3" r="1.2" fill="currentColor" />
            <circle cx="3" cy="-2" r="1.2" fill="currentColor" />
            <circle cx="-1" cy="4" r="1.2" fill="currentColor" />
            <circle cx="4" cy="3" r="1.2" fill="currentColor" />
            <path d="M0 -11C-16 -24 -22 -48 -6 -58C10 -66 26 -54 24 -32C22 -20 12 -14 0 -11Z" />
            <path d="M9 -4C26 -14 52 -16 58 2C62 18 46 30 26 24C16 20 11 10 9 -4Z" />
            <path d="M4 9C16 26 14 52 -4 56C-20 60 -34 44 -26 24C-20 14 -8 10 4 9Z" />
            <path d="M-9 2C-28 12 -52 6 -56 -12C-58 -28 -42 -40 -24 -30C-14 -24 -10 -12 -9 2Z" />
            {/* Fine ink petal veins */}
            <path d="M2 -16C4 -30 8 -40 12 -46" strokeOpacity="0.45" />
            <path d="M-4 -16C-6 -28 -6 -40 -2 -48" strokeOpacity="0.45" />
            <path d="M16 -1C28 0 40 4 46 8" strokeOpacity="0.45" />
            <path d="M-15 2C-28 -2 -38 -8 -44 -14" strokeOpacity="0.45" />
          </g>

          {/* Secondary daisy on right stem */}
          <g transform="translate(338 214) rotate(14) scale(0.72)">
            <circle cx="0" cy="0" r="6" />
            <path d="M0 -7C-6 -24 -6 -42 0 -46C6 -42 6 -24 0 -7Z" />
            <path d="M5 -5C18 -20 32 -30 37 -25C36 -18 22 -8 5 -5Z" />
            <path d="M7 0C24 -6 42 -6 46 0C42 6 24 6 7 0Z" />
            <path d="M5 5C20 18 30 32 25 37C18 36 8 22 5 5Z" />
            <path d="M0 7C6 24 6 42 0 46C-6 42 -6 24 0 7Z" />
            <path d="M-5 5C-18 20 -32 30 -37 25C-36 18 -22 8 -5 5Z" />
            <path d="M-7 0C-24 6 -42 6 -46 0C-42 -6 -24 -6 -7 0Z" />
            <path d="M-5 -5C-20 -18 -30 -32 -25 -37C-18 -36 -8 -22 -5 -5Z" />
          </g>

          {/* Small unopened bud on left sprig */}
          <path d="M64 134C50 120 44 102 52 86C68 94 74 114 64 134Z" />
          <path d="M64 134C76 122 86 118 94 118" strokeOpacity="0.6" />

          {/* Sweeping leaves */}
          <path d="M126 266C92 250 66 254 48 268C72 284 100 284 126 266Z" />
          <path d="M126 266C100 264 78 266 60 268" strokeOpacity="0.45" />
          <path d="M180 180C208 164 236 164 256 178C236 196 206 198 180 180Z" />
          <path d="M180 180C206 178 228 178 246 178" strokeOpacity="0.45" />
          <path d="M222 254C236 282 232 308 214 328C200 306 202 276 222 254Z" />
          <path d="M170 296C184 322 180 348 164 366C150 344 152 318 170 296Z" />

          {/* Delicate accent specks */}
          <circle cx="144" cy="96" r="2" fill="currentColor" fillOpacity="0.4" />
          <circle cx="316" cy="142" r="1.75" fill="currentColor" fillOpacity="0.35" />
          <circle cx="288" cy="306" r="2" fill="currentColor" fillOpacity="0.35" />
        </g>
      </svg>

      {/* Subtle mid-left botanical sprig (desktop) */}
      <svg
        viewBox="0 0 180 260"
        fill="none"
        className="absolute -left-8 top-[34%] hidden h-56 w-40 text-cream opacity-20 lg:block"
      >
        <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 242C44 190 66 138 78 68" />
          <path d="M78 68C64 50 62 28 74 16C88 26 92 48 78 68Z" />
          <path d="M56 124C86 112 112 118 128 134C106 146 78 142 56 124Z" />
          <path d="M36 178C64 168 86 176 98 192C78 202 54 196 36 178Z" />
          <circle cx="116" cy="64" r="1.8" fill="currentColor" fillOpacity="0.45" />
          <path d="M126 84C132 76 142 78 142 86C136 90 128 88 126 84Z" strokeOpacity="0.55" />
        </g>
      </svg>

      {/* Subtle lower-right floating line flower (tablet & desktop) */}
      <svg
        viewBox="0 0 220 220"
        fill="none"
        className="absolute -right-8 bottom-[16%] hidden h-48 w-48 text-cream opacity-20 md:block lg:h-60 lg:w-60"
      >
        <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M210 198C168 158 142 126 112 78" />
          <g transform="translate(106 72) rotate(-14) scale(0.75)">
            <circle cx="0" cy="0" r="6" />
            <path d="M0 -8C-12 -22 -14 -44 0 -50C14 -44 12 -22 0 -8Z" />
            <path d="M7 -4C22 -14 42 -16 48 -4C44 8 22 10 7 -4Z" />
            <path d="M6 6C18 20 22 40 10 46C-2 42 -4 22 6 6Z" />
            <path d="M-6 6C-18 20 -34 26 -42 16C-40 4 -22 0 -6 6Z" />
            <path d="M-8 -2C-26 -10 -44 -6 -48 6C-40 16 -22 12 -8 -2Z" />
          </g>
          <path d="M164 148C136 138 112 144 96 160C118 172 144 168 164 148Z" />
          <path d="M144 120C166 102 188 100 204 112C190 128 168 130 144 120Z" />
          <circle cx="48" cy="112" r="2" fill="currentColor" fillOpacity="0.4" />
        </g>
      </svg>

      {/* Fine paper grain overlay */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}
