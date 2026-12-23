export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { ink: '#000', base: '#000', s1: '#000', s2: '#141414', s3: '#222', line: 'rgb(255 255 255 / .3)', line2: 'rgb(255 255 255 / .55)', fg: '#fff', dim: '#ccc', mute: '#a0a0a0', el: 'rgb(var(--a) / <alpha-value>)', el2: 'rgb(var(--a) / <alpha-value>)', vi: '#c08cff', ok: '#46d98b', warn: '#ffc24a', bad: '#ff7a72' },
    fontFamily: { sans: ['"Finger Paint"', 'system-ui', 'sans-serif'], mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'] },
    fontSize: { xs: ['13px', '18px'], sm: ['14px', '21px'], base: ['16px', '26px'] },
    maxWidth: { page: '1160px' },
  } },
  plugins: [],
};
