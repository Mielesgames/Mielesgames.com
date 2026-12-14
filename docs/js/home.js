// Sans sits or stands, and changes when you click him
const sans = document.querySelector('.sans');

sans.addEventListener('click', () => {
  const isStanding = sans.ariaPressed === 'true';
  sans.ariaPressed = isStanding ? 'false' : 'true';
});
