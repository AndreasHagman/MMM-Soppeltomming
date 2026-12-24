"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { computeView, shortName } = require("../pickup-view");

const all = ["Restavfall", "Papir", "Mat", "Glass- og metallemballasje", "Plastemballasje"];
const EVENTS = [
	...all.map((summary) => ({ start: "2027-01-07", summary })),
	{ start: "2027-01-21", summary: "Restavfall" },
	{ start: "2027-01-21", summary: "Mat" },
	{ start: "2027-02-04", summary: "Plastemballasje" }
];
const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h);

test("grupperer per dato og viser de to neste", () => {
	const v = computeView(EVENTS, at(2026, 12, 24), 2);
	assert.deepStrictEqual(v.rows, [
		{ label: "to. 7. jan.", types: ["Rest", "Mat", "Papir", "Plast", "Glass"], soon: false },
		{ label: "to. 21. jan.", types: ["Rest", "Mat"], soon: false }
	]);
	assert.strictEqual(v.reminder, false);
});

test("dagen før plast: I morgen og påminnelse, hele døgnet", () => {
	for (const h of [0, 18, 23]) {
		const v = computeView(EVENTS, at(2027, 1, 6, h), 2);
		assert.strictEqual(v.rows[0].label, "I morgen");
		assert.strictEqual(v.reminder, true);
	}
});

test("dagen før tømming uten plast gir ingen påminnelse", () => {
	const v = computeView(EVENTS, at(2027, 1, 20), 2);
	assert.strictEqual(v.rows[0].label, "I morgen");
	assert.strictEqual(v.reminder, false);
});

test("tømmedagen vises som I dag, og er borte dagen etter", () => {
	assert.strictEqual(computeView(EVENTS, at(2027, 1, 7, 23), 2).rows[0].label, "I dag");
	assert.strictEqual(computeView(EVENTS, at(2027, 1, 8, 0), 2).rows[0].label, "to. 21. jan.");
});

test("sommertid forskyver ikke dagen", () => {
	const v = computeView([{ start: "2027-03-29", summary: "Mat" }], at(2027, 3, 28, 0), 2);
	assert.strictEqual(v.rows[0].label, "I morgen");
});

test("tomt og ukjent", () => {
	assert.deepStrictEqual(computeView(null, at(2027, 1, 1), 2), { rows: [], reminder: false });
	assert.strictEqual(shortName("Hageavfall"), "Hageavfall");
});
