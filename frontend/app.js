(() => {
  const API_BASE = (() => {
    const rawOverride =
      localStorage.getItem("agriintel_api_base") ||
      (typeof window.AGRI_API_BASE === "string" ? window.AGRI_API_BASE : "");
    if (rawOverride.trim()) {
      return rawOverride.trim().replace(/\/+$/, "");
    }
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      const host = window.location.hostname || "localhost";
      if (host !== "localhost" && host !== "127.0.0.1") {
        return window.location.origin;
      }
      return `${window.location.protocol}//${host}:8000`;
    }
    return "http://localhost:8000";
  })();
  const TOKEN_KEY = "agriintel_token";
  const USERNAME_KEY = "agriintel_username";
  const LOCATION_KEY = "agriintel_location_profile";
  const SOIL_KEY = "agriintel_soil_profile";
  const DEFAULT_LOCATION = {
    country: "India",
    state: "Maharashtra",
    district: "Pune",
    marketRegion: "Pune",
    season: "Kharif",
  };
  const pageMeta = {
    "index.html": {
      title: "Dashboard Focus",
      note: "Morning snapshot for farm-wide decisions.",
    },
    "crop.html": {
      title: "Crop Planning",
      note: "Prioritize variety selection for this season.",
    },
    "yield.html": {
      title: "Yield Watch",
      note: "Monitor high-impact variables every 48 hours.",
    },
    "soil.html": {
      title: "Soil Health",
      note: "Balance nutrient recovery and organic matter.",
    },
    "irrigation.html": {
      title: "Water Strategy",
      note: "Sync irrigation timing with short-term forecasts.",
    },
    "weather.html": {
      title: "Weather Readiness",
      note: "Use risk alerts to protect sensitive crop stages.",
    },
    "market.html": {
      title: "Market Timing",
      note: "Track price windows before dispatch decisions.",
    },
    "disease.html": {
      title: "Plant Protection",
      note: "Treat fast and isolate infection pockets early.",
    },
  };

  const filename = window.location.pathname.split("/").pop() || "index.html";
  const meta = pageMeta[filename] || pageMeta["index.html"];

  const content = document.querySelector(".content");
  const header = document.querySelector(".page-header");
  const normalizeLocation = (input = {}) => ({
    country: String(input.country || DEFAULT_LOCATION.country).trim() || DEFAULT_LOCATION.country,
    state: String(input.state || DEFAULT_LOCATION.state).trim() || DEFAULT_LOCATION.state,
    district: String(input.district || DEFAULT_LOCATION.district).trim() || DEFAULT_LOCATION.district,
    marketRegion:
      String(input.marketRegion || input.region || DEFAULT_LOCATION.marketRegion).trim() ||
      DEFAULT_LOCATION.marketRegion,
    season: ["Kharif", "Rabi", "Zaid"].includes(String(input.season || ""))
      ? String(input.season)
      : DEFAULT_LOCATION.season,
    latitude: Number.isFinite(Number(input.latitude)) ? Number(input.latitude) : null,
    longitude: Number.isFinite(Number(input.longitude)) ? Number(input.longitude) : null,
  });
  const loadLocation = () => {
    try {
      const raw = localStorage.getItem(LOCATION_KEY);
      if (!raw) return { ...DEFAULT_LOCATION };
      return normalizeLocation(JSON.parse(raw));
    } catch (_) {
      return { ...DEFAULT_LOCATION };
    }
  };
  const saveLocation = (location) => {
    localStorage.setItem(LOCATION_KEY, JSON.stringify(normalizeLocation(location)));
  };
  let farmLocation = loadLocation();
  const loadSoilProfile = () => {
    try {
      return JSON.parse(localStorage.getItem(SOIL_KEY) || "{}");
    } catch (_) {
      return {};
    }
  };
  const saveSoilProfile = (soil) => {
    localStorage.setItem(SOIL_KEY, JSON.stringify(soil || {}));
  };

  const utilityBar = document.createElement("section");
  utilityBar.className = "utility-bar";
  utilityBar.innerHTML = `
    <div class="utility-chip">
      <span class="dot dot--green"></span>
      <strong>Field status:</strong> Stable
    </div>
    <div class="utility-chip">
      <span class="dot dot--amber"></span>
      <strong>Season:</strong> <span id="farm-season-label">Setting...</span>
    </div>
    <div class="utility-chip utility-chip--clock" id="live-clock">
      <span class="dot dot--blue"></span>
      Syncing farm time...
    </div>
    <div class="utility-chip utility-chip--location">
      <span class="dot dot--teal"></span>
      <strong>Location:</strong>
      <span id="farm-location-label">Setting...</span>
      <button type="button" class="chip-action" id="edit-location-btn">Set</button>
    </div>
  `;
  if (header) {
    header.insertAdjacentElement("afterend", utilityBar);
  }

  const getToken = () => localStorage.getItem(TOKEN_KEY);
  const setAuth = (token, username) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (username) localStorage.setItem(USERNAME_KEY, username);
  };
  const clearAuth = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
  };
  const getUsername = () => localStorage.getItem(USERNAME_KEY);
  let isAuthenticated = false;

  document.querySelectorAll(".auth-panel").forEach((panel) => panel.remove());
  const authPanel = document.createElement("div");
  authPanel.id = "auth-panel";
  authPanel.className = "auth-panel";
  authPanel.innerHTML = `
    <button type="button" class="auth-btn" data-auth="login">Login</button>
    <button type="button" class="auth-btn auth-btn--ghost" data-auth="register">Register</button>
    <div class="auth-user" hidden>
      <span class="auth-user__name"></span>
      <button type="button" class="auth-btn auth-btn--ghost" data-auth="logout">Logout</button>
    </div>
  `;
  document.body.appendChild(authPanel);

  const heroNote = document.createElement("section");
  heroNote.className = "hero-note";
  heroNote.innerHTML = `
    <h2>${meta.title}</h2>
    <p>${meta.note}</p>
  `;
  if (header) {
    utilityBar.insertAdjacentElement("afterend", heroNote);
  }

  const cards = document.querySelectorAll(".card, .feature-card");
  cards.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.animationDelay = `${Math.min(i * 50, 500)}ms`;
  });

  const showToast = (message) => {
    const existing = document.querySelector(".farm-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = "farm-toast";
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("farm-toast--visible"));
    setTimeout(() => {
      toast.classList.remove("farm-toast--visible");
      setTimeout(() => toast.remove(), 250);
    }, 2200);
  };
  const locationLabel = document.getElementById("farm-location-label");
  const seasonLabel = document.getElementById("farm-season-label");
  const applyLocationToPage = () => {
    if (locationLabel) {
      locationLabel.textContent = `${farmLocation.marketRegion}, ${farmLocation.state}`;
    }
    if (seasonLabel) {
      seasonLabel.textContent = `${farmLocation.season} ${new Date().getFullYear()}`;
    }
    const marketRegionInput = document.getElementById("market-region");
    if (marketRegionInput) {
      marketRegionInput.value = farmLocation.marketRegion;
    }
    const marketSeasonSelect = document.getElementById("market-season");
    if (marketSeasonSelect) {
      marketSeasonSelect.value = farmLocation.season;
    }
  };
  applyLocationToPage();

  const modal = document.createElement("div");
  modal.className = "auth-modal";
  modal.innerHTML = `
    <div class="auth-modal__backdrop" data-auth-close="true"></div>
    <div class="auth-modal__card">
      <div class="auth-modal__header">
        <h3 id="auth-title">Login</h3>
        <button type="button" class="auth-close" data-auth-close="true">x</button>
      </div>
      <form id="auth-form" class="auth-form">
        <label>Username<input type="text" id="auth-username" required /></label>
        <label>Password<input type="password" id="auth-password" required /></label>
        <button type="submit" class="predict-btn" id="auth-submit">Login</button>
      </form>
      <p id="auth-note" class="prediction-note">Use your credentials to continue.</p>
    </div>
  `;
  document.body.appendChild(modal);
  const locationModal = document.createElement("div");
  locationModal.className = "auth-modal";
  locationModal.innerHTML = `
    <div class="auth-modal__backdrop" data-location-close="true"></div>
    <div class="auth-modal__card">
      <div class="auth-modal__header">
        <h3>Farm Location Settings</h3>
        <button type="button" class="auth-close" data-location-close="true">x</button>
      </div>
      <form id="location-form" class="auth-form">
        <label>Country<input type="text" id="location-country" required /></label>
        <label>State<input type="text" id="location-state" required /></label>
        <label>District<input type="text" id="location-district" required /></label>
        <label>Market Region / Mandi<input type="text" id="location-region" required /></label>
        <label>Preferred Season
          <select id="location-season" required>
            <option value="Kharif">Kharif</option>
            <option value="Rabi">Rabi</option>
            <option value="Zaid">Zaid</option>
          </select>
        </label>
        <button type="button" class="auth-btn auth-btn--ghost" id="detect-location-btn">Use Current Location</button>
        <button type="submit" class="predict-btn">Save Location</button>
      </form>
      <p class="prediction-note">Saved location is used to prefill region and season values.</p>
    </div>
  `;
  document.body.appendChild(locationModal);

  const openLocationModal = () => {
    document.getElementById("location-country").value = farmLocation.country;
    document.getElementById("location-state").value = farmLocation.state;
    document.getElementById("location-district").value = farmLocation.district;
    document.getElementById("location-region").value = farmLocation.marketRegion;
    document.getElementById("location-season").value = farmLocation.season;
    locationModal.classList.add("auth-modal--visible");
  };
  const closeLocationModal = () => {
    locationModal.classList.remove("auth-modal--visible");
  };
  const fillLocationForm = (location) => {
    document.getElementById("location-country").value = location.country;
    document.getElementById("location-state").value = location.state;
    document.getElementById("location-district").value = location.district;
    document.getElementById("location-region").value = location.marketRegion;
    document.getElementById("location-season").value = location.season;
  };
  const reverseGeocode = async (lat, lon) => {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      String(lat),
    )}&lon=${encodeURIComponent(String(lon))}`;
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      throw new Error("Reverse geocoding failed");
    }
    const data = await res.json();
    const address = data?.address || {};
    return normalizeLocation({
      country: address.country || farmLocation.country,
      state: address.state || address["ISO3166-2-lvl4"] || farmLocation.state,
      district:
        address.county ||
        address.state_district ||
        address.city_district ||
        address.city ||
        farmLocation.district,
      marketRegion:
        address.city ||
        address.town ||
        address.village ||
        address.suburb ||
        address.county ||
        farmLocation.marketRegion,
      season: farmLocation.season,
      latitude: lat,
      longitude: lon,
    });
  };
  const detectCurrentLocation = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported in this browser."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => resolve(position.coords),
        (error) => reject(error),
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 300000,
        },
      );
    });
  locationModal.addEventListener("click", (e) => {
    if (e.target?.dataset?.locationClose) closeLocationModal();
  });
  document.getElementById("edit-location-btn")?.addEventListener("click", openLocationModal);
  document.getElementById("detect-location-btn")?.addEventListener("click", async () => {
    const btn = document.getElementById("detect-location-btn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Detecting...";
    }
    try {
      const coords = await detectCurrentLocation();
      const detected = await reverseGeocode(coords.latitude, coords.longitude);
      fillLocationForm(detected);
      farmLocation = detected;
      saveLocation(farmLocation);
      applyLocationToPage();
      showToast(`Detected: ${detected.marketRegion}, ${detected.state}`);
    } catch (err) {
      showToast("Unable to auto-detect location. Please fill details manually.");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Use Current Location";
      }
    }
  });
  document.getElementById("location-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    farmLocation = normalizeLocation({
      country: document.getElementById("location-country")?.value,
      state: document.getElementById("location-state")?.value,
      district: document.getElementById("location-district")?.value,
      marketRegion: document.getElementById("location-region")?.value,
      season: document.getElementById("location-season")?.value,
      latitude: farmLocation.latitude,
      longitude: farmLocation.longitude,
    });
    saveLocation(farmLocation);
    applyLocationToPage();
    closeLocationModal();
    showToast(`Location updated: ${farmLocation.marketRegion}, ${farmLocation.state}`);
  });

  const openAuthModal = (mode) => {
    modal.dataset.mode = mode;
    modal.classList.add("auth-modal--visible");
    document.getElementById("auth-title").textContent = mode === "register" ? "Register" : "Login";
    document.getElementById("auth-submit").textContent = mode === "register" ? "Register" : "Login";
    document.getElementById("auth-note").textContent =
      mode === "register"
        ? "Create an account to save your crop history."
        : "Login to access your saved data.";
    document.getElementById("auth-password").value = "";
  };

  const closeAuthModal = () => {
    modal.classList.remove("auth-modal--visible");
  };

  modal.addEventListener("click", (e) => {
    if (e.target?.dataset?.authClose) closeAuthModal();
  });

  const updateAuthUI = () => {
    const username = getUsername();
    const userWrap = authPanel.querySelector(".auth-user");
    const loginBtn = authPanel.querySelector('[data-auth="login"]');
    const signupBtn = authPanel.querySelector('[data-auth="register"]');
    const nameEl = authPanel.querySelector(".auth-user__name");
    if (isAuthenticated && userWrap && nameEl && loginBtn && signupBtn) {
      loginBtn.style.display = "none";
      signupBtn.style.display = "none";
      userWrap.style.display = "flex";
      userWrap.hidden = false;
      nameEl.textContent = username || "User";
    } else if (userWrap && loginBtn && signupBtn) {
      loginBtn.style.display = "inline-flex";
      signupBtn.style.display = "inline-flex";
      userWrap.style.display = "none";
      userWrap.hidden = true;
      if (nameEl) nameEl.textContent = "";
    }
  };

  const ensureValidSession = async () => {
    const token = getToken();
    if (!token) {
      isAuthenticated = false;
      return;
    }
    try {
      const me = await fetchJson("/auth/me");
      setAuth(token, me.username);
      isAuthenticated = true;
    } catch (err) {
      clearAuth();
      isAuthenticated = false;
    }
  };

  const fetchJson = async (path, options = {}) => {
    const token = getToken();
    const headers = { ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    let response;
    try {
      response = await fetch(`${API_BASE}${path}`, { ...options, headers });
    } catch (_) {
      throw new Error(`Backend is unreachable at ${API_BASE}. Start backend on port 8000.`);
    }
    if (!response.ok) {
      const text = await response.text();
      let message = text;
      try {
        const parsed = JSON.parse(text);
        const detail = parsed?.detail;
        if (Array.isArray(detail)) {
          message = detail.map((item) => item?.msg || "Validation error").join("; ");
        } else if (typeof detail === "string") {
          message = detail;
        } else {
          message = parsed?.message || message;
        }
      } catch (_) {
        // keep raw response text
      }
      throw new Error(message || `Request failed: ${response.status}`);
    }
    return response.json();
  };

  const updateClock = () => {
    const now = new Date();
    const clock = document.getElementById("live-clock");
    if (!clock) return;
    clock.innerHTML = `
      <span class="dot dot--blue"></span>
      <strong>Farm time:</strong> ${now.toLocaleTimeString()}
    `;
  };

  updateClock();
  setInterval(updateClock, 1000);

  const escapeHtml = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  const chartColors = ["#1f6b3c", "#2c6fb2", "#f2a72b", "#1a8b5b", "#c0483b", "#7a6b36"];
  const ensureChartCard = (id, title, subtitle, afterSelector = ".stat-grid") => {
    let stage = document.getElementById(id);
    if (stage) return stage;
    const anchor = document.querySelector(afterSelector);
    if (!anchor || !content) return null;
    const section = document.createElement("section");
    section.className = "chart-section";
    section.innerHTML = `
      <article class="card card--panel">
        <div class="card__header">
          <div>
            <h2>${escapeHtml(title)}</h2>
            <p>${escapeHtml(subtitle)}</p>
          </div>
        </div>
        <div class="chart-stage" id="${escapeHtml(id)}"></div>
      </article>
    `;
    anchor.insertAdjacentElement("afterend", section);
    return document.getElementById(id);
  };
  const numberSeries = (values = []) =>
    values.map((value) => Number(value)).filter((value) => Number.isFinite(value));
  const formatChartValue = (value, unit = "") => {
    const number = Number(value);
    if (!Number.isFinite(number)) return `--${escapeHtml(unit)}`;
    const formatted = Math.abs(number) < 20 ? number.toFixed(1).replace(/\.0$/, "") : String(Math.round(number));
    return `${formatted}${escapeHtml(unit)}`;
  };
  const renderBarChart = (id, labels, values, unit = "") => {
    const stage = document.getElementById(id);
    const nums = numberSeries(values);
    if (!stage || !nums.length) return;
    const width = 420;
    const height = 240;
    const left = 36;
    const right = 16;
    const top = 22;
    const bottom = 42;
    const innerW = width - left - right;
    const innerH = height - top - bottom;
    const max = Math.max(...nums, 1);
    const gap = 16;
    const barW = Math.max(20, (innerW - gap * (nums.length - 1)) / nums.length);
    const bars = nums
      .map((value, index) => {
        const h = (value / max) * innerH;
        const x = left + index * (barW + gap);
        const y = top + innerH - h;
        return `
          <rect class="chart-bar" x="${x}" y="${y}" width="${barW}" height="${h}" fill="${chartColors[index % chartColors.length]}" />
          <text class="chart-value" x="${x + barW / 2}" y="${Math.max(14, y - 7)}" text-anchor="middle">${formatChartValue(value, unit)}</text>
          <text class="chart-label" x="${x + barW / 2}" y="${height - 16}" text-anchor="middle">${escapeHtml(labels[index] || "")}</text>
        `;
      })
      .join("");
    stage.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Bar chart">
        <line class="chart-axis" x1="${left}" y1="${top}" x2="${left}" y2="${top + innerH}" />
        <line class="chart-axis" x1="${left}" y1="${top + innerH}" x2="${width - right}" y2="${top + innerH}" />
        <line class="chart-grid-line" x1="${left}" y1="${top + innerH / 2}" x2="${width - right}" y2="${top + innerH / 2}" />
        ${bars}
      </svg>
    `;
  };
  const renderLineChart = (id, labels, values, unit = "", altValues = null, legendLabels = ["Prediction", "Target"]) => {
    const stage = document.getElementById(id);
    const nums = numberSeries(values);
    if (!stage || nums.length < 2) return;
    const altNums = altValues ? numberSeries(altValues) : [];
    const allValues = nums.concat(altNums);
    const width = 760;
    const height = 300;
    const left = 58;
    const right = 30;
    const top = 34;
    const bottom = 54;
    const innerW = width - left - right;
    const innerH = height - top - bottom;
    const rawMax = Math.max(...allValues, 1);
    const rawMin = Math.min(...allValues, 0);
    const padding = Math.max(0.25, (rawMax - rawMin) * 0.18);
    const max = rawMax + padding;
    const min = Math.max(0, rawMin - padding);
    const spread = Math.max(1, max - min);
    const point = (value, index, length) => {
      const x = left + (innerW * index) / Math.max(1, length - 1);
      const y = top + innerH - ((value - min) / spread) * innerH;
      return { x, y };
    };
    const pathFrom = (series) =>
      series
        .map((value, index) => {
          const p = point(value, index, series.length);
          return `${index === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        })
        .join(" ");
    const areaPoints = nums.map((value, index) => point(value, index, nums.length));
    const areaPath = `${pathFrom(nums)} L ${areaPoints[areaPoints.length - 1].x.toFixed(1)} ${top + innerH} L ${left} ${top + innerH} Z`;
    const points = nums
      .map((value, index) => {
        const p = point(value, index, nums.length);
        return `
          <circle cx="${p.x}" cy="${p.y}" r="5" fill="#ffffff" stroke="#1f6b3c" stroke-width="3" />
          <text x="${p.x}" y="${height - 18}" text-anchor="middle" fill="#526457" font-size="12" font-weight="700">${escapeHtml(labels[index] || "")}</text>
        `;
      })
      .join("");
    const altPoints = altNums
      .map((value, index) => {
        const p = point(value, index, altNums.length);
        return `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#ffffff" stroke="#2c6fb2" stroke-width="3" />`;
      })
      .join("");
    const lastActual = point(nums[nums.length - 1], nums.length - 1, nums.length);
    const lastAlt = altNums.length > 1 ? point(altNums[altNums.length - 1], altNums.length - 1, altNums.length) : null;
    stage.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Line chart">
        <line x1="${left}" y1="${top}" x2="${left}" y2="${top + innerH}" stroke="#94a897" stroke-width="1.3" />
        <line x1="${left}" y1="${top + innerH}" x2="${width - right}" y2="${top + innerH}" stroke="#94a897" stroke-width="1.3" />
        <line x1="${left}" y1="${top + innerH * 0.33}" x2="${width - right}" y2="${top + innerH * 0.33}" stroke="#dce8d8" stroke-width="1" />
        <line x1="${left}" y1="${top + innerH * 0.66}" x2="${width - right}" y2="${top + innerH * 0.66}" stroke="#dce8d8" stroke-width="1" />
        <path d="${areaPath}" fill="#1f6b3c18" />
        <path d="${pathFrom(nums)}" fill="none" stroke="#1f6b3c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
        ${altNums.length > 1 ? `<path d="${pathFrom(altNums)}" fill="none" stroke="#2c6fb2" stroke-width="3.5" stroke-dasharray="10 8" stroke-linecap="round" stroke-linejoin="round" />` : ""}
        ${altPoints}
        ${points}
        <text x="${left - 10}" y="${top + 5}" text-anchor="end" fill="#526457" font-size="12" font-weight="700">${formatChartValue(rawMax, unit)}</text>
        <text x="${left - 10}" y="${top + innerH}" text-anchor="end" fill="#526457" font-size="12" font-weight="700">${formatChartValue(rawMin, unit)}</text>
        <text x="${Math.min(width - right - 10, lastActual.x + 8)}" y="${lastActual.y - 14}" text-anchor="end" fill="#1f6b3c" font-size="13" font-weight="800">${formatChartValue(nums[nums.length - 1], unit)}</text>
        ${lastAlt ? `<text x="${Math.min(width - right - 10, lastAlt.x + 8)}" y="${lastAlt.y - 18}" text-anchor="end" fill="#2c6fb2" font-size="13" font-weight="800">${formatChartValue(altNums[altNums.length - 1], unit)}</text>` : ""}
      </svg>
      ${
        altNums.length > 1
          ? `<div class="chart-legend"><span><i class="chart-swatch"></i>${escapeHtml(legendLabels[0] || "Series 1")}</span><span><i class="chart-swatch chart-swatch--blue"></i>${escapeHtml(legendLabels[1] || "Series 2")}</span></div>`
          : ""
      }
    `;
  };
  const renderScatterPlot = (id, points, options = {}) => {
    const stage = document.getElementById(id);
    const rows = (points || [])
      .map((point) => ({
        x: Number(point.x),
        y: Number(point.y),
        label: String(point.label || ""),
        tone: point.tone || "green",
      }))
      .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
    if (!stage || rows.length < 2) return;
    const width = 760;
    const height = 300;
    const left = 58;
    const right = 30;
    const top = 34;
    const bottom = 54;
    const innerW = width - left - right;
    const innerH = height - top - bottom;
    const minX = Math.min(...rows.map((point) => point.x));
    const maxX = Math.max(...rows.map((point) => point.x));
    const minY = Math.min(...rows.map((point) => point.y), 0);
    const maxY = Math.max(...rows.map((point) => point.y), 1);
    const spreadX = Math.max(1, maxX - minX);
    const spreadY = Math.max(1, maxY - minY);
    const swatchClass = (tone) => (tone === "amber" ? "chart-swatch--amber" : tone === "blue" ? "chart-swatch--blue" : "chart-swatch--green");
    const circles = rows
      .map((point) => {
        const x = left + ((point.x - minX) / spreadX) * innerW;
        const y = top + innerH - ((point.y - minY) / spreadY) * innerH;
        const color = point.tone === "amber" ? "#f2a72b" : point.tone === "blue" ? "#2c6fb2" : "#1f6b3c";
        return `
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" stroke="${color}" stroke-width="3" fill="${color}26" />
          <text x="${x.toFixed(1)}" y="${Math.max(18, y - 13).toFixed(1)}" text-anchor="middle" fill="#526457" font-size="12" font-weight="700">${escapeHtml(point.label)}</text>
        `;
      })
      .join("");
    stage.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Scatter plot">
        <line x1="${left}" y1="${top}" x2="${left}" y2="${top + innerH}" stroke="#94a897" stroke-width="1.3" />
        <line x1="${left}" y1="${top + innerH}" x2="${width - right}" y2="${top + innerH}" stroke="#94a897" stroke-width="1.3" />
        <line x1="${left}" y1="${top + innerH / 2}" x2="${width - right}" y2="${top + innerH / 2}" stroke="#dce8d8" stroke-width="1" />
        <line x1="${left + innerW / 2}" y1="${top}" x2="${left + innerW / 2}" y2="${top + innerH}" stroke="#dce8d8" stroke-width="1" />
        ${circles}
        <text x="${left}" y="${height - 18}" text-anchor="start" fill="#526457" font-size="12" font-weight="700">${formatChartValue(minX, options.xUnit || "")}</text>
        <text x="${width - right}" y="${height - 18}" text-anchor="end" fill="#526457" font-size="12" font-weight="700">${formatChartValue(maxX, options.xUnit || "")}</text>
        <text x="${left + innerW / 2}" y="${height - 18}" text-anchor="middle" fill="#6b7a70" font-size="11" font-weight="700">${escapeHtml(options.xTitle || "Temperature")}</text>
        <text x="${left - 10}" y="${top + 5}" text-anchor="end" fill="#526457" font-size="12" font-weight="700">${formatChartValue(maxY, options.yUnit || "")}</text>
        <text x="${left - 10}" y="${top + innerH}" text-anchor="end" fill="#526457" font-size="12" font-weight="700">${formatChartValue(minY, options.yUnit || "")}</text>
      </svg>
      <div class="chart-legend">
        ${rows
          .map((point) => point.tone)
          .filter((tone, index, tones) => tones.indexOf(tone) === index)
          .map((tone) => `<span><i class="chart-swatch ${swatchClass(tone)}"></i>${escapeHtml(tone === "amber" ? "Hotter days" : tone === "blue" ? "Rain-cooled" : "Balanced weather")}</span>`)
          .join("")}
      </div>
    `;
  };
  const renderPieChart = (id, items) => {
    const stage = document.getElementById(id);
    const total = items.reduce((sum, item) => sum + Number(item.value || 0), 0) || 1;
    if (!stage) return;
    let start = 0;
    const stops = items
      .map((item, index) => {
        const degrees = (Number(item.value || 0) / total) * 360;
        const end = start + degrees;
        const stop = `${chartColors[index % chartColors.length]} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
        start = end;
        return stop;
      })
      .join(", ");
    const summary = items
      .map(
        (item, index) => `
          <div class="chart-summary__item">
            <span><i class="chart-swatch" style="background:${chartColors[index % chartColors.length]}"></i> ${escapeHtml(item.label)}</span>
            <strong>${Math.round((Number(item.value || 0) / total) * 100)}%</strong>
          </div>
        `,
      )
      .join("");
    stage.innerHTML = `
      <div class="chart-pie-layout">
        <div class="chart-pie" style="background: conic-gradient(${stops})"></div>
        <div class="chart-summary">${summary}</div>
      </div>
    `;
  };

  const chatSuggestions = [
    "What should I check today?",
    "Suggest a crop plan",
    "How is my soil?",
  ];
  const pageTips = {
    "index.html":
      "Your dashboard brings together alerts, market movement, and seasonal signals. Start with active alerts, then compare crop and market panels before making field decisions.",
    "crop.html":
      "For crop planning, use your latest NPK, pH, rainfall, and temperature values. If you saved soil data, apply that profile before asking for a recommendation.",
    "yield.html":
      "Yield estimates become more useful when rainfall, area, humidity, and NPK values are current. Re-run the estimate after major weather changes.",
    "soil.html":
      "Healthy soil planning starts with pH, organic matter, and balanced NPK. Save the analysis so the crop page can reuse those values.",
    "irrigation.html":
      "For irrigation, check rainfall timing first, then water during cooler hours when possible. Avoid heavy watering before likely rain.",
    "weather.html":
      "Use weather alerts to protect sensitive crop stages. Heat, wind, and storm risk usually need action before symptoms appear.",
    "market.html":
      "For market planning, compare current price with recent history and season. Staggered selling can reduce risk when prices are volatile.",
    "history.html":
      "History helps you compare past recommendations. Look for crops that repeatedly scored high under similar soil and weather conditions.",
    "access.html":
      "Access history shows account activity. If something looks unfamiliar, log out and update credentials.",
    "disease.html":
      "For disease checks, inspect leaves, stems, and nearby plants. Isolate affected plants and avoid overhead watering until you identify the issue.",
  };
  const answerChat = (message) => {
    const text = message.toLowerCase();
    const locationText = `${farmLocation.marketRegion}, ${farmLocation.state}`;
    if (/(hello|hi|hey)/.test(text)) {
      return `Hi. I can help with crops, soil, irrigation, weather, yield, disease risk, and market timing for ${locationText}.`;
    }
    if (/(crop|recommend|plant|sow)/.test(text)) {
      return `For ${farmLocation.season} in ${locationText}, start with the Crop Recommendation page and keep NPK, pH, rainfall, temperature, and soil type updated.`;
    }
    if (/(soil|ph|nitrogen|phosphorus|potassium|npk)/.test(text)) {
      return "Check pH first, then NPK balance and organic matter. Save the soil profile after analysis so crop recommendations can reuse it.";
    }
    if (/(water|irrigat|rain|moisture)/.test(text)) {
      return "Use rainfall forecasts before irrigating. If rain is likely soon, reduce watering; if heat is high, water early morning or late evening.";
    }
    if (/(weather|alert|storm|heat|wind)/.test(text)) {
      return "Review current alerts and protect crops before the weather event. Heat stress needs shade or timely irrigation, while storms need drainage checks.";
    }
    if (/(market|price|sell|mandi)/.test(text)) {
      return `Watch ${farmLocation.marketRegion} prices against recent history. If prices are rising fast, stagger sales instead of sending the full harvest at once.`;
    }
    if (/(yield|harvest|tonne|production)/.test(text)) {
      return "Yield estimates are strongest when area, rainfall, humidity, temperature, and nutrients are current. Update those values after major weather changes.";
    }
    if (/(disease|pest|leaf|spot|infection)/.test(text)) {
      return "Isolate affected plants, check nearby leaves and stems, and avoid overhead watering until the issue is identified. Capture clear leaf photos for diagnosis.";
    }
    if (/(today|now|check|task|priority)/.test(text)) {
      return `Today in ${locationText}: check weather alerts, confirm soil moisture, review market direction, and update any field data that changed.`;
    }
    return pageTips[filename] || "Ask me about crop planning, soil health, irrigation, weather alerts, yield, disease risk, or market timing.";
  };
  const initChatWidget = () => {
    document.querySelectorAll(".chat-widget").forEach((widget) => widget.remove());
    const chat = document.createElement("aside");
    chat.className = "chat-widget";
    chat.innerHTML = `
      <button type="button" class="chat-widget__toggle" aria-expanded="false" aria-label="Open farm chat">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 4v-4a3 3 0 0 1-3-3V5zm3-1a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h2v2l2.5-2H17a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H7z" />
        </svg>
      </button>
      <section class="chat-widget__panel" aria-label="Farm assistant chat">
        <div class="chat-widget__header">
          <div>
            <strong>Farm Assistant</strong>
            <span>${escapeHtml(farmLocation.marketRegion)}, ${escapeHtml(farmLocation.season)}</span>
          </div>
          <button type="button" class="chat-widget__close" aria-label="Close chat">x</button>
        </div>
        <div class="chat-widget__messages" role="log" aria-live="polite"></div>
        <div class="chat-widget__suggestions">
          ${chatSuggestions
            .map((text) => `<button type="button" data-chat-suggestion="${escapeHtml(text)}">${escapeHtml(text)}</button>`)
            .join("")}
        </div>
        <form class="chat-widget__form">
          <input type="text" name="message" autocomplete="off" placeholder="Ask about your farm..." aria-label="Chat message" />
          <button type="submit" aria-label="Send message">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 21l21-9L2 3v7l13 2-13 2v7z" />
            </svg>
          </button>
        </form>
      </section>
    `;
    document.body.appendChild(chat);

    const toggle = chat.querySelector(".chat-widget__toggle");
    const close = chat.querySelector(".chat-widget__close");
    const messages = chat.querySelector(".chat-widget__messages");
    const form = chat.querySelector(".chat-widget__form");
    const input = chat.querySelector("input[name='message']");

    const setOpen = (open) => {
      chat.classList.toggle("chat-widget--open", open);
      toggle?.setAttribute("aria-expanded", String(open));
      if (open) input?.focus();
    };
    const appendMessage = (sender, text) => {
      const bubble = document.createElement("div");
      bubble.className = `chat-message chat-message--${sender}`;
      bubble.textContent = text;
      messages?.appendChild(bubble);
      if (messages) messages.scrollTop = messages.scrollHeight;
    };
    const sendMessage = (text) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      appendMessage("user", trimmed);
      window.setTimeout(() => appendMessage("assistant", answerChat(trimmed)), 180);
    };

    appendMessage("assistant", `Hi, I am ready to help with ${meta.title.toLowerCase()} and farm decisions for ${farmLocation.marketRegion}.`);
    toggle?.addEventListener("click", () => setOpen(!chat.classList.contains("chat-widget--open")));
    close?.addEventListener("click", () => setOpen(false));
    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      sendMessage(input?.value || "");
      if (input) input.value = "";
    });
    chat.querySelectorAll("[data-chat-suggestion]").forEach((button) => {
      button.addEventListener("click", () => {
        sendMessage(button.dataset.chatSuggestion || "");
      });
    });
  };
  initChatWidget();
  const iconMarkup = (type = "warning") => {
    if (type === "info") {
      return `
        <span class="icon icon--info">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M11 7h2v2h-2V7zm0 4h2v6h-2v-6zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
          </svg>
        </span>
      `;
    }
    return `
      <span class="icon icon--warning">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
        </svg>
      </span>
    `;
  };
  const renderAlertList = (list, alerts) => {
    if (!list) return;
    list.innerHTML = alerts
      .map(
        (alert) => `
          <div class="alert">
            ${iconMarkup(alert.type)}
            <div>
              <strong>${escapeHtml(alert.message)}</strong>
              <span>${escapeHtml(alert.detail)}</span>
            </div>
          </div>
        `,
      )
      .join("");
  };
  const setCardValue = (card, value, note) => {
    if (!card) return;
    const valueEl = card.querySelector("h3");
    const noteEl = card.querySelector(".card__text");
    if (valueEl) valueEl.textContent = value;
    if (noteEl) noteEl.textContent = note;
  };
  const currentLocationProfile = async () => {
    try {
      const coords = await detectCurrentLocation();
      const detected = await reverseGeocode(coords.latitude, coords.longitude);
      farmLocation = detected;
      saveLocation(farmLocation);
      applyLocationToPage();
      return detected;
    } catch (_) {
      return farmLocation.latitude && farmLocation.longitude ? farmLocation : null;
    }
  };
  const fetchWeatherForecast = async (location) => {
    const params = new URLSearchParams({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      current:
        "temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m",
      hourly: "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
      forecast_days: "5",
      timezone: "auto",
    });
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
    if (!res.ok) throw new Error("Weather forecast unavailable");
    return res.json();
  };
  const maxNumber = (values = []) =>
    values.reduce((max, value) => {
      const number = Number(value);
      return Number.isFinite(number) ? Math.max(max, number) : max;
    }, 0);
  const sumNumber = (values = []) =>
    values.reduce((sum, value) => {
      const number = Number(value);
      return Number.isFinite(number) ? sum + number : sum;
    }, 0);
  const buildLocationAlerts = (forecast, location) => {
    const current = forecast?.current || {};
    const hourly = forecast?.hourly || {};
    const next24Rain = sumNumber((hourly.precipitation || []).slice(0, 24));
    const maxTemp = maxNumber((hourly.temperature_2m || []).slice(0, 24));
    const maxWind = maxNumber((hourly.wind_speed_10m || []).slice(0, 24));
    const maxHumidity = maxNumber((hourly.relative_humidity_2m || []).slice(0, 24));
    const place = `${location.district || location.marketRegion}, ${location.state}`;
    const alerts = [];

    if (maxTemp >= 40) {
      alerts.push({
        type: "warning",
        severity: "Critical",
        message: `Extreme heat alert in ${place}`,
        detail: `Peak near ${Math.round(maxTemp)} C. Irrigate early and protect workers.`,
      });
    } else if (maxTemp >= 35) {
      alerts.push({
        type: "warning",
        severity: "High",
        message: `Heat stress alert in ${place}`,
        detail: `Peak near ${Math.round(maxTemp)} C. Avoid midday spraying.`,
      });
    }

    if (next24Rain >= 50) {
      alerts.push({
        type: "warning",
        severity: "High",
        message: `Heavy rainfall likely in ${place}`,
        detail: `${Math.round(next24Rain)} mm possible in 24 hours. Check drainage channels.`,
      });
    } else if (next24Rain >= 8) {
      alerts.push({
        type: "info",
        severity: "Medium",
        message: `Rain expected around ${place}`,
        detail: `${Math.round(next24Rain)} mm possible. Adjust irrigation and fertilizer timing.`,
      });
    }

    if (maxWind >= 30) {
      alerts.push({
        type: "warning",
        severity: "Medium",
        message: `Strong wind caution in ${place}`,
        detail: `Gust window near ${Math.round(maxWind)} km/h. Delay pesticide spraying.`,
      });
    }

    if (maxHumidity >= 80 && maxTemp >= 20 && maxTemp <= 35) {
      alerts.push({
        type: "info",
        severity: "Medium",
        message: `Disease risk elevated in ${place}`,
        detail: `Humidity may reach ${Math.round(maxHumidity)}%. Scout leaves for early symptoms.`,
      });
    }

    if (!alerts.length) {
      alerts.push({
        type: "info",
        severity: "Low",
        message: `No severe weather alerts in ${place}`,
        detail: `Current ${Math.round(Number(current.temperature_2m) || maxTemp)} C, wind ${Math.round(
          Number(current.wind_speed_10m) || maxWind,
        )} km/h.`,
      });
    }

    return alerts.slice(0, 3);
  };
  const updateWeatherOutlook = (forecast) => {
    const outlookList = Array.from(document.querySelectorAll(".card--panel .list")).find((list) =>
      list.closest(".card--panel")?.querySelector("h2")?.textContent?.includes("5-Day Outlook"),
    );
    if (!outlookList) return;
    const hourly = forecast?.hourly || {};
    const times = hourly.time || [];
    const temps = hourly.temperature_2m || [];
    const rain = hourly.precipitation || [];
    const days = [];
    for (let i = 0; i < times.length && days.length < 3; i += 24) {
      const label = new Date(times[i]).toLocaleDateString(undefined, { weekday: "short" });
      const dayTemps = temps.slice(i, i + 24);
      const dayRain = sumNumber(rain.slice(i, i + 24));
      const peak = Math.round(maxNumber(dayTemps));
      const note = dayRain >= 8 ? `${Math.round(dayRain)} mm rain likely` : "Low rainfall signal";
      days.push({ label, peak, note });
    }
    outlookList.innerHTML = days
      .map(
        (day, index) => `
          <div class="list-item">
            <div class="list-item__left">
              <strong>${escapeHtml(index === 0 ? "Today" : day.label)}</strong>
              <span>${escapeHtml(`${day.peak} C peak`)}</span>
            </div>
            <div class="list-item__right">
              <span>${escapeHtml(day.note)}</span>
            </div>
          </div>
        `,
      )
      .join("");
    ensureChartCard("weather-forecast-chart", "Weather Forecast Chart", "Temperature and rainfall outlook for the next three days.");
    ensureChartCard("rainfall-trend-chart", "Rainfall Trend Graph", "Short-term precipitation signal for your current area.", ".chart-section:last-of-type");
    renderLineChart(
      "weather-forecast-chart",
      days.map((day, index) => (index === 0 ? "Today" : day.label)),
      days.map((day) => day.peak),
      "C",
      days.map((day) => Math.max(18, day.peak - 4)),
    );
    renderBarChart(
      "rainfall-trend-chart",
      days.map((day, index) => (index === 0 ? "Today" : day.label)),
      days.map((day) => Number(String(day.note).match(/\d+/)?.[0] || 0)),
      "mm",
    );
  };
  const refreshCurrentLocationAlerts = async () => {
    if (!["index.html", "weather.html"].includes(filename)) return;
    const alertPanels = Array.from(document.querySelectorAll(".card--panel")).filter((panel) => {
      const title = panel.querySelector("h2")?.textContent || "";
      return title.includes("Recent Alerts") || title.includes("Active Alerts");
    });
    alertPanels.forEach((panel) =>
      renderAlertList(panel.querySelector(".alert-list"), [
        {
          type: "info",
          message: "Getting current location alerts",
          detail: "Allow location access when your browser asks.",
        },
      ]),
    );

    const location = await currentLocationProfile();
    if (!location) {
      alertPanels.forEach((panel) =>
        renderAlertList(panel.querySelector(".alert-list"), [
          {
            type: "warning",
            message: "Current location is required for local alerts",
            detail: "Use the Location Set button and allow browser location access.",
          },
        ]),
      );
      return;
    }

    try {
      const forecast = await fetchWeatherForecast(location);
      const alerts = buildLocationAlerts(forecast, location);
      alertPanels.forEach((panel) => renderAlertList(panel.querySelector(".alert-list"), alerts));

      if (filename === "index.html") {
        const activeAlertsCard = Array.from(document.querySelectorAll(".stat-grid .card")).find(
          (card) => card.querySelector(".label")?.textContent?.trim() === "Active Alerts",
        );
        setCardValue(activeAlertsCard, String(alerts.filter((alert) => alert.severity !== "Low").length), "");
      }

      if (filename === "weather.html") {
        const cards = document.querySelectorAll(".stat-grid .card");
        const current = forecast?.current || {};
        setCardValue(cards[0], alerts[0]?.severity || "Low", alerts[0]?.message || "No severe alerts");
        setCardValue(
          cards[1],
          `${Math.round(Number(current.relative_humidity_2m) || 0)}%`,
          "Current relative humidity",
        );
        setCardValue(
          cards[2],
          `${Math.round(Number(current.wind_speed_10m) || 0)} km/h`,
          "Current wind speed",
        );
        updateWeatherOutlook(forecast);
      }
    } catch (_) {
      alertPanels.forEach((panel) =>
        renderAlertList(panel.querySelector(".alert-list"), [
          {
            type: "warning",
            message: "Weather alerts could not be refreshed",
            detail: "Check your network connection and try again.",
          },
        ]),
      );
    }
  };
  refreshCurrentLocationAlerts();

  if (filename === "index.html") {
    renderLineChart(
      "dashboard-yield-line-chart",
      ["Rabi", "Summer", "Kharif", "Late Kharif", "Rabi+"],
      [4.6, 4.9, 5.4, 5.8, 6.1],
      " t/ha",
      [4.4, 5.0, 5.2, 5.9, 6.3],
      ["Actual", "Predicted"],
    );
    renderScatterPlot(
      "dashboard-weather-yield-scatter",
      [
        { label: "24C", x: 24, y: 5.8, tone: "blue" },
        { label: "27C", x: 27, y: 6.2, tone: "green" },
        { label: "29C", x: 29, y: 6.0, tone: "green" },
        { label: "32C", x: 32, y: 5.3, tone: "amber" },
        { label: "35C", x: 35, y: 4.8, tone: "amber" },
        { label: "30C", x: 30, y: 5.7, tone: "green" },
      ],
      { xUnit: "C", yUnit: " t/ha", xTitle: "Average temperature" },
    );
    const yieldStage = document.getElementById("dashboard-yield-line-chart");
    yieldStage?.insertAdjacentHTML(
      "beforeend",
      `
        <div class="chart-metric-row">
          <div class="chart-metric"><span>Latest actual</span><strong>6.1 t/ha</strong></div>
          <div class="chart-metric"><span>Prediction gap</span><strong>+0.2 t/ha</strong></div>
        </div>
      `,
    );
    const weatherYieldStage = document.getElementById("dashboard-weather-yield-scatter");
    weatherYieldStage?.insertAdjacentHTML(
      "beforeend",
      `
        <div class="chart-metric-row">
          <div class="chart-metric"><span>Best weather band</span><strong>27-30C</strong></div>
          <div class="chart-metric"><span>Peak yield point</span><strong>6.2 t/ha</strong></div>
        </div>
      `,
    );
  }

  if (filename === "weather.html") {
    ensureChartCard("weather-forecast-chart", "Weather Forecast Chart", "Temperature and rainfall outlook for your area.");
    ensureChartCard("rainfall-trend-chart", "Rainfall Trend Graph", "Recent precipitation planning signal.", ".chart-section:last-of-type");
    renderLineChart("weather-forecast-chart", ["Today", "Day 2", "Day 3"], [34, 31, 29], "C", [28, 27, 26]);
    renderBarChart("rainfall-trend-chart", ["Today", "Day 2", "Day 3"], [0, 3, 8], "mm");
  }

  if (filename === "irrigation.html") {
    ensureChartCard("water-usage-chart", "Water Usage Pie Chart", "Estimated split of field water demand by activity.");
    renderPieChart("water-usage-chart", [
      { label: "Crop root zone", value: 45 },
      { label: "Evaporation loss", value: 30 },
      { label: "Soil recharge", value: 17 },
      { label: "Buffer reserve", value: 8 },
    ]);
  }

  authPanel.addEventListener("click", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    const action = target.dataset.auth;
    if (!action) return;
    if (action === "logout") {
      clearAuth();
      isAuthenticated = false;
      updateAuthUI();
      showToast("Logged out successfully.");
      return;
    }
    openAuthModal(action);
  });

  document.getElementById("auth-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const mode = modal.dataset.mode === "register" ? "register" : "login";
    const username = document.getElementById("auth-username").value.trim();
    const password = document.getElementById("auth-password").value.trim();
    if (!username || !password) return;
    if (mode === "register" && password.length < 6) {
      showToast("Password must be at least 6 characters.");
      return;
    }
    try {
      const endpoint = mode === "register" ? "/auth/register" : "/auth/login";
      let result;
      try {
        result = await fetchJson(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });
      } catch (err) {
        // Backward-compatible fallback where backend exposes /auth/signup but not /auth/register.
        if (mode === "register" && err instanceof Error && /404/.test(err.message)) {
          result = await fetchJson("/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
          });
        } else {
          throw err;
        }
      }
      setAuth(result.token, result.username);
      isAuthenticated = true;
      updateAuthUI();
      closeAuthModal();
      showToast(mode === "register" ? "Account created!" : "Logged in!");
      document.getElementById("auth-password").value = "";
    } catch (err) {
      const message =
        err instanceof Error && err.message ? err.message.replace(/"/g, "") : "Authentication failed. Try again.";
      showToast(message);
    }
  });

  isAuthenticated = false;
  updateAuthUI();
  ensureValidSession().finally(updateAuthUI);

  if (filename === "yield.html") {
    const form = document.getElementById("yield-form");
    if (!form) return;
    ensureChartCard("yield-prediction-chart", "Crop Yield Prediction Graph", "Predicted tonnes across baseline, current, and improved scenarios.");

    const cropYieldProfiles = {
      Rice: { baseline: 4.3, rainfall: 210, temperature: 27, ph: 6.2, humidity: 78, nitrogen: 64, phosphorus: 35, potassium: 42 },
      Wheat: { baseline: 3.4, rainfall: 115, temperature: 20, ph: 6.7, humidity: 58, nitrogen: 52, phosphorus: 31, potassium: 34 },
      Maize: { baseline: 4.8, rainfall: 140, temperature: 25, ph: 6.6, humidity: 63, nitrogen: 56, phosphorus: 32, potassium: 37 },
      Cotton: { baseline: 2.2, rainfall: 135, temperature: 27, ph: 6.7, humidity: 62, nitrogen: 50, phosphorus: 30, potassium: 40 },
      Sugarcane: { baseline: 72, rainfall: 165, temperature: 25, ph: 6.5, humidity: 73, nitrogen: 66, phosphorus: 36, potassium: 49 },
      Tomato: { baseline: 28, rainfall: 120, temperature: 23, ph: 6.5, humidity: 63, nitrogen: 55, phosphorus: 33, potassium: 42 },
      Potato: { baseline: 24, rainfall: 130, temperature: 22, ph: 6.3, humidity: 66, nitrogen: 58, phosphorus: 35, potassium: 46 },
      Soybean: { baseline: 2.7, rainfall: 110, temperature: 24, ph: 6.7, humidity: 57, nitrogen: 46, phosphorus: 30, potassium: 37 },
      Onion: { baseline: 18, rainfall: 145, temperature: 25, ph: 6.2, humidity: 69, nitrogen: 55, phosphorus: 31, potassium: 43 },
      Groundnut: { baseline: 2.4, rainfall: 110, temperature: 24, ph: 6.7, humidity: 57, nitrogen: 46, phosphorus: 30, potassium: 37 },
    };
    const getCropProfile = (crop) => cropYieldProfiles[crop] || cropYieldProfiles.Rice;
    const read = (id) => Number(document.getElementById(id)?.value ?? 0);
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    const predictYield = (input) => {
      const profile = getCropProfile(input.cropType);
      const area = Math.max(0.1, input.area);
      const rainfallScore = Math.max(0, 1 - Math.abs(input.rainfall - profile.rainfall) / Math.max(90, profile.rainfall));
      const tempScore = Math.max(0, 1 - Math.abs(input.temperature - profile.temperature) / 12);
      const phScore = Math.max(0, 1 - Math.abs(input.soilPh - profile.ph) / 3);
      const humidityScore = Math.max(0, 1 - Math.abs(input.humidity - profile.humidity) / 42);
      const nutrientScore = Math.min(
        1.2,
        (input.nitrogen / profile.nitrogen) * 0.4 +
          (input.phosphorus / profile.phosphorus) * 0.3 +
          (input.potassium / profile.potassium) * 0.3,
      );

      const multiplier =
        0.26 * rainfallScore +
        0.2 * tempScore +
        0.16 * phScore +
        0.12 * humidityScore +
        0.26 * nutrientScore;

      const yieldPerHectare = Math.max(profile.baseline * 0.35, profile.baseline * multiplier);
      const totalYield = yieldPerHectare * area;
      const confidence = Math.max(
        52,
        Math.min(96, Math.round((rainfallScore + tempScore + phScore + humidityScore) * 25)),
      );

      return {
        totalYield,
        yieldPerHectare,
        baseline: profile.baseline,
        confidence,
        rainfallImpact: Math.round((rainfallScore - 0.5) * 30),
        fertilizerImpact: Math.round((nutrientScore - 0.7) * 24),
        temperatureImpact: Math.round((tempScore - 0.6) * 20),
      };
    };

    const render = () => {
      const input = {
        cropType: document.getElementById("yield-crop")?.value || "Rice",
        area: read("area"),
        rainfall: read("rainfall"),
        temperature: read("temperature"),
        nitrogen: read("nitrogen"),
        phosphorus: read("phosphorus"),
        potassium: read("potassium"),
        humidity: read("humidity"),
        soilPh: read("soil-ph"),
      };

      const result = predictYield(input);

      setText("predicted-yield", `${result.totalYield.toFixed(2)} tonnes`);
      setText("predicted-area", `${input.cropType} for ${input.area.toFixed(1)} hectares`);
      setText("yield-per-hectare", `${result.yieldPerHectare.toFixed(2)} t/ha`);
      setText("yield-change", `${result.yieldPerHectare >= result.baseline ? "+" : ""}${((result.yieldPerHectare - result.baseline) / result.baseline * 100).toFixed(1)}% vs ${input.cropType} baseline`);
      setText("yield-confidence", `${result.confidence}%`);
      setText(
        "yield-confidence-note",
        result.confidence >= 80 ? "High signal consistency" : "Moderate confidence window",
      );

      const impact = (value) => `${value >= 0 ? "+" : ""}${value}% impact`;
      setText("impact-rainfall", impact(result.rainfallImpact));
      setText("impact-fertilizer", impact(result.fertilizerImpact));
      setText("impact-temperature", impact(result.temperatureImpact));
      setText("rainfall-note", `${Math.round(input.rainfall)} mm expected`);
      setText(
        "fertilizer-note",
        `${Math.round(input.nitrogen + input.phosphorus + input.potassium)} total NPK points`,
      );
      setText("temperature-note", `${input.temperature.toFixed(1)} C peak`);
      setText(
        "yield-note",
        `Predicted ${result.totalYield.toFixed(2)} tonnes of ${input.cropType} using crop-specific climate and nutrient targets.`,
      );
      renderLineChart(
        "yield-prediction-chart",
        ["Baseline", "Current", "Optimized"],
        [
          Math.max(0.6, result.baseline * input.area),
          result.totalYield,
          result.totalYield * 1.12,
        ],
        "t",
      );
      return { input, result };
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!getToken()) {
        openAuthModal("login");
        return;
      }
      const { input } = render();
      try {
        const apiResult = await fetchJson("/yield/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cropType: input.cropType,
            area: input.area,
            rainfall: input.rainfall,
            temperature: input.temperature,
            nitrogen: input.nitrogen,
            phosphorus: input.phosphorus,
            potassium: input.potassium,
            humidity: input.humidity,
            ph: input.soilPh,
          }),
        });
        if (typeof apiResult.confidence === "number") {
          setText("yield-confidence", `${apiResult.confidence}%`);
        }
        if (apiResult.note) {
          setText("yield-note", apiResult.note);
        }
        showToast("Yield result saved to history.");
      } catch (err) {
        showToast("Yield prediction save failed. Please try again.");
      }
    });

    document.getElementById("reset-yield")?.addEventListener("click", () => {
      form.reset();
      document.getElementById("yield-crop").value = "Rice";
      document.getElementById("area").value = "2.5";
      document.getElementById("rainfall").value = "210";
      document.getElementById("temperature").value = "28";
      document.getElementById("nitrogen").value = "65";
      document.getElementById("phosphorus").value = "38";
      document.getElementById("potassium").value = "42";
      document.getElementById("humidity").value = "72";
      document.getElementById("soil-ph").value = "6.5";
      render();
    });
    document.getElementById("yield-crop")?.addEventListener("change", render);
    render();
  }

  if (filename === "crop.html") {
    const form = document.getElementById("crop-form");
    if (!form) return;

    const read = (id) => Number(document.getElementById(id)?.value ?? 0);
    const write = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.value = String(value);
    };
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    const cropImageFiles = {
      rice: "Rice_Field.jpg",
      wheat: "Field_of_ripe_wheat_at_Willingale,_Essex,_England.jpg",
      maize: "A_field_of_maize_-_geograph.org.uk_-_231188.jpg",
      corn: "A_field_of_maize_-_geograph.org.uk_-_231188.jpg",
      cotton: "Cotton_field_kv05.jpg",
      sugarcane: "Sugarcane_field.jpg",
      soybean: "Soybean.USDA.jpg",
      soyabean: "Soybean.USDA.jpg",
      sorghum: "Sorghum_6364.jpg",
      jowar: "Sorghum_6364.jpg",
      millet: "Sorghum_6364.jpg",
      onion: "Onion_field_and_irrigation_system_-_geograph.org.uk_-_1438630.jpg",
    };
    const cropImageUrl = (crop, width = 640) => {
      const key = String(crop || "").trim().toLowerCase();
      const match = Object.entries(cropImageFiles).find(([name]) => key === name || key.includes(name));
      const file = match?.[1] || "Rice_Field.jpg";
      return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
    };
    const setCropImage = (id, crop) => {
      const img = document.getElementById(id);
      if (!img) return;
      img.src = cropImageUrl(crop);
      img.alt = `${crop || "Recommended crop"} crop`;
    };
    const applySavedSoilProfile = () => {
      const soil = loadSoilProfile();
      if (!Object.keys(soil).length) return;
      if (Number.isFinite(Number(soil.nitrogen))) write("crop-nitrogen", soil.nitrogen);
      if (Number.isFinite(Number(soil.phosphorus))) write("crop-phosphorus", soil.phosphorus);
      if (Number.isFinite(Number(soil.potassium))) write("crop-potassium", soil.potassium);
      if (Number.isFinite(Number(soil.ph))) write("crop-ph", soil.ph);
      if (Number.isFinite(Number(soil.organicMatter))) write("crop-organic-matter", soil.organicMatter);
      if (soil.soilType) write("crop-soil-type", soil.soilType);
      setText(
        "crop-note",
        `Using saved soil profile for ${farmLocation.district}, ${farmLocation.state}. Update values if needed.`,
      );
    };
    const applyAreaClimate = async () => {
      const location =
        farmLocation.latitude && farmLocation.longitude ? farmLocation : await currentLocationProfile();
      if (!location) {
        showToast("Allow current location or set your farm area first.");
        return;
      }
      const forecast = await fetchWeatherForecast(location);
      const current = forecast?.current || {};
      const hourly = forecast?.hourly || {};
      const next72Rain = sumNumber((hourly.precipitation || []).slice(0, 72));
      write("crop-temperature", Math.round((Number(current.temperature_2m) || 27) * 10) / 10);
      write("crop-humidity", Math.round(Number(current.relative_humidity_2m) || 70));
      write("crop-rainfall", Math.max(0, Math.round(next72Rain)));
      setText(
        "crop-note",
        `Climate updated for ${location.district || location.marketRegion}, ${location.state}.`,
      );
    };

    const renderResult = (result) => {
      setText("crop-primary", result.recommendedCrop);
      setCropImage("crop-primary-image", result.recommendedCrop);
      setText("crop-confidence", `Confidence: ${result.confidence}%`);
      const [alt1, alt2] = result.alternativeCrops || [];
      setText("crop-alt-1", alt1?.crop ?? "--");
      setCropImage("crop-alt-1-image", alt1?.crop || "Rice");
      setText(
        "crop-alt-1-conf",
        alt1 ? `Confidence: ${Math.round(alt1.probability * 100)}%` : "Confidence: --",
      );
      setText("crop-alt-2", alt2?.crop ?? "--");
      setCropImage("crop-alt-2-image", alt2?.crop || "Maize");
      setText(
        "crop-alt-2-conf",
        alt2 ? `Confidence: ${Math.round(alt2.probability * 100)}%` : "Confidence: --",
      );
      setText("crop-insight", result.insights || "Recommendation generated successfully.");
      setText(
        "crop-note",
        `${result.locationFit || ""} ${result.soilFit || ""}`.trim() ||
          `Recommended ${result.recommendedCrop} with ${result.confidence}% confidence.`,
      );
    };

    const submitCrop = async () => {
      const payload = {
        nitrogen: read("crop-nitrogen"),
        phosphorus: read("crop-phosphorus"),
        potassium: read("crop-potassium"),
        temperature: read("crop-temperature"),
        humidity: read("crop-humidity"),
        ph: read("crop-ph"),
        rainfall: read("crop-rainfall"),
        country: farmLocation.country,
        state: farmLocation.state,
        district: farmLocation.district,
        marketRegion: farmLocation.marketRegion,
        season: farmLocation.season,
        latitude: farmLocation.latitude,
        longitude: farmLocation.longitude,
        soilType: document.getElementById("crop-soil-type")?.value || "Loamy",
        organicMatter: read("crop-organic-matter"),
      };
      const result = await fetchJson("/crop/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      renderResult(result);
    };

    const applyPreset = (button) => {
      const setValue = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.value = String(value);
      };
      setValue("crop-nitrogen", button.dataset.n || 0);
      setValue("crop-phosphorus", button.dataset.p || 0);
      setValue("crop-potassium", button.dataset.k || 0);
      setValue("crop-temperature", button.dataset.temp || 0);
      setValue("crop-humidity", button.dataset.humidity || 0);
      setValue("crop-ph", button.dataset.ph || 0);
      setValue("crop-rainfall", button.dataset.rainfall || 0);
      setValue("crop-soil-type", document.getElementById("crop-soil-type")?.value || "Loamy");
      setValue("crop-organic-matter", document.getElementById("crop-organic-matter")?.value || "2.1");

      document.querySelectorAll(".crop-preset-btn").forEach((btn) => {
        btn.classList.remove("crop-preset-btn--active");
      });
      button.classList.add("crop-preset-btn--active");

      const cropName = button.dataset.crop || "selected crop";
      setCropImage("crop-primary-image", cropName);
      setText("crop-note", `${cropName} preset loaded. Click "Get Recommendation".`);
      showToast(`${cropName} preset applied.`);
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!getToken()) {
        openAuthModal("login");
        return;
      }
      try {
        await submitCrop();
      } catch (err) {
        showToast("Unable to save. Login and try again.");
      }
    });

    document.getElementById("reset-crop")?.addEventListener("click", () => {
      form.reset();
      document.getElementById("crop-nitrogen").value = "64";
      document.getElementById("crop-phosphorus").value = "35";
      document.getElementById("crop-potassium").value = "40";
      document.getElementById("crop-temperature").value = "27";
      document.getElementById("crop-humidity").value = "72";
      document.getElementById("crop-ph").value = "6.4";
      document.getElementById("crop-rainfall").value = "180";
      document.getElementById("crop-soil-type").value = "Loamy";
      document.getElementById("crop-organic-matter").value = "2.1";
      document.querySelectorAll(".crop-preset-btn").forEach((btn) => {
        btn.classList.remove("crop-preset-btn--active");
      });
      setText("crop-note", `Ready to recommend for ${farmLocation.district}, ${farmLocation.state}.`);
    });

    document.querySelectorAll(".crop-preset-btn").forEach((button) => {
      button.addEventListener("click", () => applyPreset(button));
    });
    document.getElementById("use-area-climate")?.addEventListener("click", async () => {
      const btn = document.getElementById("use-area-climate");
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Updating...";
      }
      try {
        await applyAreaClimate();
        showToast("Area climate applied.");
      } catch (_) {
        showToast("Unable to update area climate right now.");
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = "Use Area Climate";
        }
      }
    });
    applySavedSoilProfile();
  }

  if (filename === "soil.html") {
    if (!content) return;
    ensureChartCard("soil-nutrient-chart", "Soil Nutrient Bar Graph", "NPK, pH, and organic matter from the latest soil profile.");
    const renderSoilNutrientChart = (soil = loadSoilProfile()) => {
      renderBarChart(
        "soil-nutrient-chart",
        ["N", "P", "K", "pH x10", "OM x10"],
        [
          Number(soil.nitrogen ?? 62),
          Number(soil.phosphorus ?? 34),
          Number(soil.potassium ?? 41),
          Number(soil.ph ?? 6.5) * 10,
          Number(soil.organicMatter ?? 2.1) * 10,
        ],
      );
    };
    renderSoilNutrientChart();
    const section = document.createElement("section");
    section.className = "card card--panel";
    section.innerHTML = `
      <div class="card__header">
        <div>
          <h2>Save Soil Analysis For AI</h2>
          <p>Submit soil parameters to save analysis history for future review.</p>
        </div>
      </div>
      <form id="soil-form" class="prediction-form">
        <label>Nitrogen (kg/ha)<input type="number" id="soil-n" min="0" value="62" required /></label>
        <label>Phosphorus (kg/ha)<input type="number" id="soil-p" min="0" value="34" required /></label>
        <label>Potassium (kg/ha)<input type="number" id="soil-k" min="0" value="41" required /></label>
        <label>Soil pH<input type="number" id="soil-ph-input" min="3" max="10" step="0.1" value="6.5" required /></label>
        <label>Organic Matter (%)<input type="number" id="soil-om" min="0.1" step="0.1" value="2.1" required /></label>
        <label>Crop Type<input type="text" id="soil-crop" value="Rice" required /></label>
        <div class="prediction-actions">
          <button type="submit" class="predict-btn">Analyze & Save</button>
        </div>
      </form>
    `;
    content.insertAdjacentElement("beforeend", section);

    const form = document.getElementById("soil-form");
    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!getToken()) {
        openAuthModal("login");
        return;
      }
      try {
        const soilPayload = {
          nitrogen: Number(document.getElementById("soil-n")?.value || 0),
          phosphorus: Number(document.getElementById("soil-p")?.value || 0),
          potassium: Number(document.getElementById("soil-k")?.value || 0),
          ph: Number(document.getElementById("soil-ph-input")?.value || 6.5),
          organicMatter: Number(document.getElementById("soil-om")?.value || 1.5),
          cropType: document.getElementById("soil-crop")?.value || "Crop",
        };
        const result = await fetchJson("/soil/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(soilPayload),
        });
        saveSoilProfile({ ...soilPayload, soilType: result.soilType });
        renderSoilNutrientChart({ ...soilPayload, soilType: result.soilType });
        showToast(`Soil analysis saved (${result.soilHealth}).`);
      } catch (err) {
        showToast("Soil analysis save failed.");
      }
    });
  }

  if (filename === "market.html") {
    if (!content) return;
    ensureChartCard("market-price-chart", "Market Price Line Chart", "Historical and predicted crop prices for the selected market.");
    const setMarketText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    const formatRupees = (value) => `Rs ${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;
    const section = document.createElement("section");
    section.className = "card card--panel";
    section.innerHTML = `
      <div class="card__header">
        <div>
          <h2>Save Market Prediction For AI</h2>
          <p>Store market predictions for trend tracking and history review.</p>
        </div>
      </div>
      <form id="market-form" class="prediction-form">
        <label>Crop<input type="text" id="market-crop" value="Wheat" required /></label>
        <label>Current Price<input type="number" id="market-price" min="1" step="0.01" value="2480" required /></label>
        <label>Historical Prices (comma separated)<input type="text" id="market-history" value="2290,2360,2410,2470" required /></label>
        <label>Season
          <select id="market-season">
            <option>Kharif</option>
            <option>Rabi</option>
            <option>Zaid</option>
          </select>
        </label>
        <label>Region<input type="text" id="market-region" value="Pune" required /></label>
        <div class="prediction-actions">
          <button type="submit" class="predict-btn">Predict & Save</button>
        </div>
      </form>
    `;
    content.insertAdjacentElement("beforeend", section);
    applyLocationToPage();
    const syncCurrentMarketCard = () => {
      const crop = document.getElementById("market-crop")?.value || "Crop";
      const currentPrice = Number(document.getElementById("market-price")?.value || 2480);
      setMarketText("market-current-price", formatRupees(currentPrice));
      setMarketText("market-current-note", `${crop} per quintal`);
    };
    const loadLiveMarketPrice = async () => {
      const crop = document.getElementById("market-crop")?.value || "Wheat";
      const region = document.getElementById("market-region")?.value || farmLocation.marketRegion || "";
      setMarketText("market-current-note", `Checking live ${crop} price...`);
      const loadAttempt = async (paramsObj) => {
        const params = new URLSearchParams(paramsObj);
        const response = await fetch(`${API_BASE}/market/live-price?${params.toString()}`, {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          const raw = await response.text();
          throw new Error(raw || `HTTP ${response.status}`);
        }
        return response.json();
      };
      try {
        let live;
        try {
          live = await loadAttempt({
            crop,
            state: farmLocation.state || "",
            district: farmLocation.district || "",
            market: region,
          });
        } catch (_) {
          live = await loadAttempt({ crop });
        }
        const price = Number(live.modalPrice);
        if (Number.isFinite(price) && price > 0) {
          const cropName = live.crop || crop;
          const place = [live.market, live.district, live.state].filter(Boolean).join(", ");
          document.getElementById("market-price").value = String(Math.round(price));
          setMarketText("market-current-price", formatRupees(price));
          setMarketText(
            "market-current-note",
            `${cropName} per quintal${place ? ` at ${place}` : ""}`,
          );
          renderMarketChartFromForm();
          showToast(`Live ${cropName} price loaded from Agmarknet.`);
        }
      } catch (error) {
        syncCurrentMarketCard();
        const detail = error instanceof Error && error.message ? error.message.replace(/\s+/g, " ").slice(0, 80) : "request failed";
        setMarketText("market-current-note", `${crop} per quintal (live price unavailable: ${detail})`);
      }
    };
    const renderMarketChartFromForm = (forecast = []) => {
      const historyText = document.getElementById("market-history")?.value || "2290,2360,2410,2470";
      const history = historyText
        .split(",")
        .map((x) => Number(x.trim()))
        .filter((x) => Number.isFinite(x) && x > 0);
      const forecastPrices = forecast.map((item) => Number(item.price)).filter((x) => Number.isFinite(x) && x > 0);
      const values = history.concat(forecastPrices.length ? forecastPrices : [Number(document.getElementById("market-price")?.value || 2480)]);
      const labels = values.map((_, index) => (index < history.length ? `H${index + 1}` : `F${index - history.length + 1}`));
      renderLineChart("market-price-chart", labels, values, "");
      syncCurrentMarketCard();
    };
    renderMarketChartFromForm();
    loadLiveMarketPrice();

    const form = document.getElementById("market-form");
    document.getElementById("market-crop")?.addEventListener("change", loadLiveMarketPrice);
    document.getElementById("market-region")?.addEventListener("change", loadLiveMarketPrice);
    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!getToken()) {
        openAuthModal("login");
        return;
      }
      const historyText = document.getElementById("market-history")?.value || "";
      const historicalPrices = historyText
        .split(",")
        .map((x) => Number(x.trim()))
        .filter((x) => Number.isFinite(x) && x > 0);
      try {
        const result = await fetchJson("/market/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            crop: document.getElementById("market-crop")?.value || "Crop",
            currentPrice: Number(document.getElementById("market-price")?.value || 1),
            historicalPrices,
            season: document.getElementById("market-season")?.value || "Kharif",
            region: document.getElementById("market-region")?.value || "Region",
          }),
        });
        renderMarketChartFromForm(result.monthlyForecast || []);
        setMarketText("market-predicted-price", formatRupees(result.predictedPrice));
        setMarketText("market-trend-label", result.trend || "Stable");
        setMarketText("market-confidence-label", `${Math.round(Number(result.confidence) || 0)}%`);
        showToast(`Market prediction saved (${result.trend}).`);
      } catch (err) {
        showToast("Market prediction save failed.");
      }
    });
  }

  if (filename === "disease.html") {
    const form = document.getElementById("disease-chat-form");
    const imageInput = document.getElementById("disease-image");
    const preview = document.getElementById("disease-preview");
    const imageLabel = document.getElementById("disease-image-label");
    const response = document.getElementById("disease-chat-response");
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    const diseaseProfiles = [
      {
        name: "Leaf Blight",
        type: "Fungal",
        risk: "High",
        match: ["blight", "brown", "dry", "burn", "lesion", "spot", "spots", "rain", "humid"],
        detail: "Irregular brown lesions and quick spread after wet weather commonly indicate leaf blight.",
        treatments: [
          ["Fungicide spray", "Priority: Immediate", "Use copper or mancozeb-based mix"],
          ["Remove infected leaves", "Priority: High", "Dispose away from field"],
          ["Reduce leaf wetness", "Priority: Medium", "Avoid overhead irrigation"],
        ],
        prevention: [
          ["Improve canopy airflow", "Space plants and prune dense growth", "warning"],
          ["Rotate with non-host crop", "Break fungal lifecycle", "info"],
        ],
      },
      {
        name: "Powdery Mildew",
        type: "Fungal",
        risk: "Medium",
        match: ["white", "powder", "dust", "mildew", "grey", "gray"],
        detail: "White powdery coating on leaves usually points to mildew under warm, humid conditions.",
        treatments: [
          ["Sulfur spray", "Priority: High", "Apply during cooler hours"],
          ["Remove badly affected leaves", "Priority: Medium", "Do not compost infected material"],
          ["Improve airflow", "Priority: Medium", "Thin crowded canopy"],
        ],
        prevention: [
          ["Avoid overhead watering", "Keep leaves dry overnight", "info"],
          ["Use resistant varieties", "Reduce repeat outbreaks", "warning"],
        ],
      },
      {
        name: "Bacterial Leaf Spot",
        type: "Bacterial",
        risk: "High",
        match: ["water soaked", "watersoaked", "yellow halo", "halo", "ooze", "bacterial"],
        detail: "Water-soaked spots with yellow halos often indicate bacterial infection.",
        treatments: [
          ["Copper bactericide", "Priority: Immediate", "Spray as per label guidance"],
          ["Remove infected tissue", "Priority: High", "Sanitize tools after cutting"],
          ["Stop overhead irrigation", "Priority: High", "Reduce splash spread"],
        ],
        prevention: [
          ["Use clean seed", "Avoid carrying bacteria into new crop", "info"],
          ["Disinfect tools", "Prevent plant-to-plant transfer", "warning"],
        ],
      },
      {
        name: "Nutrient Deficiency",
        type: "Nutritional",
        risk: "Medium",
        match: ["yellow", "pale", "chlorosis", "weak", "stunted", "deficiency", "nitrogen"],
        detail: "General yellowing and weak growth can come from nitrogen or micronutrient deficiency.",
        treatments: [
          ["Run soil test", "Priority: High", "Confirm NPK and micronutrient levels"],
          ["Apply balanced fertilizer", "Priority: Medium", "Use crop-stage appropriate dose"],
          ["Check soil pH", "Priority: Medium", "Correct pH to improve uptake"],
        ],
        prevention: [
          ["Maintain soil organic matter", "Improve nutrient buffering", "info"],
          ["Split fertilizer doses", "Reduce leaching and burn risk", "warning"],
        ],
      },
      {
        name: "Pest Damage",
        type: "Pest",
        risk: "Medium",
        match: ["holes", "chewed", "insect", "larvae", "worms", "curl", "sticky", "aphid", "mites"],
        detail: "Chewed leaves, curling, sticky residue, or visible insects point toward pest pressure.",
        treatments: [
          ["Inspect underside of leaves", "Priority: Immediate", "Confirm pest stage and density"],
          ["Use neem or targeted control", "Priority: High", "Start with lower-impact treatment"],
          ["Remove heavily damaged parts", "Priority: Medium", "Limit hiding places"],
        ],
        prevention: [
          ["Use sticky traps", "Track pest movement early", "info"],
          ["Encourage beneficial insects", "Reduce repeat pest pressure", "warning"],
        ],
      },
    ];
    const iconHtml = (kind) => `
      <span class="icon ${kind === "warning" ? "icon--warning" : "icon--info"}">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="${kind === "warning" ? "M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" : "M11 7h2v2h-2V7zm0 4h2v6h-2v-6zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"}" />
        </svg>
      </span>
    `;
    const analyzeDisease = () => {
      const crop = document.getElementById("disease-crop")?.value || "Crop";
      const area = document.getElementById("disease-area")?.value || "Leaves";
      const severity = document.getElementById("disease-severity")?.value || "Mild";
      const description = document.getElementById("disease-description")?.value || "";
      const fileName = imageInput?.files?.[0]?.name || "";
      const signal = `${crop} ${area} ${severity} ${description} ${fileName}`.toLowerCase();
      const scored = diseaseProfiles
        .map((profile) => ({
          profile,
          score: profile.match.reduce((sum, word) => sum + (signal.includes(word) ? 1 : 0), 0),
        }))
        .sort((a, b) => b.score - a.score);
      const selected = scored[0].score > 0 ? scored[0].profile : diseaseProfiles[0];
      const confidence = Math.min(94, Math.max(68, 72 + scored[0].score * 5 + (fileName ? 6 : 0) + (severity === "Severe" ? 4 : 0)));
      const risk = severity === "Severe" ? "High" : selected.risk;
      setText("disease-name", selected.name);
      setText("disease-confidence", `Confidence ${confidence}%`);
      setText("disease-type", selected.type);
      setText("disease-type-note", selected.type === "Fungal" ? "Spore spread risk" : `${selected.type} stress signal`);
      setText("disease-risk", risk);
      setText("disease-risk-note", risk === "High" ? "Immediate action advised" : "Monitor and treat early");
      const treatmentList = document.getElementById("disease-treatment-list");
      if (treatmentList) {
        treatmentList.innerHTML = selected.treatments
          .map(
            ([title, priority, note]) => `
              <div class="list-item">
                <div class="list-item__left">
                  <strong>${escapeHtml(title)}</strong>
                  <span>${escapeHtml(priority)}</span>
                </div>
                <div class="list-item__right"><span>${escapeHtml(note)}</span></div>
              </div>
            `,
          )
          .join("");
      }
      const preventionList = document.getElementById("disease-prevention-list");
      if (preventionList) {
        preventionList.innerHTML = selected.prevention
          .map(
            ([title, note, kind]) => `
              <div class="alert">
                ${iconHtml(kind)}
                <div>
                  <strong>${escapeHtml(title)}</strong>
                  <span>${escapeHtml(note)}</span>
                </div>
              </div>
            `,
          )
          .join("");
      }
      if (response) {
        const keyActions = selected.treatments
          .slice(0, 3)
          .map(([title, priority, note]) => `<li><strong>${escapeHtml(title)}:</strong> ${escapeHtml(priority)} - ${escapeHtml(note)}</li>`)
          .join("");
        const preventionItems = selected.prevention
          .slice(0, 2)
          .map(([title, note]) => `<li><strong>${escapeHtml(title)}:</strong> ${escapeHtml(note)}</li>`)
          .join("");
        response.innerHTML = `
          <strong>Assessment Summary</strong>
          <p>${escapeHtml(selected.name)} is the most likely issue on ${escapeHtml(crop)} (${escapeHtml(area.toLowerCase())}). ${escapeHtml(selected.detail)} Based on the reported severity (${escapeHtml(severity.toLowerCase())}), treatment should begin immediately with targeted control and close monitoring.</p>
          <ul>
            <li><strong>Likely disease:</strong> ${escapeHtml(selected.name)}</li>
            <li><strong>Disease type:</strong> ${escapeHtml(selected.type)}</li>
            <li><strong>Confidence:</strong> ${confidence}%</li>
            <li><strong>Spread risk:</strong> ${escapeHtml(risk)}</li>
          </ul>
          <strong>Recommended Actions</strong>
          <ul>
            ${keyActions}
          </ul>
          <strong>Prevention Next</strong>
          <ul>
            ${preventionItems}
          </ul>
        `;
      }
      showToast(`Detected likely issue: ${selected.name}.`);
    };
    imageInput?.addEventListener("change", () => {
      const file = imageInput.files?.[0];
      if (!file) return;
      if (imageLabel) imageLabel.textContent = file.name;
      if (preview) {
        const url = URL.createObjectURL(file);
        preview.innerHTML = `<img src="${url}" alt="Uploaded crop issue preview" />`;
      }
    });
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      analyzeDisease();
    });
    document.getElementById("reset-disease-chat")?.addEventListener("click", () => {
      form?.reset();
      if (imageLabel) imageLabel.textContent = "Upload plant image";
      if (preview) preview.innerHTML = "<span>No image selected</span>";
      if (response) {
        response.textContent =
          "Share symptoms or upload a photo. I will estimate the issue, explain why it matches, and suggest next actions.";
      }
    });
  }

  if (filename === "history.html") {
    const table = document.getElementById("history-table");
    const emptyRow = document.getElementById("history-empty");
    const refreshButton = document.getElementById("refresh-history");
    if (!table || !emptyRow) return;

    const renderRows = (items) => {
      table.querySelectorAll(".history-row--data").forEach((row) => row.remove());
      if (!items.length) {
        emptyRow.textContent = "No crop history yet. Generate a recommendation first.";
        return;
      }
      emptyRow.textContent = "";
      items.forEach((item) => {
        const row = document.createElement("div");
        row.className = "history-row history-row--data";
        const alternatives = (item.alternativeCrops || [])
          .map((alt) => `${alt.crop} (${Math.round(alt.probability * 100)}%)`)
          .join(", ");
        row.innerHTML = `
          <span>${new Date(item.createdAt).toLocaleString()}</span>
          <span>${item.recommendedCrop}</span>
          <span>${item.confidence}%</span>
          <span>${alternatives || "--"}</span>
          <span>${Math.round(item.rainfall)} mm</span>
          <span>${item.temperature.toFixed(1)} C</span>
          <span>${item.ph.toFixed(1)}</span>
        `;
        table.appendChild(row);
      });
    };

    const loadHistory = async () => {
      emptyRow.textContent = "Loading crop history...";
      try {
        const items = await fetchJson("/crop/history");
        renderRows(items);
      } catch (err) {
        emptyRow.textContent = "Login required to view history.";
      }
    };

    refreshButton?.addEventListener("click", loadHistory);
    loadHistory();
  }

  if (filename === "access.html") {
    const table = document.getElementById("access-table");
    const emptyRow = document.getElementById("access-empty");
    const refreshButton = document.getElementById("refresh-access");
    if (!table || !emptyRow) return;

    const renderRows = (items) => {
      table.querySelectorAll(".history-row--data").forEach((row) => row.remove());
      if (!items.length) {
        emptyRow.textContent = "No access history yet.";
        return;
      }
      emptyRow.textContent = "";
      items.forEach((item) => {
        const row = document.createElement("div");
        row.className = "history-row history-row--data";
        row.innerHTML = `
          <span>${new Date(item.created_at).toLocaleString()}</span>
          <span>${item.event}</span>
          <span>--</span>
          <span>--</span>
          <span>--</span>
          <span>--</span>
          <span>--</span>
        `;
        table.appendChild(row);
      });
    };

    const loadAccess = async () => {
      emptyRow.textContent = "Loading access history...";
      try {
        const items = await fetchJson("/auth/access-history");
        renderRows(items);
      } catch (err) {
        emptyRow.textContent = "Login required to view access history.";
      }
    };

    refreshButton?.addEventListener("click", loadAccess);
    loadAccess();
  }
})();
