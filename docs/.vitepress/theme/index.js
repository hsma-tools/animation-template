// The default VitePress theme, with the home page's vertical demo video, a note under its buttons, and the styles
// in custom.css. The video is docs/public/media/demo-vertical.mp4: `npm run docs:shots -- --video` remakes it.
import { h } from 'vue';
import { withBase } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import './custom.css';

export default {
  extends: DefaultTheme,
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
          h('video', {
            src: withBase('/media/demo-vertical.mp4'),
            poster: withBase('/media/demo-vertical.jpg'),
            autoplay: true,
            muted: true,
            loop: true,
            playsinline: true,
            controls: true,
            preload: 'metadata',
            'aria-label': 'The demo animation as a finished vertical video, with captions drawn into the picture',
          }),
          h('figcaption', 'A finished vertical video: the demo, rendered at 9:16. It has no voice yet, so it runs at estimated timing, with the captions drawn in.'),
        ]),
    }),
};
