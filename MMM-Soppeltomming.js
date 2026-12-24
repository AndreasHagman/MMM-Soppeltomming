/* global Module, SoppeltommingView */

/*
 * MMM-Soppeltomming
 * Viser de neste tømmedagene fra en kalender i Home Assistant, og minner om plastsekken kvelden før.
 */
Module.register("MMM-Soppeltomming", {
	defaults: {
		header: "Søppeltømming",
		haUrl: "http://10.0.0.24",
		token: "", // long-lived token for en HA-bruker uten admin
		calendarEntity: "calendar.min_renovasjon_kalender",
		maxDates: 2,
		daysAhead: 60,
		plasticReminder: "Sett ut plastsekken",
		updateMinutes: 60,
		retryMinutes: 2
	},

	getScripts () {
		return [this.file("pickup-view.js")];
	},

	getStyles () {
		return ["font-awesome.css", this.file("MMM-Soppeltomming.css")];
	},

	getHeader () {
		return this.data.header || this.config.header;
	},

	start () {
		this.events = null;
		this.failed = false;
		this.lastKey = "";
		this.sendSocketNotification("SOPPEL_CONFIG", this.config);
		// «I morgen» og «I dag» følger klokka også når HA er nede
		setInterval(() => this.refresh(), 60000);
	},

	socketNotificationReceived (notification, payload) {
		if (notification === "SOPPEL_EVENTS") {
			this.events = payload;
			this.failed = false;
		} else if (notification === "SOPPEL_ERROR") {
			this.failed = true;
		} else {
			return;
		}
		this.refresh();
	},

	view () {
		return SoppeltommingView.computeView(this.events, new Date(), this.config.maxDates);
	},

	refresh () {
		const key = JSON.stringify([this.view(), this.events === null, this.failed]);
		if (key === this.lastKey) return;
		this.lastKey = key;
		this.updateDom(0);
	},

	getDom () {
		const wrap = document.createElement("div");
		wrap.className = "sopp small";
		const line = (cls, text) => {
			const el = document.createElement("div");
			el.className = cls;
			el.textContent = text;
			wrap.appendChild(el);
			return el;
		};
		if (this.events === null) {
			line("sopp-dim", this.failed ? "Får ikke hentet tømmedager" : "Henter …");
			return wrap;
		}
		const v = this.view();
		if (v.rows.length === 0) {
			line("sopp-dim", "Ingen tømmedager funnet");
			return wrap;
		}
		const table = document.createElement("table");
		for (const r of v.rows) {
			const tr = table.insertRow();
			tr.className = r.soon ? "sopp-soon" : "";
			const date = tr.insertCell();
			date.className = "sopp-date";
			date.textContent = r.label;
			tr.insertCell().textContent = r.types.join(" · ");
		}
		wrap.appendChild(table);
		if (v.reminder) {
			const el = line("sopp-reminder", ` ${this.config.plasticReminder}`);
			const i = document.createElement("i");
			i.className = "fa-solid fa-recycle";
			el.prepend(i);
		}
		return wrap;
	}
});
