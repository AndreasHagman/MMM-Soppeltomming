# MMM-Soppeltomming

Viser de neste tømmedagene på MagicMirror², og «Sett ut plastsekken» dagen før plast hentes.
Datoene kommer fra en kalender i Home Assistant, laget av integrasjonen
[Min Renovasjon](https://github.com/eyesoft/home_assistant_min_renovasjon). Modulen har ingen npm-avhengigheter (Node 22+).

## Config

```js
{
	module: "MMM-Soppeltomming",
	position: "top_right",
	config: {
		haUrl: "http://10.0.0.24",
		token: "<long-lived token for en HA-bruker uten admin>",
		calendarEntity: "calendar.min_renovasjon_kalender"
	}
}
```

Valgfritt: `maxDates` (2), `daysAhead` (60), `plasticReminder`, `updateMinutes` (60), `retryMinutes` (2).
Er HA nede, vises de sist hentede datoene.

## Test

`npm test`
