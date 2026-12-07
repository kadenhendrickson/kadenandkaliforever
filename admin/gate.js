/* =========================================================
   Guest gate (client-side, intentionally light)

   Visitors type their name. The Apps Script checks it against the
   "Guests" tab of the spreadsheet and answers yes or no, so the guest
   list never lives in this public repo. Anyone who guesses an
   invitee's name gets in; this keeps out strangers, not adversaries.

   The site markup sits inside <template id="site">, which browsers
   never render, so nothing is on screen until a name is recognized.
   On unlock the template is stamped into the page and app.js loads.

   On localhost the gate unlocks immediately. Add ?gate to the URL to
   force it on locally for testing.
   ========================================================= */
(() => {
  const CONFIG = window.KK_CONFIG;
  const APP_SCRIPT = "/app.js?v=20261206a";
  const UNLOCK_KEY = "kk-preview-unlocked";

  const gate = document.getElementById("gate");
  const form = document.getElementById("gate-form");
  const input = document.getElementById("gate-name");
  const button = document.getElementById("gate-submit");
  const status = document.getElementById("gate-status");
  const loading = document.getElementById("gate-loading");
  const loadingText = document.getElementById("gate-loading-text");
  const template = document.getElementById("site");

  /* ---------- Loading state: a pulsing sun and a few playful lines ---------- */
  const LOADING_LINES = [
    "Checking the guest list…",
    "Checking it twice…",
    "Dusting off the good china…",
    "Saving you a seat…",
    "Telling the band you’re here…",
  ];
  let loadingTimer = null;

  function startLoading() {
    status.textContent = "";
    status.className = "form-status";
    status.hidden = true;
    button.hidden = true;
    loading.hidden = false;
    let i = 0;
    loadingText.textContent = LOADING_LINES[0];
    loadingText.classList.add("is-in");
    loadingTimer = setInterval(() => {
      i = (i + 1) % LOADING_LINES.length;
      loadingText.classList.remove("is-in");
      setTimeout(() => {
        loadingText.textContent = LOADING_LINES[i];
        loadingText.classList.add("is-in");
      }, 250);
    }, 1600);
  }

  function stopLoading() {
    clearInterval(loadingTimer);
    loadingTimer = null;
    loading.hidden = true;
    status.hidden = false;
    button.hidden = false;
  }

  /* ---------- Welcome card shown once after a successful check ---------- */
  const WELCOMED_KEY = "kk-welcomed";

  function firstName(full) {
    return String(full || "").trim().split(/\s+/)[0] || "friend";
  }

  function showWelcome(guest) {
    if (sessionStorage.getItem(WELCOMED_KEY) === "1") return;
    sessionStorage.setItem(WELCOMED_KEY, "1");

    const name = firstName(guest.name);
    const others = Array.isArray(guest.partyMembers) && guest.partyMembers.length > 1;

    const wrap = document.createElement("div");
    wrap.className = "welcome";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "welcome-title");
    wrap.innerHTML = `
      <div class="welcome-backdrop"></div>
      <div class="welcome-card">
        <p class="caps label">Kaden <span class="brand-and">and</span> Kali</p>
        <h2 id="welcome-title" class="display">Hi, ${name}.</h2>
        <p class="welcome-text">
          We love you, and we are so excited for you${others ? " and yours" : ""} to join us
          in the mountains next August. Thank you for being part of our story.
        </p>
        <p class="welcome-sun"><svg class="sun-mark" viewBox="0.5 2.2 136.1 136.1" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
                                 <path fill="currentColor" d="M72.9,2.4L71.9,3.4 71.4,4.9 71.2,6.6 71.2,8.3 70.8,9.9 70.2,11.4 69.5,12.8 68.6,14.2 67.7,15.6 66.8,17 65.9,18.3 65,19.7 64.2,21.1 63.5,22.6 63,24.1 62.5,25.7 62.2,27.4 61.9,29 61.1,30.4 59.9,31.2 58.3,31 56.8,30.2 55.6,29.1 54.6,27.8 53.9,26.3 53.3,24.8 52.7,23.3 52.2,21.7 51.7,20.1 51.1,18.6 50.4,17.1 49.5,15.8 48.4,14.6 47.2,13.6 45.9,12.6 44.5,11.6 43.1,10.7 41.7,9.9 40.1,9.3 38.5,9.3 37.7,10 38.1,11.2 39.1,12.7 40.2,14.3 40.9,15.9 41.3,17.4 41.4,18.9 41.3,20.4 41.1,22 40.8,23.6 40.5,25.2 40.1,26.9 39.9,28.5 39.8,30.2 39.9,31.8 40.3,33.4 40.9,34.9 41.6,36.5 42.3,38 42.6,39.5 42.5,40.9 41.8,41.9 40.5,42.2 38.6,41.8 36.8,41 35.4,40.2 34.2,39.3 33.1,38.3 31.8,37.3 30.5,36.2 29.1,35.2 27.7,34.3 26.3,33.5 24.9,32.8 23.4,32.2 21.8,31.7 20.3,31.4 18.7,31.1 17,31 15.3,30.9 13.6,31.1 12.1,31.6 11.1,32.7 11.3,34 12.3,35.3 13.7,36.4 15,37.4 16.2,38.4 17.4,39.6 18.4,40.8 19.4,42.1 20.2,43.5 21.1,44.9 21.9,46.3 22.7,47.8 23.4,49.2 24.2,50.7 25.1,52 26.1,53.2 27.3,54.3 28.8,55.1 30.5,55.8 32,56.5 33.1,57.5 33.5,58.8 32.7,59.8 31,60.4 29.3,60.9 27.7,61.3 26.2,61.6 24.6,61.7 23,61.6 21.4,61.4 19.7,61.1 18.1,60.8 16.4,60.5 14.8,60.2 13.2,60.2 11.7,60.3 10.2,60.6 8.7,61.2 7.2,62 5.7,63.1 4.4,64.4 3.5,65.7 3.2,66.9 3.9,68 5.2,68.5 6.9,68.4 8.7,68.3 10.3,68.6 11.8,69.2 13.2,70 14.5,71 15.7,72 17,73.1 18.3,74.2 19.6,75.2 20.9,76.1 22.2,77 23.7,77.7 25.2,78.2 26.8,78.5 28.5,78.6 30.2,78.8 31.8,79.1 33.3,79.8 34.4,80.9 34.5,82.4 33.8,83.9 32.7,85 31.3,85.7 29.6,86.1 28,86.3 26.3,86.5 24.7,86.7 23.1,87 21.5,87.5 20,88.1 18.6,88.8 17.2,89.7 16,90.7 14.9,91.9 13.8,93.1 13,94.5 12.3,96 11.7,97.5 11.4,99.2 11.2,100.9 11.3,102.7 11.8,104 12.8,104.1 14.2,103.4 15.4,102.3 16.7,101.2 18,100.2 19.4,99.4 20.9,99 22.5,98.9 24.2,99 25.9,99 27.6,99.1 29.2,99.1 30.9,99.1 32.5,99 34.1,98.8 35.6,98.6 37.2,98.2 38.7,97.8 40.2,97.2 42,96.4 43.6,95.9 44.7,96.4 45.2,97.7 45.2,99.4 44.6,100.9 43.6,102.2 42.3,103.2 40.9,104.2 39.6,105.2 38.4,106.3 37.2,107.4 36.2,108.6 35.2,109.9 34.2,111.2 33.4,112.6 32.6,114 32,115.5 31.6,117.1 31.5,118.8 31.6,120.5 32.1,122.1 32.9,123.6 34,124.8 35.2,125.5 36.3,125.6 37.3,124.7 38.2,123.4 39.1,121.9 40.3,120.6 41.5,119.6 43,118.8 44.5,118.2 46.1,117.8 47.8,117.4 49.4,117 50.9,116.5 52.3,115.9 53.7,115.1 54.9,114.1 56,112.9 57.1,111.6 58.3,110.1 59.4,108.6 60.5,107.3 61.7,106.7 62.8,106.8 63.9,107.7 64.7,109.1 65,110.7 65,112.3 64.6,113.9 64.1,115.5 63.7,117.2 63.4,118.8 63.2,120.5 63.1,122.1 63.2,123.7 63.3,125.3 63.6,126.8 63.9,128.4 64.4,129.9 65,131.5 65.7,133 66.5,134.5 67.4,136 68.3,137.3 69.5,138.3 70.6,138.2 71,136.8 70.6,135.2 70,133.5 69.7,131.8 69.7,130.2 69.9,128.7 70.4,127.2 71.1,125.8 72,124.4 72.9,123.1 74,121.8 75.1,120.6 76.2,119.3 77.2,118 78.1,116.6 78.9,115.2 79.6,113.8 80,112.2 80.5,110.6 81.1,109 82.2,107.9 83.5,108.1 84.7,109.2 85.7,110.5 86.5,111.9 87.2,113.4 87.8,114.9 88.4,116.5 89,118 89.7,119.5 90.5,120.8 91.4,122.1 92.5,123.3 93.8,124.3 95.1,125.2 96.6,126.1 98.1,126.9 99.6,127.6 101.1,128.3 102.6,129 104,129.6 104.8,129.6 104.6,128.4 104,126.5 103.3,124.8 102.8,123.3 102.5,121.8 102.2,120.3 102,118.7 102,117 101.9,115.4 101.9,113.7 102,112.1 102,110.4 102.1,108.8 102,107.2 101.9,105.6 101.7,104 101.2,102.4 100.6,100.8 100.2,99.1 100.6,97.7 101.5,96.9 102.9,96.9 104.5,97.6 106,98.5 107.5,99.5 108.8,100.6 110,101.6 111.3,102.5 112.6,103.3 114.1,104 115.6,104.4 117.2,104.8 118.9,105 120.6,105.2 122.2,105.1 123.8,104.9 125.4,104.4 126.2,103.5 125.5,102.3 124.3,101.2 122.9,100.2 121.5,99.1 120.4,98 119.7,96.6 119.2,95.1 119,93.5 118.7,91.8 118.3,90.2 117.8,88.6 117.1,87.2 116.2,85.8 115.2,84.6 114.1,83.5 112.8,82.5 111.4,81.6 109.8,80.9 108.2,80.2 107.2,79.1 107.2,77.6 108,76.7 109.5,76.2 111.2,76.1 113,76.2 114.7,76.3 116.3,76.4 117.8,76.6 119.4,76.7 121,76.9 122.6,77.1 124.3,77.2 126,77.1 127.6,76.9 129.2,76.4 130.7,75.7 132.1,74.7 133.3,73.5 133.9,72.2 133.9,71.1 133.1,70.2 131.6,69.5 129.9,68.9 128.2,68.2 126.6,67.4 125.2,66.6 123.9,65.7 122.6,64.8 121.3,63.9 120,63 118.7,62.2 117.2,61.5 115.6,61 113.9,60.6 112.2,60.3 110.7,60 109.2,59.4 108.3,58.3 108.6,56.7 109.5,55.3 110.7,54.2 112,53.4 113.5,52.8 115.1,52.3 116.7,51.9 118.3,51.5 119.9,51 121.4,50.3 122.8,49.5 124,48.6 125.2,47.5 126.4,46.3 127.4,45.1 128.4,43.7 129.2,42.2 129.8,40.7 130.1,39 129.7,37.9 128.2,37.8 126.7,38.4 125.2,39.2 123.8,40.1 122.3,41 120.8,41.5 119.2,41.7 117.6,41.6 116,41.4 114.3,41 112.7,40.7 111.1,40.4 109.5,40.1 108,40.1 106.5,40.2 104.9,40.6 103.3,41.1 101.5,41.8 99.8,42.4 98.4,42.7 97.5,42.3 97.2,41.2 97.4,39.6 98,37.9 98.8,36.2 99.7,34.8 100.6,33.5 101.6,32.2 102.7,31 103.6,29.8 104.5,28.4 105.4,27 106.2,25.6 106.8,24.1 107.4,22.5 107.8,21 108,19.4 108.2,17.7 108.1,16.1 107.8,14.5 107.2,12.9 106.4,11.4 105.3,10.4 104.1,10.9 103.3,12.2 102.8,13.8 102.5,15.5 102,17.1 101.1,18.4 99.8,19.4 98.4,20.1 96.8,20.6 95.2,21 93.6,21.3 92,21.5 90.4,21.9 88.9,22.5 87.5,23.3 86.2,24.2 85,25.4 83.9,26.8 82.9,28.1 81.7,29 80.4,28.8 79.6,27.3 79.5,25.7 79.7,24.1 80,22.5 80.3,20.8 80.5,19.2 80.8,17.5 80.9,15.9 81,14.3 80.9,12.7 80.7,11.1 80.3,9.6 79.7,8.2 79,6.7 77.9,5.2 76.7,3.8 75.3,2.8 74,2.2Z" />
                               </svg></p>
        <button type="button" class="button button-ink" id="welcome-close">Can’t wait</button>
      </div>`;
    document.body.appendChild(wrap);
    document.body.classList.add("welcome-open");

    const close = () => {
      wrap.classList.add("is-leaving");
      document.body.classList.remove("welcome-open");
      document.removeEventListener("keydown", onKey);
      setTimeout(() => wrap.remove(), 350);
    };
    const onKey = (e) => { if (e.key === "Escape") close(); };

    wrap.querySelector("#welcome-close").addEventListener("click", close);
    wrap.querySelector(".welcome-backdrop").addEventListener("click", close);
    document.addEventListener("keydown", onKey);

    requestAnimationFrame(() => {
      wrap.classList.add("is-open");
      wrap.querySelector("#welcome-close").focus();
    });
  }

  function unlock() {
    document.body.appendChild(template.content.cloneNode(true));
    template.remove();
    gate.remove();
    document.body.classList.remove("locked");
    document.title = document.title.replace(/\s*·\s*Preview$/, "");

    const script = document.createElement("script");
    script.src = APP_SCRIPT;
    document.body.appendChild(script);
  }

  function setStatus(text, isError) {
    status.textContent = text;
    status.className = "form-status" + (isError ? " error" : "");
  }

  const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];
  const isLocal = LOCAL_HOSTS.includes(location.hostname) || location.hostname.endsWith(".localhost");
  const forceGate = new URLSearchParams(location.search).has("gate");

  if ((isLocal && !forceGate) || sessionStorage.getItem(UNLOCK_KEY) === "1") {
    unlock();
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return;

    button.disabled = true;
    startLoading();

    try {
      const res = await fetch(CONFIG.APPS_SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify({ action: "lookup", name }),
      });
      const data = await res.json();

      if (!data.ok || typeof data.found !== "boolean") {
        throw new Error(data.error || "Unexpected response");
      }

      if (data.found) {
        const guest = {
          name: data.name,
          party: data.party,
          maxGuests: data.maxGuests,
          partyMembers: data.partyMembers,
          replies: data.replies || [],
        };
        sessionStorage.setItem(UNLOCK_KEY, "1");
        sessionStorage.setItem(CONFIG.GUEST_STORAGE_KEY, JSON.stringify(guest));
        stopLoading();
        unlock();
        showWelcome(guest);
      } else {
        stopLoading();
        setStatus(
          "We couldn’t find that name, sorry. Try another spelling, or your full first and last name as written on your invitation. " +
          "If you’re still having trouble, reach out to Kaden or Kali and we’ll get you in.",
          false
        );
        input.select();
        button.disabled = false;
      }
    } catch (err) {
      console.error(err);
      stopLoading();
      setStatus("Something went wrong on our end. Please try again in a moment.", true);
      button.disabled = false;
    }
  });
})();
