const intro = document.getElementById("intro");
const openButton = document.getElementById("open-invitation");
const letter = document.getElementById("letter-preview");
const mainContent = document.getElementById("main-content");
const audio = document.getElementById("myAudio");

// Time (ms) until the intro fades out: flaps + letter animations (see style.css)
const INTRO_DURATION = 3600;

let invitationOpened = false;

document.body.classList.add("no-scroll");


// OPEN THE ENVELOPE
// right flap -> left flap -> top + bottom flaps -> letter

openButton.addEventListener("click", () => {

    if (invitationOpened) return;

    invitationOpened = true;

    audio.play().catch(() => {});

    intro.classList.add("opening");

    letter.setAttribute("aria-hidden", "false");

    setTimeout(() => {

        intro.classList.add("closed");

        mainContent.classList.add("visible");

        document.body.classList.remove("no-scroll");

        observeSections();

    }, INTRO_DURATION);

});


// COUNTDOWN

const weddingDate = new Date(2027, 0, 21, 20, 0, 0).getTime();

const daysEl = document.getElementById("days");
const hoursEl = document.getElementById("hours");
const minutesEl = document.getElementById("minutes");
const secondsEl = document.getElementById("seconds");

const countdownInterval = setInterval(updateCountdown, 1000);

function updateCountdown() {

    const distance = weddingDate - Date.now();

    if (distance <= 0) {

        daysEl.textContent = "00";
        hoursEl.textContent = "00";
        minutesEl.textContent = "00";
        secondsEl.textContent = "00";

        clearInterval(countdownInterval);

        return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    daysEl.textContent = String(days).padStart(2, "0");
    hoursEl.textContent = String(hours).padStart(2, "0");
    minutesEl.textContent = String(minutes).padStart(2, "0");
    secondsEl.textContent = String(seconds).padStart(2, "0");

}

updateCountdown();


// SCROLL ANIMATIONS

function observeSections() {

    const sections = document.querySelectorAll(".reveal");

    const observer = new IntersectionObserver(
        (entries, observer) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    observer.unobserve(entry.target);

                }

            });

        },
        { threshold: 0.15 }
    );

    sections.forEach(section => observer.observe(section));

}


// GALLERY PHOTO VIEWER
// click a photo -> opens large, click again (or press Esc) -> closes

const lightbox = document.getElementById("lightbox");
const lightboxImage = lightbox.querySelector("img");

function openLightbox(photo) {

    lightboxImage.src = photo.src;
    lightboxImage.alt = photo.alt;

    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");

    document.body.classList.add("no-scroll");

}

function closeLightbox() {

    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");

    document.body.classList.remove("no-scroll");

}

document.querySelectorAll(".photo-grid img").forEach(photo => {

    photo.addEventListener("click", () => openLightbox(photo));

    photo.addEventListener("keydown", event => {

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openLightbox(photo);
        }

    });

});

lightbox.addEventListener("click", closeLightbox);

document.addEventListener("keydown", event => {

    if (event.key === "Escape" && lightbox.classList.contains("open")) {
        closeLightbox();
    }

});


// GUESTBOOK
// Messages are stored in Google Sheets through the Apps Script Web App.
const GUESTBOOK_API = "https://script.google.com/macros/s/AKfycbzSET9weJUIsJHZps0fbxFsyaaGFwxqJtHMjZWVs7hM-mFSlh6SsqdIhiZR9C9cmjgc/exec";

const guestbookForm = document.getElementById("guestbookForm");
const guestbookName = document.getElementById("guestbookName");
const guestbookMessage = document.getElementById("guestbookMessage");
const guestbookSubmit = document.getElementById("guestbookSubmit");
const guestbookStatus = document.getElementById("guestbookStatus");
const guestbookMessages = document.getElementById("guestbookMessages");
const guestbookLoading = document.getElementById("guestbookLoading");
const messageCount = document.getElementById("messageCount");

guestbookMessage.addEventListener("input", () => {
    messageCount.textContent = `${guestbookMessage.value.length} / 500`;
});

// Apps Script returns JSONP for GET requests so the published Web App can
// be read by the invitation page without a browser CORS restriction.
function loadGuestbookMessages() {
    const callbackName = `guestbookCallback_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement("script");
    const timeout = setTimeout(() => {
        cleanup();
        guestbookLoading.textContent = "Messages couldn't be loaded. Please refresh the page.";
    }, 12000);

    function cleanup() {
        clearTimeout(timeout);
        delete window[callbackName];
        script.remove();
    }

    window[callbackName] = (messages) => {
        cleanup();
        renderGuestbookMessages(Array.isArray(messages) ? messages : []);
    };

    script.onerror = () => {
        cleanup();
        guestbookLoading.textContent = "Messages couldn't be loaded. Please refresh the page.";
    };

    script.src = `${GUESTBOOK_API}?callback=${callbackName}&t=${Date.now()}`;
    document.body.appendChild(script);
}

function renderGuestbookMessages(messages) {
    guestbookMessages.replaceChildren();
    guestbookLoading.textContent = "";

    if (!messages.length) {
        guestbookLoading.textContent = "Be the first to leave a message.";
        return;
    }

    // Show newest messages first.
    messages.slice().reverse().forEach((item) => {
        const card = document.createElement("article");
        card.className = "guest-message";

        const name = document.createElement("h4");
        name.className = "guest-message-name";
        name.textContent = item.name || "Guest";

        const message = document.createElement("p");
        message.className = "guest-message-text";
        message.textContent = item.message || "";

        card.append(name, message);
        guestbookMessages.appendChild(card);
    });
}

guestbookForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = guestbookName.value.trim();
    const message = guestbookMessage.value.trim();

    guestbookStatus.textContent = "";
    guestbookStatus.classList.remove("error");

    if (name.length < 2 || !message) {
        guestbookStatus.textContent = "Please enter your name and a message.";
        guestbookStatus.classList.add("error");
        return;
    }

    guestbookSubmit.disabled = true;
    guestbookSubmit.textContent = "Sending...";

    try {
        // text/plain is a CORS-safelisted content type. The response is opaque
        // in no-cors mode, so the guestbook is refreshed after submission.
        await fetch(GUESTBOOK_API, {
            method: "POST",
            mode: "no-cors",
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify({ name, message })
        });

        guestbookForm.reset();
        messageCount.textContent = "0 / 500";
        guestbookStatus.textContent = "Thank you! Your message has been submitted.";

        // Allow Apps Script a moment to write the row before requesting the list.
        setTimeout(loadGuestbookMessages, 1200);

    } catch (error) {
        console.error("Guestbook submission failed:", error);
        guestbookStatus.textContent = "Something went wrong. Please try again.";
        guestbookStatus.classList.add("error");
    } finally {
        guestbookSubmit.disabled = false;
        guestbookSubmit.textContent = "Send Message";
    }
});

// Load existing guest messages when the page script runs.
loadGuestbookMessages();

