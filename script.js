// Mobile menu
var menuBtn = document.getElementById("menuBtn");
var nav = document.getElementById("nav");
menuBtn.addEventListener("click", function () {
  nav.classList.toggle("open");
});
nav.addEventListener("click", function (e) {
  if (e.target.tagName === "A") nav.classList.remove("open");
});

// Light / dark mode switch
document.getElementById("themeBtn").addEventListener("click", function () {
  var root = document.documentElement;
  var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});

// Contact form opens the visitor's email app.
// The email address comes from content.js (edit it in /admin).
document.getElementById("contactForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var f = this.elements;
  var to = (window.SITE_CONTENT && window.SITE_CONTENT.contact.email) || "";
  var subject = "Website enquiry - " + f.sitetype.value;
  var body =
    "Name: " + f.fullname.value + "\n" +
    "Phone: " + f.phone.value + "\n" +
    "Email: " + f.email.value + "\n" +
    "Type: " + f.sitetype.value + "\n\n" +
    f.message.value;
  window.location.href =
    "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  document.getElementById("formNote").textContent = "Thank you. Your email app should open now.";
  this.reset();
});

document.getElementById("year").textContent = new Date().getFullYear();
