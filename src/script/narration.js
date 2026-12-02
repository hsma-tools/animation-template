// THE SCRIPT. This file is the single source of truth for the narration.
//
// - One clip = one recorded take. Clip IDs are permanent file names: don't rename them
//   once recorded (you can add new ones, e.g. 's02-c3').
// - [[cueName]] marks where a visual cue fires: on the word that follows it.
//   Cue names must be unique across the whole script. Moving a cue never requires re-recording.
// - *word* is shown in italics in the teleprompter, as a reading hint.
// - Changing the spoken words marks that clip ⚠ stale until it is re-recorded.
//
// This is a three-scene DEMO that shows what the template can do. Replace it with your own script
// (and the scenes in src/scenes/), and keep TRANSCRIPT.md in step with the wording.

export const scenes = [
  {
    id: 's01',
    title: 'Title',
    clips: [
      {
        id: 's01-c1',
        text: `[[title]]This is a template for animations that follow your voice. [[logo]]It takes its look from a brand, and its timing from what you record.`,
      },
    ],
  },
  {
    id: 's02',
    title: 'How it works',
    clips: [
      {
        id: 's02-c1',
        text: `[[write]]Write the script, and mark where the pictures should appear. [[record]]Record each clip in your own voice. [[play]]The animation then follows what you recorded.`,
      },
      {
        id: 's02-c2',
        text: `[[terminal]]Every frame is a function of time, so the preview and the final render always match. [[brands]]And the same scene can wear any of the three brands.`,
      },
    ],
  },
  {
    id: 's03',
    title: 'Over to you',
    clips: [
      {
        id: 's03-c1',
        text: `[[start]]To make your own, change the script, then replace these scenes. [[end]]That's all there is to it.`,
      },
    ],
  },
];
