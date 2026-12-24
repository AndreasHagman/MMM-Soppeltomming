"use strict";

/*
 * Henter kalenderhendelser fra Home Assistant med ett kort WebSocket-kall: logg inn, spør, lukk.
 * Tokenet er aldri med i feilmeldingene.
 */
function fetchEvents ({ haUrl, token, calendarEntity, days, timeoutMs = 20000 }) {
	return new Promise((resolve, reject) => {
		const ws = new WebSocket(`${haUrl.replace(/^http/, "ws").replace(/\/$/, "")}/api/websocket`);
		let done = false;
		const finish = (err, events) => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			try {
				ws.close();
			} catch {}
			if (err) reject(err);
			else resolve(events);
		};
		const timer = setTimeout(() => finish(new Error("tidsavbrudd mot HA")), timeoutMs);

		ws.addEventListener("error", () => finish(new Error("får ikke kontakt med HA")));
		ws.addEventListener("close", () => finish(new Error("HA lukket forbindelsen")));
		ws.addEventListener("message", (ev) => {
			let msg;
			try {
				msg = JSON.parse(ev.data);
			} catch {
				return;
			}
			if (msg.type === "auth_required") {
				ws.send(JSON.stringify({ type: "auth", access_token: token }));
			} else if (msg.type === "auth_invalid") {
				finish(new Error("HA avviste tokenet"));
			} else if (msg.type === "auth_ok") {
				ws.send(JSON.stringify({
					id: 1,
					type: "call_service",
					domain: "calendar",
					service: "get_events",
					target: { entity_id: calendarEntity },
					service_data: { duration: { days } },
					return_response: true
				}));
			} else if (msg.type === "result") {
				if (!msg.success) {
					finish(new Error(`HA-feil: ${(msg.error && msg.error.message) || "ukjent"}`));
					return;
				}
				const cal = msg.result && msg.result.response && msg.result.response[calendarEntity];
				// Mangler kalenderen i svaret, er den borte eller utilgjengelig. Det er ikke det samme som «ingen tømming».
				if (!cal) finish(new Error(`${calendarEntity} er ikke tilgjengelig i HA`));
				else finish(null, cal.events.map((e) => ({ start: e.start, summary: e.summary })));
			}
		});
	});
}

module.exports = { fetchEvents };
