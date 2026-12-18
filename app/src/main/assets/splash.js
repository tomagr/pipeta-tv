// Splash: the face grows to fill the screen, then fades to white, with the intro sound.
// Plays when Pipeta TV opens from its icon and when the challenge opens because the free TV time ran out.
// The photo and the sound live in brand/, which is kept out of git; without the photo there is no splash.
function playSplash() {
  const img = new Image();
  img.onload = () => {
    document.querySelectorAll('#splash').forEach((e) => e.remove());
    const el = document.createElement('div');
    el.id = 'splash';
    el.innerHTML = '<div class="face"></div>';
    el.firstChild.style.backgroundImage = 'url(brand/splash.jpg)';
    document.body.appendChild(el);
    new Audio('brand/splash.mp3').play().catch(() => {});
    setTimeout(() => el.classList.add('done'), 2150);
    setTimeout(() => el.remove(), 2650);
  };
  img.src = 'brand/splash.jpg';
}
const SPLASH_MS = 2650;
if (document.currentScript && document.currentScript.hasAttribute('data-auto')) playSplash();
