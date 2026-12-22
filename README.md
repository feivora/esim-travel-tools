# esim-travel-tools

Free, open-source tools that answer the two questions every traveller asks before buying a travel eSIM:

1. **Does my phone support eSIM?** Based only on what phone makers publish.
2. **How much mobile data will my trip need?** From published carrier averages, plus a 20% margin.

The same code runs the free tools on [esim.feivora.com](https://esim.feivora.com/guide/phone-esim-check/).

| Folder | What it is |
|---|---|
| [`esim-travel-tools/`](esim-travel-tools/) | JavaScript library + command line (no dependencies) |
| [`chrome-extension/`](chrome-extension/) | Travel Data Helper for Firefox, Chrome and Edge: data estimate and iPhone eSIM check in your browser, plus an optional reminder in a new time zone |
| [`telegram-bot/`](telegram-bot/) | The same answers as a Telegram bot (Cloudflare Workers, free tier) |

Privacy: none of these collect or upload anything. The extension keeps your settings on your own computer.

MIT licensed. Made by [Feivora](https://esim.feivora.com/) in Barcelona. Questions or fixes: open an issue.
