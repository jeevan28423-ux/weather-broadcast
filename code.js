const form = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchButton = document.getElementById("search-button");
const locationButton = document.getElementById("location-button");
const recentBox = document.getElementById("recent");
const recentList = document.getElementById("recent-list");
const clearRecentButton = document.getElementById("clear-recent");
const statusText = document.getElementById("status");
const result = document.getElementById("result");
const weatherIcon = document.getElementById("weather-icon");
const cityName = document.getElementById("city-name");
const temperature = document.getElementById("temperature-value");
const weatherCondition = document.getElementById("weather-value");
const highLow = document.getElementById("high-low-value");
const feelsLike = document.getElementById("feels-like-value");
const humidity = document.getElementById("humidity-value");
const wind = document.getElementById("wind-value");
const forecastList = document.getElementById("forecast-list");
const unitButtons = document.querySelectorAll("[data-unit]");

const RECENT_KEY = "weather-recent";
const UNIT_KEY = "weather-unit";
const MAX_RECENT = 5;

const WEATHER_CODES = {
  0: { label: "Clear sky", day: "day_clear.png", night: "night_half_moon_clear.png" },
  1: { label: "Mainly clear", day: "day_clear.png", night: "night_half_moon_clear.png" },
  2: { label: "Partly cloudy", day: "cloudy.png", night: "cloudy.png" },
  3: { label: "Overcast", day: "cloudy.png", night: "cloudy.png" },
  45: { label: "Fog", day: "fog.png", night: "fog.png" },
  48: { label: "Rime fog", day: "fog.png", night: "fog.png" },
  51: { label: "Light drizzle", day: "rain.png", night: "rain.png" },
  53: { label: "Drizzle", day: "rain.png", night: "rain.png" },
  55: { label: "Heavy drizzle", day: "rain.png", night: "rain.png" },
  56: { label: "Freezing drizzle", day: "rain.png", night: "rain.png" },
  57: { label: "Heavy freezing drizzle", day: "rain.png", night: "rain.png" },
  61: { label: "Light rain", day: "rain.png", night: "rain.png" },
  63: { label: "Rain", day: "rain.png", night: "rain.png" },
  65: { label: "Heavy rain", day: "rain.png", night: "rain.png" },
  66: { label: "Freezing rain", day: "rain.png", night: "rain.png" },
  67: { label: "Heavy freezing rain", day: "rain.png", night: "rain.png" },
  71: { label: "Light snow", day: "snow.png", night: "snow.png" },
  73: { label: "Snow", day: "snow.png", night: "snow.png" },
  75: { label: "Heavy snow", day: "snow.png", night: "snow.png" },
  77: { label: "Snow grains", day: "snow.png", night: "snow.png" },
  80: { label: "Light rain showers", day: "day_rain.png", night: "day_rain.png" },
  81: { label: "Rain showers", day: "day_rain.png", night: "day_rain.png" },
  82: { label: "Heavy rain showers", day: "day_rain.png", night: "day_rain.png" },
  85: { label: "Snow showers", day: "snow.png", night: "snow.png" },
  86: { label: "Heavy snow showers", day: "snow.png", night: "snow.png" },
  95: { label: "Thunderstorm", day: "rain_thunder.png", night: "rain_thunder.png" },
  96: { label: "Thunderstorm with hail", day: "rain_thunder.png", night: "rain_thunder.png" },
  99: { label: "Thunderstorm with heavy hail", day: "rain_thunder.png", night: "rain_thunder.png" },
};

const UNKNOWN_WEATHER = {
  label: "Unknown",
  day: "cloudy.png",
  night: "cloudy.png",
};

let latestRequest = 0;
let currentData = null;
let unit = readUnit();

function readUnit() {
  try {
    return localStorage.getItem(UNIT_KEY) === "f" ? "f" : "c";
  } catch (error) {
    return "c";
  }
}

function saveUnit() {
  try {
    localStorage.setItem(UNIT_KEY, unit);
  } catch (error) {}
}

function readRecent() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_KEY));

    if (!Array.isArray(saved)) return [];

    return saved.filter(function (place) {
      return (
        place &&
        typeof place.name === "string" &&
        typeof place.latitude === "number" &&
        typeof place.longitude === "number"
      );
    });
  } catch (error) {
    return [];
  }
}

function writeRecent(list) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch (error) {}
}

function placeKey(place) {
  return place.name + "|" + (place.country || "");
}

function saveRecent(place) {
  const entry = {
    name: place.name,
    country: place.country || "",
    latitude: place.latitude,
    longitude: place.longitude,
  };

  const list = readRecent().filter(function (item) {
    return placeKey(item) !== placeKey(entry);
  });

  list.unshift(entry);
  writeRecent(list.slice(0, MAX_RECENT));
  renderRecent();
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

function renderRecent() {
  const list = readRecent();

  recentList.replaceChildren();
  recentBox.hidden = list.length === 0;

  list.forEach(function (place) {
    const chip = createElement("button", "chip", place.name);

    chip.type = "button";
    chip.title = place.country ? place.name + ", " + place.country : place.name;

    chip.addEventListener("click", function () {
      cityInput.value = place.name;
      run(async function (isCurrent) {
        if (await loadPlace(place, isCurrent)) saveRecent(place);
      });
    });

    recentList.appendChild(chip);
  });
}

function setStatus(message, isError) {
  statusText.textContent = message;
  statusText.hidden = !message;
  statusText.classList.toggle("error", Boolean(isError));
}

function setBusy(busy) {
  searchButton.disabled = busy;
  locationButton.disabled = busy;
}

async function fetchJson(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Request failed");
  }

  return response.json();
}

