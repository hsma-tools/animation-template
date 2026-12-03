---
layout: home

hero:
  name: Animation template
  text: Explainer videos timed by your own voice
  tagline: Write a script, record it in your own voice, and the animation follows. Re-record a line and everything after it moves to fit. The same scenes work in any brand, as a widescreen 16:9 video, a vertical 9:16 one for social media, or both.
  actions:
    - theme: brand
      text: Choose where to start
      link: /start/
    - theme: alt
      text: Try it in your browser
      link: https://codespaces.new/hsma-tools/animation-template?quickstart=1
    - theme: alt
      text: View on GitHub
      link: https://github.com/hsma-tools/animation-template

features:
  - title: I don't write code
    details: Make a video by describing what you want to Claude, then record it yourself. Runs in your browser with nothing to install, or on your own computer.
    link: /start/with-claude
    linkText: Make a video with Claude
  - title: I can program, but not in Node
    details: Start with the Claude guide, usually the quickest way to work. Then set it up on your own computer, see how the timing works, and write a scene by hand.
    link: /start/on-your-computer
    linkText: Set up and write a scene
  - title: I design how things look
    details: Make a brand of your own, bring in your illustrations, and see how far the motion can go.
    link: /start/design
    linkText: Make it look like yours
---

## While you work on it

This is the **preview**, the page you work in, not the finished video. It plays the animation as it stands, and every change shows straight away:
- **Brands, switched live.** As the demo plays, the brand changes between Paper and Slate from the menu below the picture (or the **B** key). Every scene redraws in the new look without stopping, because scenes only ask for "a card" or "the accent colour", never a fixed one.
- **Backgrounds, switched live.** The background mode changes the same way (**G**), and each scene picks its colour by what it shows.
- **Your words, in time.** Under the picture, the line being spoken is shown with each word lit up as it's said. Once you record, the pictures move to the words you mark.

![The preview playing the demo animation. Partway through, the brand switches live between Paper (cream, with a dark wordmark) and Slate (dark slate), and the background mode changes so scenes land on plum and rust. Below the picture, the script's words light up as they are spoken.](https://github.com/user-attachments/assets/83605e88-8044-4679-8471-dec5a7ca2169)

The way of working comes from **Hadley Wickham**'s article ["What is slop?"](https://substack.hadley.nz/p/what-is-slop): the AI works in stages, a person reviews each one, and a person records the voice. [How the template uses it](./explain/method) · [All credits](./credits)
{.home-credit}
