# Rogue Keyboards StreamElements widgets

A chat box and an alert box in the Rogue Keyboards brand, built as StreamElements custom widgets. Both use the brand's colours and Sora font (from this repo's [`tokens.json`](../../tokens.json)).

- **Chat:** navy cards with the name in amber and the message in white, newest at the bottom, with older messages fading out at the top.
  - Your own messages get an amber edge.
  - `!commands` and bots (StreamElements, Nightbot) are hidden.
  - Messages that mods delete are removed from the screen too.
- **Alerts:** a navy card with the mark. The mark spins once like a coin while the name types out behind the amber block cursor, as on the holding screens. The alert holds, the name erases, and the card leaves.
  - Covers follows, subs, resubs, gift subs, community gifts, cheers, tips and raids.
  - Alerts queue, so they never overlap.
  - There's no sound.

## Adding them in StreamElements

Do this once for each widget, in the overlay you already have:

1. In the overlay editor, click **+ (Add widget) → Static / Custom → Custom widget**.
2. Select the new widget and click **Open editor** in the left panel.
3. Paste each file into its tab, replacing what's there:
   - `widget.html` → **HTML**
   - `widget.css` → **CSS**
   - `widget.js` → **JS**
   - `fields.json` → **Fields**
4. Click **Done**, then drag and resize the widget's box where you want it.
   - The chat fills its box from the bottom up.
   - The alert sits in its box where its alignment settings say; the default is the middle.
5. Hide or remove the old built-in **Chat box** and **Alert box** widgets, and **Save** the overlay.

The settings in `fields.json` show up in the widget's left panel after pasting. They cover text size, card opacity, how many messages to show, which alerts to show, alert length, size and alignment.

## How the overlay is set up now

In the "Rogue Keyboards" overlay, set up 2026-11-29:

- **Custom widget (chat):** X 17, Y 663, 250 × 400, text size 18.
- **Custom widget 2 (alerts):** X 1180, Y 20, 720 × 220. Aligned right and top, at 80% size. Cheers and tips are off.
- **Image:** the stream logo.
- **Your stream's chat** and **AlertBox:** the old built-in widgets, hidden but not deleted.

## Testing

- Click **Emulate** in the overlay editor, or in the dashboard's activity feed, to send test follows, subs, cheers and raids. Each one appears in turn.
- Chat only shows real Twitch chat. Type in your own channel's chat to see it.

## Previewing locally

Open `preview/built/chat.html` or `preview/built/alerts.html` in a browser. They feed the widgets fake chat and every alert type. They aren't committed. Build them, and rebuild after changing a widget, with:

```sh
mise run preview
```

## If the brand colours change

The colours are typed into the `:root` block at the top of each `widget.css`, and in the mark SVG in `alerts/widget.js`. `mise run test` fails when they no longer match `tokens.json` and the mark; update them, then paste the changed files into StreamElements again.
