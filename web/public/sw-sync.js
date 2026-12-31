self.addEventListener('sync', event => {
  if (event.tag === 'noteor-update-check') {
    event.waitUntil(self.registration.update());
  }
});
