const API = "https://disease.sh/v3/covid-19";
let countries = [];
let globalData;
let map;
let compareList = [];
let compareChart = null;
// NAV
function goPage(id, btn){
    document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
    document.getElementById("page-"+id).classList.add("active");
}

function updateLiveTimestamp() {
    const now = new Date();
    const timeString = now.toTimeString().split(' ')[0];
    const updateElem = document.getElementById('last-update');
    if (updateElem) {
        updateElem.textContent = `Mis à jour : ${timeString}`;
    }
}
// LOAD DATA
async function load(){
    const g = await fetch(API+"/all").then(r=>r.json());
    const c = await fetch(API+"/countries?sort=cases").then(r=>r.json());
    globalData = g;
    countries = c;
    updateLiveTimestamp();
    renderOverview();
    initMap();
    renderTrend();
    populateSelect();
}
function renderOverview(){
    document.getElementById("stats").innerHTML = `
    <p class="cas">Cas: ${globalData.cases}</p>
    <p class="deces">Décès: ${globalData.deaths}</p>
    <p class="guerisons">Guérisons: ${globalData.recovered}</p>
    `;
    //top 10
    const top = countries.slice(0,10);
    document.getElementById("top").innerHTML =
    top.map((c, index) =>
        `<span class="index">${index + 1}.</span> <span class="nom">${c.country}</span> : <span class="nombre">${c.cases.toLocaleString()}</span>`).join("<br>");
    // donut
    new Chart(document.getElementById("donut"),{
        type:"doughnut",
        data:{
            labels:["Décès","Guérisons","Actifs"],
            datasets:[{
                data:[globalData.deaths,globalData.recovered,globalData.active],
                backgroundColor:["#6d1207","#015f28","#f1c40f"],
                borderColor:"#fff"
            }]
        }
    });
}
// MAP
function initMap(){
    map = L.map("map").setView([20,0],2);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(map);
    countries.slice(0,100).forEach(c=>{
        if(!c.countryInfo.lat) return;
        const radiusSize = Math.sqrt(c.cases) * 100;
        L.circle([c.countryInfo.lat,c.countryInfo.long],{
            fillOpacity: 0.4,
            weight: 1,
            radius: radiusSize
        }).addTo(map).bindPopup(c.country);
    });
}
// TRENDS
async function renderTrend(){
    const h = await fetch(API+"/historical/all?lastdays=30").then(r=>r.json());
    const labels = Object.keys(h.cases);
    const data = Object.values(h.cases);
    new Chart(document.getElementById("trend"),{
        type:"line",
        data:{labels,datasets:[{label:"Cases",data}]}
    });
}
// COMPARE
function populateSelect(){

    const sel = document.getElementById("countrySelect");

    sel.innerHTML = countries
        .map(c => `<option value="${c.country}">${c.country}</option>`)
        .join("");
}



function addCountry(){

    const name = document.getElementById("countrySelect").value;

    console.log("selected:", name);

    const c = countries.find(x => x.country === name);

    console.log("found country:", c);

    if(!c){
        alert("country not found");
        return;
    }

    compareList.push(c);

    console.log(compareList);

    renderCompare();
}



function renderCompare(){

    // destroy old chart
    if(compareChart){
        compareChart.destroy();
    }

    compareChart = new Chart(
        document.getElementById("compareChart"),
        {
            type:"bar",

            data:{
                labels:["Cases","Deaths","Recovered"],

                datasets: compareList.map(c => ({
                    label:c.country,
                    data:[c.cases,c.deaths,c.recovered]
                }))
            }
        }
    );



    document.getElementById("compareTable").innerHTML =
        compareList
            .map(c => `${c.country} - ${c.cases}`)
            .join("<br>");
}

// EXPORT PDF
function exportPDF(){

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Title
    doc.setFontSize(18);
    doc.text("Health Report", 10, 10);

    doc.setFontSize(12);

    // Global stats
    doc.text("GLOBAL STATISTICS", 10, 25);
    doc.text("Cases: " + globalData.cases, 10, 35);
    doc.text("Deaths: " + globalData.deaths, 10, 43);
    doc.text("Recovered: " + globalData.recovered, 10, 51);
    doc.text("Active: " + globalData.active, 10, 59);

    // Mortality rate (calculated)
    const deathRate = ((globalData.deaths / globalData.cases) * 100).toFixed(2);
    doc.text("Death Rate: " + deathRate + "%", 10, 67);

    // Top countries
    doc.text("TOP COUNTRIES (Cases)", 10, 80);

    countries.slice(0, 10).forEach((c, i) => {
        doc.text(
            `${i+1}. ${c.country} - ${c.cases}`,
            10,
            90 + i * 8
        );
    });

    // Save file
    doc.save("health_report.pdf");
}

load();