function lookup(code) {
  return WEATHER_CODES[code] || UNKNOWN_WEATHER;
}

function formatTemp(celsius) {
  const value = unit === "f" ? (celsius * 9) / 5 + 32 : celsius;

  return Math.round(value) + "°";
}

function formatWind(kmh) {
  if (unit === "f") return Math.round(kmh * 0.621371) + " mph";

  return Math.round(kmh) + " km/h";
}

function weekday(dateString) {
  return new Date(dateString + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short",
  });
}

function renderForecast(daily) {
  forecastList.replaceChildren();

  daily.time.forEach(function (date, index) {
    const weather = lookup(daily.weather_code[index]);

    const row = createElement("li", "day");
    const name = createElement("span", "day-name", index === 0 ? "Today" : weekday(date));

    const icon = createElement("img", "day-icon");
    icon.src = "./images/" + weather.day;
    icon.alt = "";

    const label = createElement("span", "day-label", weather.label);

    const range = createElement("span", "day-range");
    range.appendChild(createElement("strong", "", formatTemp(daily.temperature_2m_max[index])));
    range.appendChild(createElement("span", "day-low", formatTemp(daily.temperature_2m_min[index])));

    row.append(name, icon, label, range);
    forecastList.appendChild(row);
  });
}

function render() {
  if (!currentData) return;

  const place = currentData.place;
  const current = currentData.current;
  const daily = currentData.daily;

  const weather = lookup(current.weather_code);
  const imageFile = current.is_day === 1 ? weather.day : weather.night;

  cityName.textContent = place.country ? place.name + ", " + place.country : place.name;
  temperature.textContent = formatTemp(current.temperature_2m) + (unit === "f" ? "F" : "C");
  weatherCondition.textContent = weather.label;
  highLow.textContent =
    "H " + formatTemp(daily.temperature_2m_max[0]) + "  ·  L " + formatTemp(daily.temperature_2m_min[0]);

  feelsLike.textContent = formatTemp(current.apparent_temperature);
  humidity.textContent = Math.round(current.relative_humidity_2m) + "%";
  wind.textContent = formatWind(current.wind_speed_10m);

  weatherIcon.src = "./images/" + imageFile;
  weatherIcon.alt = weather.label;

  renderForecast(daily);

  unitButtons.forEach(function (button) {
    const active = button.dataset.unit === unit;

    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  setStatus("");
  result.hidden = false;
}

async function loadPlace(place, isCurrent) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: 7,
  });

  const data = await fetchJson("https://api.open-meteo.com/v1/forecast?" + params.toString());

  if (!isCurrent()) return false;

  currentData = { place: place, current: data.current, daily: data.daily };
  render();

  return true;
}

async function run(task) {
  const requestId = ++latestRequest;

  function isCurrent() {
    return requestId === latestRequest;
  }

  setStatus("Loading...");
  result.hidden = true;
  setBusy(true);

  try {
    await task(isCurrent);
  } catch (error) {
    if (!isCurrent()) return;

    setStatus("Could not load the weather. Check your internet and try again.", true);
  } finally {
    if (isCurrent()) setBusy(false);
  }
}

async function searchCity(query, isCurrent) {
  const geoData = await fetchJson(
    "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(query) +
      "&count=1&language=en&format=json"
  );

  if (!isCurrent()) return;

  if (!geoData.results || geoData.results.length === 0) {
    setStatus("City not found. Check the spelling and try again.", true);
    return;
  }

  const place = geoData.results[0];

  if (await loadPlace(place, isCurrent)) saveRecent(place);
}

function getPosition() {
  return new Promise(function (resolve, reject) {
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
  });
}

form.addEventListener("submit", function (event) {
  event.preventDefault();

  const query = cityInput.value.trim();

  if (!query) {
    setStatus("Please type a city name.", true);
    return;
  }

  run(function (isCurrent) {
    return searchCity(query, isCurrent);
  });
});

locationButton.addEventListener("click", function () {
  if (!navigator.geolocation) {
    setStatus("Location is not supported in this browser.", true);
    return;
  }

  run(async function (isCurrent) {
    let position;

    try {
      position = await getPosition();
    } catch (error) {
      if (isCurrent()) {
        setStatus("Could not get your location. Allow location access and try again.", true);
      }
      return;
    }

    if (!isCurrent()) return;

    await loadPlace(
      {
        name: "Your location",
        country: "",
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      },
      isCurrent
    );
  });
});

unitButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    unit = button.dataset.unit === "f" ? "f" : "c";
    saveUnit();
    render();
  });
});

clearRecentButton.addEventListener("click", function () {
  writeRecent([]);
  renderRecent();
});

renderRecent();