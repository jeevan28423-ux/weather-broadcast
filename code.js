let searchBox = document.getElementsByClassName("search-box");
let city = document.getElementById("city-name");
let temperature = document.getElementById("temperature-value");
let weatherCondition = document.getElementById("weather-value");
let humidity = document.getElementById("humidity-value");
let wind = document.getElementById("wind-value");
let container = document.getElementsByClassName("image");
let cityInput = document.getElementById("city-input");
let weatherImages = document.querySelectorAll(".image img");
let searchButton = document.getElementById("search-button");
searchButton.addEventListener("click", function () {
  console.log("button-clicked");
});
searchButton.addEventListener("click", function () {
  city.textContent = cityInput.value;

  fetch(
    "https://geocoding-api.open-meteo.com/v1/search?name=" + cityInput.value,
  )
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      let latitude = data.results[0].latitude;
      let longitude = data.results[0].longitude;

      fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=" +
          latitude +
          "&longitude=" +
          longitude +
          "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
      )
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {
          temperature.textContent = data.current.temperature_2m;
          humidity.textContent = data.current.relative_humidity_2m;
          wind.textContent = data.current.wind_speed_10m;

          console.log(data.current.weather_code);

          weatherImages.forEach(function (image) {
            image.style.display = "none";
          });
          if (data.current.weather_code === 0) {
            weatherCondition.textContent = "Clear Sky";

            if (data.current.is_day === 1) {
              weatherImages[0].style.display = "block";
            } else {
              weatherImages[7].style.display = "block";
            }
          } else if (
            data.current.weather_code >= 1 &&
            data.current.weather_code <= 3
          ) {
            weatherCondition.textContent = "Cloudy";
            weatherImages[1].style.display = "block";
          } else if (
            data.current.weather_code >= 45 &&
            data.current.weather_code <= 48
          ) {
            weatherCondition.textContent = "Fog";
            weatherImages[2].style.display = "block";
          } else if (
            data.current.weather_code >= 51 &&
            data.current.weather_code <= 67
          ) {
            weatherCondition.textContent = "Rain";
            weatherImages[3].style.display = "block";
          } else if (
            data.current.weather_code >= 71 &&
            data.current.weather_code <= 77
          ) {
            weatherCondition.textContent = "Snow";
            weatherImages[5].style.display = "block";
          } else if (
            data.current.weather_code >= 80 &&
            data.current.weather_code <= 82
          ) {
            weatherCondition.textContent = "Rain Showers";
            weatherImages[3].style.display = "block";
          } else if (
            data.current.weather_code >= 95 &&
            data.current.weather_code <= 99
          ) {
            weatherCondition.textContent = "Thunderstorm";
            weatherImages[6].style.display = "block";
          }
        });
    });
});
