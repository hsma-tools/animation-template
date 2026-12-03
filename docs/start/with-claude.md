# Make a video with Claude

This guide is for you if you'd rather not write code. You describe what you want, Claude edits the project's files, and you review the result and record the narration yourself. It runs either in your web browser (a GitHub Codespace) or on your own computer.

New words are explained in [Words used here](../reference/glossary). The ones you'll meet first: a **clip** is a line or two of the script that you record in one go, a **take** is one recording of a clip, and a **cue** is a marker in the script that says "show this picture when I reach this word".

## Where to run it

| | In a Codespace | On your own computer |
|---|---|---|
| **Best if** | you've never coded, or don't want to (or aren't allowed to) install software | you're comfortable installing programs such as Node and Python. **Recommended** if you can |
| **You install** | nothing: it runs in your browser, on GitHub's computers | Node, Python, git, Chrome or Edge, and VS Code with Claude Code |
| **Rendering** | slow | much quicker |
| **Your recordings** | made and kept in the Codespace | stay on your computer until you save them to GitHub |
| **Cost** | uses your free monthly Codespace allowance | free, apart from your Claude plan |
| **The finished video** | download it before deleting the Codespace | already in the project folder |

Everything from [step 2](#_2-give-claude-the-background) on is the same either way. Both work on the same project, so you can switch later: save your work to GitHub from one, and open it on the other.

## Before you start

**Accounts.**
- A [GitHub](https://github.com/signup) account, which is free.
- A Claude account that includes Claude Code, which means a paid Claude plan or paid API credit.
- In a Codespace: GitHub gives personal accounts a free monthly allowance of Codespace time (the computer that runs the project for you). It's usually enough for a short video if you stop the Codespace when you aren't using it.

**Where your words and voice go.** Check this fits your organisation's rules before you start.
- Your notes and script are sent to Claude, so it can work on them.
- In a Codespace, your recordings are made, stored and processed on GitHub's computers in the cloud. On your own computer, they stay there until you save your work to GitHub.
- Kept recordings are saved into the project's history. They stay there even if you delete them later, so record only what you are happy to keep.
- Get the agreement of anyone whose voice you record.

**Time.** Allow a few hours for a first short video: time with Claude on the script and pictures, then recording, then the render, which is slow in a Codespace and quicker on your own computer. Setting up your own computer the first time takes ten to thirty minutes.

## 1. Open your own copy

Follow the part for where you chose to run it.

### In a Codespace

1. Go to the [template on GitHub](https://github.com/hsma-tools/animation-template).
2. Click **Use this template**, then **Open in a codespace**.
3. Wait. The first start takes several minutes while it installs everything. It's ready when the list of files on the left has filled in. The **preview** then opens in a new browser tab, playing a demo animation.
   - If the tab doesn't open (your browser may block it), click the **Ports** tab at the bottom of the window, then the globe icon beside port **5173**.

### On your own computer

1. Install the tools listed in [What you need](./on-your-computer#what-you-need): Node, Python, git, and Chrome or Edge.
2. Install [VS Code](https://code.visualstudio.com/) and its **Claude Code** extension (search for it in the Extensions panel on the left).
3. Make your copy and install the project as in [Install](./on-your-computer#install). Choose **Private** when you make the copy: your voice recordings will be saved in it.
4. In VS Code, choose **File → Open Folder** and open the project's folder.
5. Keep `npm run dev` running in a terminal, and open http://localhost:5173 in your browser. That's the **preview**, playing a demo animation.

If you prefer, run Claude Code in a terminal instead: type `claude` in the project's folder.

::: tip What you're looking at
The editor (VS Code on your computer, or the same editor running in your browser in a Codespace):
- **Left:** the project's files.
- **Middle:** whatever file is open.
- **Bottom:** the **terminal**, where commands are typed, and in a Codespace the **Ports** tab.
- **Claude** is in its own panel; if you can't see it, type `claude` in the terminal and press Enter.

Sign in to Claude with your own account the first time.
:::

![The preview playing the demo animation, with its controls below](/shots/preview.png)

The preview plays the animation as it stands. Below it you can see the words of the script, highlighted as they're spoken, and controls to play, pause and jump between scenes.

## 2. Give Claude the background

Tell Claude what the video is about. Open `BACKGROUND.md` from the file list and fill in its headings. You could paste them into the Claude panel instead, but the file is better: it stays with the project, so Claude reads it again at every stage and in every later session. Include:

- who the video is for, and what they should know or do afterwards;
- what it is called (the title shown on screen);
- how long it should be (90 seconds is a good length);
- any facts, figures or wording that must be included, and where each comes from;
- anything to leave out.

Put source documents (reports, leaflets, guidelines) in a `reference/` folder and name them in `BACKGROUND.md`. That folder is never saved to GitHub, so it can hold material that isn't yours to publish.

::: details An example BACKGROUND.md
```markdown
# Background

- **Title:** Your new ward dashboard
- **For:** ward managers who will start using the bed dashboard next month. They know
  their wards well, but most haven't used a dashboard before.
- **Afterwards they should:** know where to find it, read the three numbers at the top,
  and know who to ask when a number looks wrong.
- **Length:** about 90 seconds.
- **Tone:** friendly and practical. No statistics jargon.

## Must include
- The dashboard updates every morning at 7am, so it shows yesterday's position.
- Questions go to the analytics team's inbox, shown on screen at the end.

## Leave out
- How the forecasts are calculated: that's a separate video.

## Sources
- reference/dashboard-user-guide.pdf (screens and wording of the three numbers)
```
:::

## 3. The script

Type `/script` in the Claude panel. Claude writes a draft, splits it into clips, marks the cues, and lists every fact that needs checking. Then it **stops and waits for you**.

Read the draft in `TRANSCRIPT.md` (click it in the file list). Check the facts. Ask for changes in plain words, as many times as you like:

> Make the second sentence simpler. Drop the bit about funding. It should be about 60 seconds.

Read it aloud before you approve it. Anything awkward to say will be awkward to record.

## 4. The storyboard

Type `/storyboard`. Claude plans what appears on screen at each cue and makes a rough version, with notes where the pictures will go. Watch it in the preview tab (it reloads by itself), and ask for changes:

> In scene 3, show a map instead of a list.

## 5. The pictures

Type `/build-scenes`. Claude draws each scene and checks it in every style. Watch the preview and ask for changes:

> Make the crowd appear later. Hold the number on screen longer. The title is too small.

Claude stops after each of steps 3, 4 and 5, and only goes on when you say so.

## 6. Your look

The demo brand has a dashed box where a logo would go. To use your organisation's look, either:

- give Claude your logo, colours and fonts, and ask it to make a brand. See [Make a brand](./design#make-a-brand) for what it needs, and check you may use the fonts this way;
- or, if your organisation has a brand pack for this template, ask whoever manages it for access. See [Brands and the brand pack](../guide/brands).

## 7. Record

Click **● Record** on the preview, or add `/record.html` to the preview's address.

![The record page, with the list of clips, the teleprompter and the recording buttons](/shots/record.png)

1. Click **Enable microphone** and allow it when the browser asks. Pick the right microphone from the list.
2. Tick **Only clips needing recording**.
3. For each clip: press **R**, read the words from the teleprompter after the countdown, and press **R** again to stop. Press **Space** to listen, and **K** to keep it. If it went wrong, press **Backspace** to try again straight away.
4. Press **P** to hear the take with the animation around it.

The animation re-times itself around what you said. If a line is awkward to say, press **E** to change the wording there and then. The [recording guide](../guide/recording) has the details and tips for a good sound.

## 8. Make the video

First, ask Claude:

> Credit the AI use.

It looks at how the video was made and asks you how much you did at each step: the script, the pictures, the voice. Then it writes a one-line "AI use" credit for the end of the video, from wording you choose. See [Credits](../guide/sharing#credits).

Then ask:

> Render the video.

It makes an `.mp4` (the video) and an `.srt` (the subtitles) in the `out/` folder. This is slow in a Codespace, so leave it running and come back; it's much quicker on your own computer. A single scene is much quicker, if you only want to check one.

The subtitles are a separate file, not part of the picture. Some places (YouTube, LinkedIn) let you upload the `.srt` alongside the video. For places that don't, ask for **a version with the captions in the picture**. For TikTok, Reels or Shorts, ask for a [vertical version](../guide/vertical).

## 9. Get the video files

**On your own computer,** they're already there, in the `out/` folder inside the project's folder.

**In a Codespace,** download them: in the file list, open the `out/` folder, right-click the `.mp4` and choose **Download**. Do the same for the `.srt`.

::: warning
The `out/` folder is **not** saved with your project. In a Codespace, download the video before you delete the Codespace, or render it again later.
:::

## 10. Add the credits

Wherever you post the video, paste its credits into the post or description too. The video's closing scene shows them, but many people won't watch to the end.

- **AI use:** the line Claude wrote in step 8. `npm run status` shows it.
- **Music:** the sample music needs a credit wherever the video appears:

> "Spark Of Inspiration" by Shane Ivers (https://www.silvermansound.com), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Edited and mixed under the narration.

If you'd rather not credit any music, ask Claude to use a track that needs no credit, or no music. See [Music](../guide/music).

Then share the video wherever you usually would. [Making a web page for it](../guide/sharing#a-web-page-for-the-video) is optional and more technical.

## Save your work

Do this at the end of every session, and always after recording. Until you do, your work exists only in the Codespace or on your computer. GitHub deletes Codespaces left unused for 30 days (unless your settings say otherwise).

Ask Claude:

> Save my work to a private GitHub repository.

Or do it yourself: click the **Source Control** icon on the left (three dots joined by lines), type a short note such as "Recorded scene 2", click **Commit**, then **Publish Branch** and choose **private**. (On your own computer, your copy is already on GitHub, so the button after **Commit** is **Sync Changes**.)

Check that the repository says **Private** on GitHub. It holds your voice recordings.

::: warning Music you added isn't saved
The sample track is saved with your project, but a music file you added yourself is not, because most music licences forbid sharing the file. Keep your own copy of it. [More in Music](../guide/music#adding-a-track).
:::

In a Codespace, when you've finished, stop the Codespace (on [github.com/codespaces](https://github.com/codespaces), click **…** then **Stop codespace**) so it doesn't use up your allowance. Delete it only once your work is saved and the video downloaded.

## Good things to say to Claude

- "What does the preview show at the moment, and what's left to do?"
- "Which clips still need recording?"
- "Change the wording of the line about waiting lists, without making other recordings out of date."
- "Make scene 4 calmer: fewer things moving."
- "Use our brand: here are the colours and the logo."
- "Make a vertical version for Instagram."
- "Render just scene 3 so I can see it."

## If something goes wrong

| What happens | What to do |
|---|---|
| The preview tab didn't open | In a Codespace, click **Ports** at the bottom, then the globe beside port 5173. If there's nothing there, type `npm run dev` in the terminal and press Enter. On your own computer, run `npm run dev` and open http://localhost:5173 |
| The preview stopped working | In the terminal, press **Ctrl+C**, then type `npm run dev` and press Enter |
| The record page hears nothing | Allow the microphone in the browser (the icon at the left of the address bar), and pick the right one in the list |
| A clip shows **⚠ stale** | Its words changed after you recorded it. Record it again, or ask Claude to put the old words back |
| Claude isn't there | Type `claude` in the terminal and press Enter |
| The Codespace has stopped | Open it again from [github.com/codespaces](https://github.com/codespaces). Your files are still there |

More in [Troubleshooting](../reference/troubleshooting).
