# Where the method comes from

The approach comes from Hadley Wickham, in the section ["How can you avoid slop?"](https://substack.hadley.nz/i/221787545/how-can-you-avoid-slop) of his article ["What is slop?"](https://substack.hadley.nz/p/what-is-slop) (*AI for data science*, October 2026). Instead of giving the AI one broad prompt to produce the whole video, he works in stages, with a human review at each:

1. The AI reads the source material and prepares a content overview, then stops for human review.
2. Next, it plans the storyboard and presents that for human review.
3. The human chooses the visual style, rather than accepting the default AI look.
4. The human records their own voice instead of using text-to-speech. Doing so forces engagement with the material, and a browser-based recording studio, built with Claude, makes re-recording quick.

The template adapts that workflow, keeping the review points and the human voice:

1. **Script.** Written by a person, or drafted with AI help. Either way the AI stops here for review and approval.
2. **Storyboard.** The AI plans what appears on screen at each cue and sets up placeholder scenes, so the preview plays a rough version at estimated timing. It proposes two or three ways to open the video and a motion feel, for the person to choose from, so the video doesn't take the template's default look ([Openings and motion feel](../start/design#openings-and-motion-feel)). It stops again before any scene is built.
3. **Animation.** The AI builds the scenes from the approved storyboard and checks each one in every brand. There's no audio yet, so the preview runs on estimated timing.
4. **Review and tweak.** The work pauses so a person can adjust the visuals and the style.
5. **Recording.** A person records the narration in the record page, and the recording sets the timing. Hearing the words aloud often prompts changes to the script, and changes carry on while recording: a clip whose words change needs recording again, but moving a cue doesn't.

Each stage is a [Claude skill](../guide/skills) that ends by stopping for review.

## Why your own voice

Text-to-speech removes the moment where a person has to say the words and mean them. Recording forces you to engage with every sentence: awkward phrasing, a claim you aren't sure of, a word nobody would say aloud. The template makes that cheap. Re-recording one clip re-times everything after it, and nothing else needs to change.
