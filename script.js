const apiKey = "b02684a97fb4d1ec756c72d7e169d58d"; // Replace with your OpenWeather API key

const searchBtn = document.getElementById("search-btn");
const cityInput = document.getElementById("city-input");
const weatherInfo = document.getElementById("weather-info");
const forecastContainer = document.getElementById("forecast-container");
const recentList = document.getElementById("recent-list");
const locationBtn = document.getElementById("location-btn");
const themeToggle = document.getElementById("theme-toggle");
let tempChart;

let recentCities = JSON.parse(localStorage.getItem("recentCities")) || [];

function renderRecent() {
  recentList.innerHTML = "";
  recentCities.slice(-5).reverse().forEach(city => {
    const li = document.createElement("li");
    li.textContent = city;
    li.onclick = () => getWeather(city);
    recentList.appendChild(li);
  });
}

async function getWeather(city) {
  if (!city) return alert("Please enter a city name!");

  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=metric`;

  try {
    const [currentRes, forecastRes] = await Promise.all([
      fetch(currentUrl),
      fetch(forecastUrl)
    ]);

    const currentData = await currentRes.json();
    const forecastData = await forecastRes.json();

    if (currentData.cod !== 200) {
      weatherInfo.innerHTML = `<p>❌ City not found</p>`;
      return;
    }

    displayCurrentWeather(currentData);
    displayForecast(forecastData);
    drawChart(forecastData);
    updateRecent(city);
  } catch (error) {
    weatherInfo.innerHTML = `<p>⚠️ Error fetching weather data</p>`;
    console.error(error);
  }
}

function displayCurrentWeather(data) {
  const { name, main, weather } = data;
  weatherInfo.innerHTML = `
    <h3>${name}</h3>
    <p>🌡️ Temperature: ${main.temp}°C</p>
    <p>💧 Humidity: ${main.humidity}%</p>
    <p>☁️ Condition: ${weather[0].description}</p>
    <img src="https://openweathermap.org/img/wn/${weather[0].icon}@2x.png" alt="icon">
  `;
}

function displayForecast(data) {
  forecastContainer.innerHTML = "";
  const daily = {};

  data.list.forEach(item => {
    const date = item.dt_txt.split(" ")[0];
    if (!daily[date] && item.dt_txt.includes("12:00:00")) {
      daily[date] = item;
    }
  });

  Object.values(daily).slice(0, 5).forEach(day => {
    const { dt_txt, main, weather } = day;
    const date = new Date(dt_txt).toDateString();
    const div = document.createElement("div");
    div.className = "forecast-day";
    div.innerHTML = `
      <p>${date}</p>
      <img src="https://openweathermap.org/img/wn/${weather[0].icon}.png" alt="icon">
      <p>${main.temp}°C</p>
      <p>${weather[0].main}</p>
    `;
    forecastContainer.appendChild(div);
  });
}

function drawChart(data) {
  const temps = data.list.filter(i => i.dt_txt.includes("12:00:00")).slice(0, 5);
  const labels = temps.map(i => new Date(i.dt_txt).toDateString());
  const values = temps.map(i => i.main.temp);

  const ctx = document.getElementById("tempChart").getContext("2d");
  if (tempChart) tempChart.destroy();
  tempChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Daily Avg Temp (°C)",
        data: values,
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56,189,248,0.2)",
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      scales: {
        y: { beginAtZero: false }
      }
    }
  });
}

function updateRecent(city) {
  if (!recentCities.includes(city)) {
    recentCities.push(city);
    localStorage.setItem("recentCities", JSON.stringify(recentCities));
  }
  renderRecent();
}

// 🌗 Theme Toggle
themeToggle.onclick = () => {
  document.body.classList.toggle("light");
  localStorage.setItem("theme", document.body.classList.contains("light") ? "light" : "dark");
};

// Apply saved theme
if (localStorage.getItem("theme") === "light") {
  document.body.classList.add("light");
}

// 📍 Get Weather by Geolocation
locationBtn.onclick = () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`;
      const res = await fetch(url);
      const data = await res.json();
      getWeather(data.name);
    }, () => alert("Location access denied."));
  } else {
    alert("Geolocation not supported.");
  }
};

searchBtn.onclick = () => getWeather(cityInput.value.trim());
renderRecent();
