/* ════════════════════════════════════════
   ProspectMap — main.js (landing page)
════════════════════════════════════════ */
"use strict";

document.addEventListener("DOMContentLoaded", function () {

  // ── MENU HAMBURGER ──
  const hamburger = document.getElementById("hamburgerBtn");
  const navLinks  = document.getElementById("navLinks");
  let menuOpen = false;

  function openMenu() {
    menuOpen = true;
    navLinks.classList.add("active");
    hamburger.querySelector("i").className = "fas fa-times";
    document.body.style.overflow = "hidden";
  }

  function closeMenu() {
    menuOpen = false;
    navLinks.classList.remove("active");
    hamburger.querySelector("i").className = "fas fa-bars";
    document.body.style.overflow = "";
  }

  function toggleMenu() {
    menuOpen ? closeMenu() : openMenu();
  }

  if (hamburger && navLinks) {
    hamburger.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleMenu();
    });

    // Fermer en cliquant sur n'importe quel lien du menu
    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });

    // Fermer en cliquant en dehors du menu
    document.addEventListener("click", function (e) {
      if (menuOpen && !navLinks.contains(e.target) && !hamburger.contains(e.target)) {
        closeMenu();
      }
    });

    // Fermer avec la touche Échap
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuOpen) closeMenu();
    });
  }

  // ── Navbar scroll shadow ──
  const navbar = document.getElementById("navbar");
  if (navbar) {
    window.addEventListener("scroll", function () {
      navbar.classList.toggle("scrolled", window.scrollY > 20);
    });
  }

  // ── Smooth scroll pour les liens internes ──
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      const targetId = this.getAttribute("href");
      if (targetId === "#") return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // ── Animations au scroll (IntersectionObserver) ──
  const animatedEls = document.querySelectorAll(
    ".feature-card, .step-item, .about-card, .testimonial-card, .powered-item"
  );

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  animatedEls.forEach(function (el) {
    // Déjà dans le viewport au chargement
    if (el.getBoundingClientRect().top < window.innerHeight - 100) {
      el.classList.add("visible");
    } else {
      observer.observe(el);
    }
  });

});
