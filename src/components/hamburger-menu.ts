/**
 * Hamburger menu toggle — opens/closes the mobile navigation panel.
 *
 * Task 2.2 (verification: menu opens/closes with keyboard and mouse).
 */

document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.getElementById('hamburger-btn');
  const mobileNav = document.getElementById('mobile-nav');

  if (!hamburger || !mobileNav) {
    return;
  }

  /**
   * Toggle the mobile nav panel.
   */
  const toggle = (): void => {
    const isOpen = hamburger.getAttribute('aria-expanded') === 'true';
    hamburger.setAttribute('aria-expanded', String(!isOpen));
    hamburger.setAttribute('aria-label', isOpen ? 'Abrir menu' : 'Fechar menu');
    mobileNav.classList.toggle('open', !isOpen);
  };

  /**
   * Close the mobile nav panel.
   */
  const close = (): void => {
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', 'Abrir menu');
    mobileNav.classList.remove('open');
  };

  hamburger.addEventListener('click', toggle);

  // Close when a nav link is clicked (mobile)
  mobileNav.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).tagName === 'A') {
      close();
    }
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileNav.classList.contains('open')) {
      close();
      hamburger.focus();
    }
  });
});
