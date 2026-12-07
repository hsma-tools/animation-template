// The default VitePress theme, with tabbed sections (vitepress-plugin-tabs), the home page's vertical demo video, a
// note under its buttons, and the styles in custom.css. The video is docs/public/media/demo-vertical.mp4:
// `npm run docs:shots -- --video` remakes it.
import { defineComponent, h, onMounted, ref } from 'vue';
import { withBase } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import { enhanceAppWithTabs } from 'vitepress-plugin-tabs/client';
import './custom.css';

// The demo video. It plays muted on a loop by itself. Browsers only allow that for a video that is muted as an
// attribute, and a video Vue creates in the browser (on arriving from another page, or under npm run docs) is muted as
// a property only. So once it is on the page, mute it both ways and start it. If the browser still refuses (some
// block all autoplay), the poster and the play button remain.
const HeroVideo = defineComponent(() => {
  const video = ref(null);
  onMounted(() => {
    const v = video.value;
    v.muted = true;
    v.setAttribute('muted', '');
    v.play()?.catch(() => {});
  });
  return () =>
    h('video', {
      ref: video,
      src: withBase('/media/demo-vertical.mp4'),
      poster: withBase('/media/demo-vertical.jpg'),
      autoplay: true,
      muted: true,
      loop: true,
      playsinline: true,
      controls: true,
      preload: 'auto',
      'aria-label': 'The demo animation as a finished vertical video, with captions drawn into the picture',
    });
});

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    enhanceAppWithTabs(app);
  },
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'home-hero-actions-after': () =>
        h('p', { class: 'hero-note' }, [
          h('strong', 'Try it in your browser'),
          ' needs a GitHub account (',
          h('a', { href: 'https://github.com/signup' }, 'free to sign up'),
          '). To make a video with Claude you also need a Claude plan that includes Claude Code.',
        ]),
      'home-hero-image': () =>
        h('figure', { class: 'hero-video' }, [
          h(HeroVideo),
          h('figcaption', 'A finished vertical video: the demo, rendered at 9:16. It has no voice yet, so it runs at estimated timing, with the captions drawn in.'),
        ]),
    }),
};
