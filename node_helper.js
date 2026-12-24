"use strict";

const NodeHelper = require("node_helper");
const Log = require("logger");
const { fetchEvents } = require("./ha-client");

module.exports = NodeHelper.create({
	start () {
		this.config = null;
		this.events = null; // sist hentede, beholdes når HA er nede
		this.timer = null;
	},

	socketNotificationReceived (notification, payload) {
		if (notification !== "SOPPEL_CONFIG") return;
		const first = this.config === null;
		this.config = payload;
		if (first) this.update();
		else if (this.events) this.push(); // siden ble lastet på nytt
	},

	async update () {
		clearTimeout(this.timer);
		let minutes = this.config.updateMinutes;
		try {
			const token = this.config.token || process.env.HA_TOKEN;
			if (!token) throw new Error("mangler token (config.token)");
			this.events = await fetchEvents({
				haUrl: this.config.haUrl,
				token,
				calendarEntity: this.config.calendarEntity,
				days: this.config.daysAhead
			});
			Log.info(`MMM-Soppeltomming: hentet ${this.events.length} tømminger fra HA`);
			this.push();
		} catch (e) {
			Log.warn(`MMM-Soppeltomming: ${e.message}`);
			this.sendSocketNotification("SOPPEL_ERROR");
			minutes = this.config.retryMinutes;
		}
		this.timer = setTimeout(() => this.update(), minutes * 60000);
	},

	push () {
		this.sendSocketNotification("SOPPEL_EVENTS", this.events);
	}
});
