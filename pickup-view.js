/* Ren logikk: fra kalenderhendelser til det speilet skal vise. Brukes både i nettleseren og i testene. */
(function (root) {
	"use strict";

	const DAYS = ["sø.", "ma.", "ti.", "on.", "to.", "fr.", "lø."];
	const MONTHS = ["jan.", "feb.", "mars", "april", "mai", "juni", "juli", "aug.", "sep.", "okt.", "nov.", "des."];
	// Rekkefølgen her er også rekkefølgen på speilet
	const TYPES = [
		[/^rest/i, "Rest"],
		[/^mat/i, "Mat"],
		[/papir|papp/i, "Papir"],
		[/plast/i, "Plast"],
		[/glass|metall/i, "Glass"]
	];

	function shortName (name) {
		const t = TYPES.find(([re]) => re.test(name));
		return t ? t[1] : name;
	}

	function order (label) {
		const i = TYPES.findIndex((t) => t[1] === label);
		return i < 0 ? TYPES.length : i;
	}

	// Hele dager mellom to datoer, uavhengig av klokkeslett og sommertid
	function daysUntil (isoDate, now) {
		const [y, m, d] = isoDate.split("-").map(Number);
		return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
	}

	function dateLabel (isoDate, days) {
		if (days === 0) return "I dag";
		if (days === 1) return "I morgen";
		const [y, m, d] = isoDate.split("-").map(Number);
		return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d}. ${MONTHS[m - 1]}`;
	}

	// events: [{ start: "2027-01-07", summary: "Restavfall" }]
	function computeView (events, now, maxDates) {
		const byDate = new Map();
		for (const e of events || []) {
			const date = String(e.start).slice(0, 10);
			if (daysUntil(date, now) < 0) continue;
			if (!byDate.has(date)) byDate.set(date, new Set());
			byDate.get(date).add(shortName(e.summary));
		}
		const rows = [...byDate.keys()].sort().slice(0, maxDates).map((date) => {
			const days = daysUntil(date, now);
			return {
				label: dateLabel(date, days),
				types: [...byDate.get(date)].sort((a, b) => order(a) - order(b)),
				soon: days <= 1
			};
		});
		const reminder = rows.some((r) => r.label === "I morgen" && r.types.includes("Plast"));
		return { rows, reminder };
	}

	const api = { computeView, shortName, daysUntil, dateLabel };
	if (typeof module !== "undefined" && module.exports) module.exports = api;
	else root.SoppeltommingView = api;
})(typeof window !== "undefined" ? window : globalThis);
