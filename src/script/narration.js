// THE SCRIPT. This file is the single source of truth for the narration.
//
// - One clip = one recorded take. Clip IDs are permanent file names: don't rename them
//   once recorded (you can add new ones, e.g. 's02-c3').
// - [[cueName]] marks where a visual cue fires: on the word that follows it.
//   Cue names must be unique across the whole script. Moving a cue never requires re-recording.
// - *word* is shown in italics in the teleprompter, as a reading hint.
// - Changing the spoken words marks that clip ⚠ stale until it is re-recorded.
//
// This is an eight-scene DEMO that shows what the template can do, including people (smooth in NIHR and Exeter,
// 8-bit sprites in HSMA). Scenes play in the order of this array, not by ID number: the closing scene keeps its
// original ID (s03) and comes last. Replace it with your own script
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
        text: `[[write]]Write the script, and [[mark]]mark where the pictures should appear. [[record]]Record each clip in your own voice. [[play]]The animation then follows what you recorded.`,
      },
      {
        id: 's02-c2',
        text: `[[terminal]]Every frame is a function of time, so the preview and the final render always match. [[brands]]And the same scene can wear any of the three brands.`,
      },
    ],
  },
  {
    id: 's04',
    title: 'People',
    clips: [
      {
        id: 's04-c1',
        text: `[[people]]Scenes can show people. [[crowd]]One person becomes a crowd, [[share]]and a crowd becomes a number: one in four.`,
      },
    ],
  },
  {
    id: 's05',
    title: 'Journey',
    clips: [
      {
        id: 's05-c1',
        text: `[[journey]]People can move along a pathway, [[queue]]wait their turn in a queue, [[home]]and make their way home.`,
      },
    ],
  },
  {
    id: 's06',
    title: 'Meeting',
    clips: [
      {
        id: 's06-c1',
        text: `[[call]]They can meet on a call, [[talk]]talk it through, [[chart]]and share what they found.`,
      },
    ],
  },
  {
    id: 's07',
    title: 'Quote',
    clips: [
      {
        id: 's07-c1',
        text: `[[quote]]A scene can be a simple slide, like a quote from someone with lived experience.`,
      },
    ],
  },
  {
    id: 's08',
    title: 'List',
    clips: [
      {
        id: 's08-c1',
        text: `[[list]]Or a short list of points, [[point2]]revealed one at a time, [[point3]]as you say them.`,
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
