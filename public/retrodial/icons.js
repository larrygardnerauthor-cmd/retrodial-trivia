(function () {
  const SHOW_EMBLEMS = [
    {
      id: "all-in-the-family",
      title: "All in the Family",
      ch: "CH 2",
      bg: "#7C2D12",
      accent: "#FBBF24",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <rect x="14" y="20" width="36" height="24" rx="6" fill="#D97706" stroke="#FEF3C7" stroke-width="2.5"/>
        <rect x="10" y="28" width="8" height="18" rx="3" fill="#B45309" stroke="#FEF3C7" stroke-width="2"/>
        <rect x="46" y="28" width="8" height="18" rx="3" fill="#B45309" stroke="#FEF3C7" stroke-width="2"/>
        <rect x="18" y="38" width="28" height="8" rx="2" fill="#92400E" stroke="#FEF3C7" stroke-width="2"/>
        <line x1="16" y1="46" x2="16" y2="52" stroke="#FEF3C7" stroke-width="3" stroke-linecap="round"/>
        <line x1="48" y1="46" x2="48" y2="52" stroke="#FEF3C7" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: "mash",
      title: "M*A*S*H",
      ch: "CH 3",
      bg: "#365314",
      accent: "#FEF08A",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <line x1="12" y1="16" x2="52" y2="16" stroke="#FEF08A" stroke-width="3" stroke-linecap="round"/>
        <line x1="32" y1="16" x2="32" y2="23" stroke="#FEF08A" stroke-width="3"/>
        <ellipse cx="32" cy="31" rx="13" ry="9" fill="#65A30D" stroke="#FEF08A" stroke-width="2.5"/>
        <path d="M25 27 H39 V32 H25 Z" fill="#FEF08A"/>
        <path d="M19 31 L8 28 L8 34 Z" fill="#65A30D" stroke="#FEF08A" stroke-width="2"/>
        <line x1="22" y1="44" x2="42" y2="44" stroke="#FEF08A" stroke-width="3" stroke-linecap="round"/>
        <line x1="26" y1="40" x2="24" y2="44" stroke="#FEF08A" stroke-width="2.5"/>
        <line x1="38" y1="40" x2="40" y2="44" stroke="#FEF08A" stroke-width="2.5"/>
      </svg>`
    },
    {
      id: "happy-days",
      title: "Happy Days",
      ch: "CH 4",
      bg: "#9A3412",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 50 V28 A14 14 0 0 1 46 28 V50 Z" fill="#EA580C" stroke="#FEF08A" stroke-width="2.5"/>
        <path d="M22 28 A10 10 0 0 1 42 28 Z" fill="#FACC15" stroke="#7C2D12" stroke-width="1.5"/>
        <rect x="23" y="33" width="18" height="12" rx="2" fill="#431407" stroke="#FEF08A" stroke-width="1.5"/>
        <line x1="26" y1="37" x2="38" y2="37" stroke="#FDE047" stroke-width="2"/>
        <line x1="26" y1="41" x2="38" y2="41" stroke="#38BDF8" stroke-width="2"/>
      </svg>`
    },
    {
      id: "brady-bunch",
      title: "The Brady Bunch",
      ch: "CH 5",
      bg: "#1E3A8A",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <rect x="12" y="12" width="12" height="12" fill="#F97316" stroke="#FFF" stroke-width="1.5"/>
        <rect x="26" y="12" width="12" height="12" fill="#EAB308" stroke="#FFF" stroke-width="1.5"/>
        <rect x="40" y="12" width="12" height="12" fill="#22C55E" stroke="#FFF" stroke-width="1.5"/>
        <rect x="12" y="26" width="12" height="12" fill="#06B6D4" stroke="#FFF" stroke-width="1.5"/>
        <rect x="26" y="26" width="12" height="12" fill="#EC4899" stroke="#FFF" stroke-width="1.5"/>
        <rect x="40" y="26" width="12" height="12" fill="#A855F7" stroke="#FFF" stroke-width="1.5"/>
        <rect x="12" y="40" width="12" height="12" fill="#84CC16" stroke="#FFF" stroke-width="1.5"/>
        <rect x="26" y="40" width="12" height="12" fill="#F59E0B" stroke="#FFF" stroke-width="1.5"/>
        <rect x="40" y="40" width="12" height="12" fill="#3B82F6" stroke="#FFF" stroke-width="1.5"/>
      </svg>`
    },
    {
      id: "threes-company",
      title: "Three's Company",
      ch: "CH 6",
      bg: "#831843",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <circle cx="22" cy="24" r="6" fill="#FBBF24" stroke="#FFF" stroke-width="2"/>
        <circle cx="42" cy="24" r="6" fill="#38BDF8" stroke="#FFF" stroke-width="2"/>
        <circle cx="32" cy="36" r="6" fill="#F472B6" stroke="#FFF" stroke-width="2"/>
        <path d="M14 48 C14 42, 24 42, 26 48" stroke="#FFF" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M38 48 C40 42, 50 42, 50 48" stroke="#FFF" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: "sanford-and-son",
      title: "Sanford and Son",
      ch: "CH 7",
      bg: "#78350F",
      accent: "#FCD34D",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="28" width="22" height="12" rx="2" fill="#B91C1C" stroke="#FEF3C7" stroke-width="2"/>
        <path d="M32 22 H44 L52 30 V40 H32 Z" fill="#DC2626" stroke="#FEF3C7" stroke-width="2"/>
        <rect x="35" y="25" width="9" height="6" fill="#BAE6FD"/>
        <circle cx="20" cy="42" r="5" fill="#1F2937" stroke="#FEF3C7" stroke-width="2.5"/>
        <circle cx="44" cy="42" r="5" fill="#1F2937" stroke="#FEF3C7" stroke-width="2.5"/>
      </svg>`
    },
    {
      id: "the-jeffersons",
      title: "The Jeffersons",
      ch: "CH 8",
      bg: "#312E81",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <rect x="18" y="14" width="28" height="38" rx="2" fill="#4F46E5" stroke="#FEF08A" stroke-width="2.5"/>
        <line x1="24" y1="22" x2="28" y2="22" stroke="#FDE047" stroke-width="3"/>
        <line x1="36" y1="22" x2="40" y2="22" stroke="#FDE047" stroke-width="3"/>
        <line x1="24" y1="30" x2="28" y2="30" stroke="#FDE047" stroke-width="3"/>
        <line x1="36" y1="30" x2="40" y2="30" stroke="#FDE047" stroke-width="3"/>
        <line x1="24" y1="38" x2="28" y2="38" stroke="#FDE047" stroke-width="3"/>
        <line x1="36" y1="38" x2="40" y2="38" stroke="#FDE047" stroke-width="3"/>
        <rect x="29" y="44" width="6" height="8" fill="#FDE047"/>
      </svg>`
    },
    {
      id: "charlies-angels",
      title: "Charlie's Angels",
      ch: "CH 9",
      bg: "#701A75",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="32" cy="16" rx="14" ry="4" fill="none" stroke="#FDE047" stroke-width="3"/>
        <polygon points="32,22 36,33 48,33 38,40 42,51 32,44 22,51 26,40 16,33 28,33" fill="#F59E0B" stroke="#FEF9C3" stroke-width="2"/>
      </svg>`
    },
    {
      id: "good-times",
      title: "Good Times",
      ch: "CH 10",
      bg: "#9A3412",
      accent: "#FEF08A",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <polygon points="32,12 37,24 50,21 41,31 51,40 38,40 39,52 32,43 25,52 26,40 13,40 23,31 14,21 27,24" fill="#F97316" stroke="#FEF08A" stroke-width="2"/>
        <circle cx="32" cy="32" r="7" fill="#FDE047"/>
      </svg>`
    },
    {
      id: "barney-miller",
      title: "Barney Miller",
      ch: "CH 11",
      bg: "#1E3A8A",
      accent: "#FACC15",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <path d="M32 12 L48 20 V34 C48 44 32 52 32 52 C32 52 16 44 16 34 V20 Z" fill="#FACC15" stroke="#FEF9C3" stroke-width="2.5"/>
        <circle cx="32" cy="31" r="8" fill="#1E3A8A" stroke="#FEF9C3" stroke-width="2"/>
        <text x="32" y="34" text-anchor="middle" fill="#FEF9C3" font-size="8" font-weight="bold" font-family="sans-serif">12</text>
      </svg>`
    },
    {
      id: "columbo",
      title: "Columbo",
      ch: "CH 12",
      bg: "#44403C",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <circle cx="28" cy="28" r="12" fill="#BAE6FD" stroke="#FDE047" stroke-width="3.5"/>
        <line x1="37" y1="37" x2="49" y2="49" stroke="#D97706" stroke-width="5" stroke-linecap="round"/>
        <path d="M23 25 A6 6 0 0 1 30 22" stroke="#FFF" stroke-width="2" fill="none" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: "the-rockford-files",
      title: "The Rockford Files",
      ch: "CH 13",
      bg: "#854D0E",
      accent: "#FEF08A",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <rect x="14" y="18" width="36" height="28" rx="4" fill="#D97706" stroke="#FEF3C7" stroke-width="2.5"/>
        <circle cx="25" cy="30" r="5" fill="#1F2937" stroke="#FEF3C7" stroke-width="2"/>
        <circle cx="39" cy="30" r="5" fill="#1F2937" stroke="#FEF3C7" stroke-width="2"/>
        <line x1="25" y1="30" x2="39" y2="30" stroke="#FEF3C7" stroke-width="2"/>
        <rect x="20" y="39" width="24" height="4" rx="1" fill="#78350F"/>
      </svg>`
    },
    {
      id: "mary-tyler-moore",
      title: "Mary Tyler Moore",
      ch: "UHF 14",
      bg: "#065F46",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="32" cy="28" rx="16" ry="9" fill="#FACC15" stroke="#FFF" stroke-width="2.5"/>
        <circle cx="32" cy="18" r="3" fill="#FFF"/>
        <path d="M20 39 Q32 47 44 39" stroke="#FEF08A" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: "wkrp-in-cincinnati",
      title: "WKRP in Cincinnati",
      ch: "UHF 17",
      bg: "#991B1B",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <rect x="26" y="16" width="12" height="22" rx="6" fill="#E5E7EB" stroke="#FDE047" stroke-width="2.5"/>
        <line x1="26" y1="24" x2="38" y2="24" stroke="#374151" stroke-width="2"/>
        <line x1="26" y1="30" x2="38" y2="30" stroke="#374151" stroke-width="2"/>
        <path d="M21 30 A11 11 0 0 0 43 30" fill="none" stroke="#FDE047" stroke-width="2.5"/>
        <line x1="32" y1="41" x2="32" y2="50" stroke="#FDE047" stroke-width="3"/>
        <line x1="24" y1="50" x2="40" y2="50" stroke="#FDE047" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: "laverne-and-shirley",
      title: "Laverne & Shirley",
      ch: "UHF 20",
      bg: "#581C87",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="18" fill="#EC4899" stroke="#FEF9C3" stroke-width="3"/>
        <text x="32" y="41" text-anchor="middle" fill="#FEF9C3" font-size="26" font-weight="bold" font-family="cursive, Georgia, serif">L</text>
      </svg>`
    },
    {
      id: "six-million-dollar-man",
      title: "Six Million Dollar Man",
      ch: "UHF 23",
      bg: "#0F172A",
      accent: "#38BDF8",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 32 Q32 14 52 32 Q32 50 12 32 Z" fill="#1E293B" stroke="#38BDF8" stroke-width="2.5"/>
        <circle cx="32" cy="32" r="8" fill="#EF4444" stroke="#FDE047" stroke-width="2"/>
        <line x1="32" y1="20" x2="32" y2="44" stroke="#38BDF8" stroke-width="1.5"/>
        <line x1="20" y1="32" x2="44" y2="32" stroke="#38BDF8" stroke-width="1.5"/>
      </svg>`
    },
    {
      id: "the-odd-couple",
      title: "The Odd Couple",
      ch: "UHF 26",
      bg: "#115E59",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <circle cx="23" cy="32" r="11" fill="#F8FAFC" stroke="#FDE047" stroke-width="2"/>
        <text x="23" y="36" text-anchor="middle" fill="#0F172A" font-size="11" font-weight="bold">F</text>
        <circle cx="41" cy="32" r="11" fill="#F97316" stroke="#FDE047" stroke-width="2"/>
        <text x="41" y="36" text-anchor="middle" fill="#FFF" font-size="11" font-weight="bold">O</text>
      </svg>`
    },
    {
      id: "bob-newhart-show",
      title: "The Bob Newhart Show",
      ch: "UHF 29",
      bg: "#1E40AF",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 38 H50 V46 H14 Z" fill="#B45309" stroke="#FEF3C7" stroke-width="2"/>
        <path d="M14 28 Q22 24 26 38 H14 Z" fill="#D97706" stroke="#FEF3C7" stroke-width="2"/>
        <line x1="18" y1="46" x2="18" y2="51" stroke="#FEF3C7" stroke-width="2.5"/>
        <line x1="46" y1="46" x2="46" y2="51" stroke="#FEF3C7" stroke-width="2.5"/>
      </svg>`
    },
    {
      id: "little-house-on-the-prairie",
      title: "Little House on the Prairie",
      ch: "UHF 34",
      bg: "#3F6212",
      accent: "#FDE047",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <polygon points="32,14 14,30 50,30" fill="#B45309" stroke="#FEF3C7" stroke-width="2"/>
        <rect x="18" y="30" width="28" height="18" fill="#92400E" stroke="#FEF3C7" stroke-width="2"/>
        <rect x="29" y="37" width="6" height="11" fill="#FDE047"/>
        <rect x="21" y="34" width="5" height="5" fill="#BAE6FD"/>
        <rect x="38" y="34" width="5" height="5" fill="#BAE6FD"/>
      </svg>`
    },
    {
      id: "wonder-woman",
      title: "Wonder Woman",
      ch: "UHF 38",
      bg: "#991B1B",
      accent: "#FACC15",
      svg: `<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <polygon points="14,38 32,16 50,38 42,38 32,26 22,38" fill="#FACC15" stroke="#FEF9C3" stroke-width="2"/>
        <polygon points="32,24 34,30 40,30 35,34 37,40 32,36 27,40 29,34 24,30 30,30" fill="#DC2626" stroke="#FEF9C3" stroke-width="1.5"/>
      </svg>`
    }
  ];

  let cycleTimer = null;
  let currentIdx = 0;
  let lockedShowId = null;

  function renderEmblem(targetEl, item) {
    if (!targetEl || !item) return;
    targetEl.style.background = `radial-gradient(circle at 35% 30%, ${item.bg}, #111827)`;
    targetEl.style.borderColor = item.accent;
    targetEl.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;transition:opacity 0.25s ease;">
        ${item.svg}
        <span style="font-size:0.56rem;font-weight:900;color:${item.accent};letter-spacing:0.4px;margin-top:1px;text-shadow:0 1px 2px #000;">${item.ch}</span>
      </div>
    `;
    targetEl.title = `${item.title} (${item.ch}) — Click to spin dial`;
  }

  window.RetroShowIcons = {
    list: SHOW_EMBLEMS,
    getById: function (showIdOrTitle) {
      if (!showIdOrTitle) return null;
      const key = String(showIdOrTitle).toLowerCase();
      return SHOW_EMBLEMS.find(
        (s) => s.id === key || s.title.toLowerCase() === key
      ) || null;
    },
    startCycle: function (dialSelector) {
      const el = document.querySelector(dialSelector || "#channel-dial");
      if (!el) return;
      if (cycleTimer) clearInterval(cycleTimer);
      renderEmblem(el, SHOW_EMBLEMS[currentIdx]);
      cycleTimer = setInterval(() => {
        if (lockedShowId) return;
        currentIdx = (currentIdx + 1) % SHOW_EMBLEMS.length;
        renderEmblem(el, SHOW_EMBLEMS[currentIdx]);
      }, 3200);
    },
    next: function (dialSelector) {
      const el = document.querySelector(dialSelector || "#channel-dial");
      lockedShowId = null;
      currentIdx = (currentIdx + 1) % SHOW_EMBLEMS.length;
      renderEmblem(el, SHOW_EMBLEMS[currentIdx]);
      return SHOW_EMBLEMS[currentIdx];
    },
    setShow: function (showIdOrTitle, dialSelector) {
      const el = document.querySelector(dialSelector || "#channel-dial");
      if (!showIdOrTitle) {
        lockedShowId = null;
        return null;
      }
      const key = String(showIdOrTitle).toLowerCase();
      const foundIdx = SHOW_EMBLEMS.findIndex(
        (s) => s.id === key || s.title.toLowerCase() === key
      );
      if (foundIdx !== -1) {
        lockedShowId = SHOW_EMBLEMS[foundIdx].id;
        currentIdx = foundIdx;
        renderEmblem(el, SHOW_EMBLEMS[foundIdx]);
        return SHOW_EMBLEMS[foundIdx];
      }
      return null;
    }
  };
})();
