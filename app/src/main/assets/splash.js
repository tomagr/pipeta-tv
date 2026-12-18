// Splash: the logo grows to fill the screen, then fades to white.
// Plays when Pipeta TV opens from its icon and when the challenge opens because the free TV time ran out.
// Your own photo (brand/splash.jpg) and sound (brand/splash.mp3) replace the default logo and silence;
// brand/ is kept out of git.
function playSplash() {
  const img = new Image();
  let src = 'brand/splash.jpg';
  img.onerror = () => { if (src !== 'logo.svg') { src = 'logo.svg'; img.src = src; } };
  img.onload = () => {
    document.querySelectorAll('#splash').forEach((e) => e.remove());
    const el = document.createElement('div');
    el.id = 'splash';
    el.innerHTML = '<div class="face"></div>';
    el.firstChild.style.backgroundImage = `url(${src})`;
    document.body.appendChild(el);
    if (src !== 'logo.svg') new Audio('brand/splash.mp3').play().catch(() => {});
    setTimeout(() => el.classList.add('done'), 2150);
    setTimeout(() => el.remove(), 2650);
  };
  img.src = src;
}
const SPLASH_MS = 2650;
if (document.currentScript && document.currentScript.hasAttribute('data-auto')) playSplash();
