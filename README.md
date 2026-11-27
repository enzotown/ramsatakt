# Ramsa i takt

Kotten klappar en ordramsa och barnet klappar med på trumman: en stavelse i taget blir ett slag på
trumman. Först lyssnar barnet medan Kotten säger ordet och **klappar ett slag per stavelse** — sedan
är det barnets tur i samma takt. Varje träffat slag ger en stjärna på dutten och konfetti; ett
missat slag säger ingenting alls, och om ingen träff fanns körs rundan en gång till. Efter sex ord
kommer festen där alla ord kan tryckas på och höras igen.

Tränar **stavelsesegmentering med kroppen** och **taktsynkronisering** — steget före *Bygg ordet*,
som sätter ihop stavelsebrickor med ögat. Här bär takten istället.

## Orden och deras slag

| ord | stavelser | slag |
| --- | --- | --- |
| katt | katt | 1 |
| mus | mus | 1 |
| kaka | ka · ka | 2 |
| kotte | kot · te | 2 |
| blomma | blom · ma | 2 |
| stjärna | stjär · na | 2 |

Sex ord → fest → "igen". Tiden styr allting: första slaget kommer 1,25 s efter rösten, sedan 0,72 s
mellan slagen och ±0,36 s får handen träffa. Någon annan/tidspress finns inte.

## Filer

- `index.html` — skal, iPad-metataggar, manifest, og-bild
- `app.js` — allt spel: canvas, WebAudio, röst, ramsa, testkrok `window.__rt`
- `kotten.js` — figuren (KOTTEN.drawAtFeet)
- `ljud/` — 14 färdiga röstfiler från Shipholm + `lines.js` (mening → fil)
- `ljud/roster.txt` — meningarna som spelas in
- `sma-ljud.js` — ett tyst pet när barnet trycker på något som inte svarar
- `sw.js` — cache-first, `kotten-ramsatakt-v1`
- `larare.html` — lärarsida (Lgr22, vad barnet tränar, spelguide) och "Bra att veta"
- `icon-180.png` / `icon-512.png` — trumma med trumpinnar (`verktyg/ikon-ramsatakt.py`)

## Testkrok

```js
__rt.state()        // screen, wi, ord, phase, hits, nastaOm, errs
__rt.start()        // starta spelet
__rt.klapp()        // ett klapp i nuvarande tajmingfönster
__rt.finish()       // tvinga fram att alla slag slagits
__rt.skip()         // hoppa vidare (ger ingen stjärna)
__rt.drawAll()      // ritar alla sex ord, returnerar felfältet
__rt.layout()       // layoutmatrisen
```

## AI

Innehållet (ord, ramsor, repliker, språket) är skrivet av AI när spelet byggdes och ligger färdigt
i `app.js`/`ljud/roster.txt`. Inget skickas till AI när barnet spelar, inget barns data lämnar
enheten och barnet kan inte få ett oväntat svar. Ingen mikrofon används.