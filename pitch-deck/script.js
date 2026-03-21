document.addEventListener('DOMContentLoaded', () => {
  const slides = document.querySelectorAll('.slide');
  const counter = document.getElementById('slide-counter');
  let currentSlide = 0;

  function updateCounter() {
    if (counter) counter.textContent = `${currentSlide + 1} / ${slides.length}`;
  }

  function goToSlide(index) {
    if (index < 0 || index >= slides.length) return;
    currentSlide = index;
    slides[currentSlide].scrollIntoView({ behavior: 'smooth' });
    updateCounter();
  }

  function nextSlide() { goToSlide(currentSlide + 1); }
  function prevSlide() { goToSlide(currentSlide - 1); }

  document.getElementById('prev-btn')?.addEventListener('click', prevSlide);
  document.getElementById('next-btn')?.addEventListener('click', nextSlide);
  document.getElementById('export-btn')?.addEventListener('click', () => window.print());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); nextSlide(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); prevSlide(); }
  });

  // Intersection observer to track current slide
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const idx = Array.from(slides).indexOf(entry.target);
        if (idx >= 0) { currentSlide = idx; updateCounter(); }
      }
    });
  }, { threshold: 0.5 });

  slides.forEach(s => observer.observe(s));
  updateCounter();
});
