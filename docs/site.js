const video = document.querySelector('#overview-video');
const playToggle = document.querySelector('#play-toggle');
const fullscreen = document.querySelector('#full-screen');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let playbackPreference = null;

async function showGitHubStars() {
  const starCount = document.querySelector('#github-star-count');
  try {
    const response = await fetch('https://api.github.com/repos/bingjunluo/FrameRouter', {
      credentials: 'omit',
      cache: 'no-cache',
    });
    if (!response.ok) return;
    const { stargazers_count: count } = await response.json();
    if (!Number.isSafeInteger(count) || count < 0) return;
    starCount.textContent = new Intl.NumberFormat('en').format(count);
    starCount.hidden = false;
    starCount.closest('a').setAttribute('aria-label', `FrameRouter on GitHub, ${starCount.textContent} stars`);
  } catch {
    // The link to the repository's stargazers remains available.
  }
}

showGitHubStars();

function playOverview() {
  video.play().catch(() => {});
}

function updatePlayButton() {
  const label = video.paused ? 'Play animation' : 'Pause animation';
  playToggle.dataset.playing = String(!video.paused);
  playToggle.setAttribute('aria-label', label);
  playToggle.title = label;
}

video.controls = false;
playToggle.hidden = false;
playToggle.addEventListener('click', () => {
  playbackPreference = video.paused ? 'play' : 'pause';
  if (video.paused) playOverview();
  else video.pause();
});
video.addEventListener('play', updatePlayButton);
video.addEventListener('pause', updatePlayButton);

const openFullscreen = video.requestFullscreen
  ? () => video.requestFullscreen()
  : video.webkitEnterFullscreen
    ? () => video.webkitEnterFullscreen()
    : null;
if (openFullscreen) {
  fullscreen.hidden = false;
  fullscreen.addEventListener('click', async () => {
    try {
      await openFullscreen();
    } catch {
      video.controls = true;
    }
  });
  document.addEventListener('fullscreenchange', () => {
    video.controls = document.fullscreenElement === video;
  });
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    const inView = entry.isIntersecting && entry.intersectionRatio >= .35;
    if (document.fullscreenElement === video || video.webkitDisplayingFullscreen) return;
    if (!inView) video.pause();
    else if (playbackPreference === 'play' || (!playbackPreference && !reducedMotion.matches)) playOverview();
  }, { threshold: .35 });
  observer.observe(video);
} else if (!reducedMotion.matches) {
  playOverview();
}
reducedMotion.addEventListener('change', ({ matches }) => {
  if (matches && playbackPreference !== 'play') video.pause();
});

const recoveryChart = document.querySelector('#recovery-chart');
const ringReplay = document.querySelector('#ring-replay');
let ringObserver;

function playRecoveryRing() {
  ringObserver?.disconnect();
  recoveryChart.dataset.motion = 'ready';
  recoveryChart.getBoundingClientRect();
  recoveryChart.dataset.motion = 'playing';
}

function updateRingMotion() {
  ringReplay.hidden = reducedMotion.matches;
  if (reducedMotion.matches) {
    ringObserver?.disconnect();
    delete recoveryChart.dataset.motion;
  }
}

updateRingMotion();
if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  recoveryChart.dataset.motion = 'ready';
  ringObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) playRecoveryRing();
  }, { threshold: .35 });
  ringObserver.observe(recoveryChart);
}
ringReplay.addEventListener('click', playRecoveryRing);
reducedMotion.addEventListener('change', updateRingMotion);

const copyCitation = document.querySelector('#copy-citation');
const bibtex = document.querySelector('#bibtex');
const copyStatus = document.querySelector('#copy-status');
copyCitation.hidden = false;
copyCitation.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(bibtex.textContent);
    copyCitation.textContent = 'Copied';
    copyStatus.textContent = 'Citation copied.';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(bibtex);
    selection.removeAllRanges();
    selection.addRange(range);
    copyCitation.textContent = 'BibTeX selected';
    copyStatus.textContent = 'Citation selected. Use your keyboard to copy it.';
  }
});
