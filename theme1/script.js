// Navbar background on scroll
const navbar = document.getElementById("navbar");
const onScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll);
onScroll();

// Mobile menu
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
menuToggle.addEventListener("click", () => {
  navLinks.classList.toggle("open");
  menuToggle.classList.toggle("active");
});
navLinks.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.classList.remove("active");
  })
);

// Reveal on scroll
const revealEls = document.querySelectorAll(
  ".card, .why-box, .work-card, .step, .team-card, .section-head, .why-text, .contact-info, .contact-form"
);
revealEls.forEach((el) => el.classList.add("reveal"));
const observer = new IntersectionObserver(
  (entries) =>
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    }),
  { threshold: 0.15 }
);
revealEls.forEach((el) => observer.observe(el));

// Contact form: opens the user's email app with the message filled in.
// Change this email to your real Gadur email.
const GADUR_EMAIL = "info@gadur.com";
document.getElementById("contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const f = form.elements;
  const subject = `Website enquiry: ${f.type.value}`;
  const body =
    `Name: ${f.name.value}\nPhone: ${f.phone.value}\nWebsite Type: ${f.type.value}\n\n${f.message.value}`;
  window.location.href =
    `mailto:${GADUR_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  document.getElementById("formNote").textContent = "Thank you! Your email app is opening to send the message.";
  form.reset();
});

// Footer year
document.getElementById("year").textContent = new Date().getFullYear();
