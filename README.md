# 🔗 LinkMe — four clues, one link

A party quiz for up to 16 friends, inspired by the board game **Linkee**. Each card has four
trivia questions. Their answers share a hidden link, and the first person to buzz in with it
wins the card and a letter. First to spell **L‑I‑N‑K‑M‑E** wins.

- **218 cards across 12 categories**: Pop Culture, Memes & Internet, Gaming, Biology & Nature, Music, Film & TV, Science & Space, Geography, History, Food & Drink, Sport, Words & Wordplay. The host picks which categories to play.
- **Instant lobbies**: `?room=LINK-492` links, one-click copy, native share sheet, and a QR code for phone cameras.
- **Synchronised clue reveals and buzz-in**: the host's browser runs the game and broadcasts every reveal. Players buzz from any phone or desktop (tap the button or press **Space**).
- **Two answer modes**: *Type it* (auto-checked, typo-tolerant, host can overturn) or *Shout it* (the host judges with ✅/❌ and can hold to peek at the answer).
- **📺 TV screen mode**: the host's screen becomes the big display with a huge QR code, big clues and floating emoji reactions. Everyone else buzzes on their phones.
- **👍/👎 card ratings** stored in Cloudflare D1. A rankings page shows the best and worst cards and exports a CSV. Cards the crowd votes down are skipped automatically.
- **🛠️ Custom pack creator**: build your own cards in the browser, export/import JSON decks, and tick them in the lobby.
- **Zero cost**: static files plus two tiny Pages Functions, all on Cloudflare's free tier. No Durable Objects, no game server.

## 🌐 Live setup

| | |
|---|---|
| **Play** | https://linkme-5d3.pages.dev |
| **Pages project** | `linkme` on Cloudflare Pages (free tier) |
| **Votes database** | D1 `linkme-votes` (`7daf45ba-b575-4fb8-8439-7c6b3fbeba22`), bound as `DB` via `wrangler.toml` |
| **Redeploy** | `npm run deploy` (needs `npx wrangler login` once per machine) |

## How the multiplayer works (for free)

The **host's browser is the game server**. Players connect to it directly over **WebRTC data
channels** using [PeerJS](https://peerjs.com). PeerJS's free public broker is only used for the
initial handshake, and game traffic goes peer to peer. The host sends each player only what has
been revealed so far, so the answers aren't sitting in anyone's network tab.

- If the host refreshes, the room reopens with the same code (paused) and players reconnect automatically.
- If a player refreshes or drops, they rejoin with their score intact.
- **The host must keep their tab open**. Closing it ends the game.

## Run it locally

Needs Node 18+ and no `npm install`.

```bash
node dev-server.mjs
```

Open http://localhost:8788. The dev server also mocks the vote API in memory. To test
multiplayer on one machine, use a second browser or a private window, because tabs in the same
browser share a player profile.

## Deploy to Cloudflare Pages

### 1. Publish the site

**Option A: Git (recommended).** Push this folder to GitHub. In the Cloudflare dashboard go to
**Workers & Pages → Create → Pages → Connect to Git**, then set:
- Framework preset: **None**
- Build command: *(leave empty)*
- Build output directory: **`public`**

The `functions/` folder is picked up automatically.

**Option B: CLI.**

```bash
npx wrangler pages deploy public --project-name linkme
```

Run it from this folder so `functions/` is included.

### 2. Turn on card rankings (free D1 database)

The game works without this step. Votes are then only kept on each device, and the rankings
page says so.

1. Create the database:

   ```bash
   npx wrangler d1 create linkme-votes
   ```

2. Bind it to the Pages project: **Settings → Bindings → Add → D1 database**, set the variable name to **`DB`** and pick `linkme-votes`. Alternatively, uncomment the block in `wrangler.toml` and paste in the ID.
3. Redeploy. The `votes` table is created automatically on first use (`schema.sql` is there if you'd rather create it by hand).

Free-tier limits (100k Function requests/day, 5M D1 reads/day, 100k writes/day) are far above
what a friend group will use.

## Managing the cards

The cards live in `public/js/cards-a.js` and `public/js/cards-b.js`, one row per card:

```js
['Link', 'alt answer|another alt',
  'Question 1', 'Answer 1',
  'Question 2', 'Answer 2',
  'Question 3', 'Answer 3',
  'Question 4', 'Answer 4'],
```

- **Card IDs come from category + link text**, so editing a link resets that card's votes. Editing questions keeps them.
- To drop bad cards, open **📊 Card rankings**, sort by *Worst*, export the CSV and delete those rows.
- The alt answers make auto-judging forgiving. Players' guesses are also typo-tolerant, and the host can overturn any verdict.

### Custom pack JSON format

```json
{
  "format": "linkme-pack",
  "version": 1,
  "name": "Office in-jokes",
  "emoji": "🏢",
  "cards": [
    {
      "link": "Things that are yellow",
      "alts": ["yellow"],
      "clues": [
        { "q": "What fruit do monkeys famously love?", "a": "Banana" },
        { "q": "What is the centre of an egg called?", "a": "Yolk" },
        { "q": "Which cartoon family lives at 742 Evergreen Terrace?", "a": "The Simpsons" },
        { "q": "What do bees make?", "a": "Honey" }
      ]
    }
  ]
}
```

A bare array of cards, or the compact row format above, also imports. Custom packs are stored
in the host's browser, so only the host needs the pack. Custom cards aren't sent to the rankings
backend.

## Troubleshooting

- **"Room not found"**: check the code, and make sure the host still has the tab open.
- **A player can't connect on mobile data or strict corporate/school Wi‑Fi**: PeerJS ships free relay (TURN) servers that cover most networks, but some firewalls block WebRTC entirely. Switching to home Wi‑Fi usually fixes it. You can also add your own TURN server (Cloudflare Realtime TURN has a free allowance) in `public/js/net.js` via `new Peer(id, { config: { iceServers: [...] } })`.
- **No sound on iPhone**: tap anywhere once (browsers need a gesture), and check the silent switch.

## Project layout

```
public/            static site (Pages output dir)
  index.html
  css/style.css    the whole art style
  js/app.js        UI + routing + networking glue
  js/game.js       host-authoritative game engine
  js/net.js        PeerJS host/client wrappers, heartbeats, reconnects
  js/judge.js      forgiving answer matching
  js/cards*.js     the deck
  js/packs*.js     custom pack storage + creator UI
  js/rankings-ui.js
functions/api/     vote.js + rankings.js (Pages Functions → D1)
dev-server.mjs     local server with a mock vote API
```

LinkMe is a fan-made game inspired by Linkee and is not affiliated with Linkee or its publishers.
