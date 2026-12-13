# UmNom

**Practice speaking while a fluffy pixel blob eats your filler words.**

UmNom gives you a random topic and a timer, then watches (and listens) while you talk. Every filler word feeds the blob. Slouch and it droops. Say too many ums and it swallows the whole screen, and you get a 10 second break to breathe before carrying on. At the end, an AI coach reads what you said and tells you how well you stayed on topic.



## How it works

1. Pick a length, from 10 seconds up to 3 minutes. There are quick picks, or you can dial it in on the wheel.
2. You get a random topic and a 5 second countdown. Sit up straight during it, because that sets your baseline posture.
3. Talk. The blob reacts as you go:
   - filler words like "um", "uh", "you know" and "basically" make it grow
   - slouching makes it droop and turn blue
   - if it covers the screen, everything pauses for a breathing break
4. When time's up, the curtains close while your score is calculated, then open on your results.

## Scoring

The score is one number, worked out once the AI feedback is back, so it never changes on screen.

- **60% content:** how well you stayed on topic, rated out of 10 by the AI coach
- **40% delivery:** filler words, time spent slouching, and how many times the blob swallowed the screen, adjusted for how much you actually spoke

If the AI can't be reached, you'll get a delivery-only score and it says so.

## Built with

- Plain HTML, CSS and JavaScript. No framework and no build step.
- **Web Speech API** for live speech recognition
- **MediaPipe Pose** for posture detection, running in the browser
- **NVIDIA Nemotron 3 Nano Omni** for the written feedback
- **Cloudflare Pages + a Pages Function** for hosting and for keeping the API key off the browser
- The blob is drawn pixel by pixel on a canvas

## Running it locally

You'll need Node.js and an API key for the feedback model.

1. Clone this repo.
2. Create a file called `.dev.vars` in the project folder:
   ```
   NVIDIA_API_KEY=your-key-here
   ```
3. Start it:
   ```
   node dev-server.js
   ```
4. Open the localhost link in **Chrome or Edge**.

The camera and microphone only work on `localhost` or `https`, so opening `index.html` by double-clicking won't work.

## Deploying

I host it on Cloudflare Pages (free). Connect the repo, leave the build command empty, and set the output directory to `/`. Then add `NVIDIA_API_KEY` as a secret under Settings > Environment variables.

The proxy in `functions/api/feedback.js` picks the provider from your key (`sk-or-` keys use OpenRouter, anything else uses NVIDIA). You can override this with the optional `API_URL` and `MODEL` variables if you want to swap providers.

## Project structure

```
UmNom/
├── index.html
├── css/style.css
├── js/
│   ├── main.js       game flow, timer, scoring, results
│   ├── scene.js      hero effects, scroll story, curtains, footer blob
│   ├── monster.js    the blob renderer
│   ├── speech.js     microphone and filler word detection
│   ├── posture.js    webcam and slouch detection
│   ├── topics.js     the topic list
│   └── ai.js         calls the feedback endpoint
├── functions/api/feedback.js   serverless proxy that holds the key
└── images/hero.jpg
```

## Privacy

- Your **video never leaves your browser**. Posture detection runs locally.
- Speech recognition is done by your browser's built-in service. In Chrome, that means the audio is processed by Google.
- Only the **text transcript** of your talk is sent to the AI for feedback. Nothing is stored.

## Known limits

- Works best in Chrome and Edge. Firefox is unreliable for speech recognition.
- Chrome often leaves "um" and "uh" out of its transcript, so those get undercounted.
- The word "like" is tricky, because "I like pizza" isn't a filler. I added some rules to tell them apart, but it isn't perfect.
- Posture detection needs both shoulders in view of the camera.
- The free AI model can sometimes be slow.

## Credits

Built by Sricharani V. The hero illustration is AI-generated.

If you try it, I'd love to hear how many times the blob swallowed your screen !!!