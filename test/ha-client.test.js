"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { fetchEvents } = require("../ha-client");

const CAL = "calendar.x";

// Liten falsk HA som svarer på samme måte som WebSocket-API-et
function fakeHa (t, onCall) {
	const sent = [];
	class FakeWs extends EventTarget {
		constructor (url) {
			super();
			sent.push(url);
			queueMicrotask(() => this.reply({ type: "auth_required" }));
		}
		reply (o) {
			this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(o) }));
		}
		send (s) {
			const m = JSON.parse(s);
			sent.push(m);
			queueMicrotask(() => {
				if (m.type === "auth") this.reply({ type: m.access_token === "ok" ? "auth_ok" : "auth_invalid" });
				else this.reply({ id: m.id, type: "result", ...onCall(m) });
			});
		}
		close () {}
	}
	const orig = globalThis.WebSocket;
	globalThis.WebSocket = FakeWs;
	t.after(() => { globalThis.WebSocket = orig; });
	return sent;
}
const opts = { haUrl: "http://ha/", token: "ok", calendarEntity: CAL, days: 60 };

test("henter hendelser", async (t) => {
	const sent = fakeHa(t, () => ({
		success: true,
		result: { response: { [CAL]: { events: [{ start: "2027-01-07", end: "2027-01-08", summary: "Mat" }] } } }
	}));
	assert.deepStrictEqual(await fetchEvents(opts), [{ start: "2027-01-07", summary: "Mat" }]);
	assert.strictEqual(sent[0], "ws://ha/api/websocket");
	assert.strictEqual(sent[2].return_response, true);
});

test("avvist token, HA-feil og manglende kalender gir feil", async (t) => {
	fakeHa(t, () => ({ success: true, result: { response: {} } }));
	await assert.rejects(fetchEvents({ ...opts, token: "hemmelig" }), (e) => /avviste/.test(e.message) && !/hemmelig/.test(e.message));
	await assert.rejects(fetchEvents(opts), /ikke tilgjengelig/);
});
