async function getMeals() {
  try {
    const response = await fetch(
      "https://www.themealdb.com/api/json/v1/1/search.php?s=chicken",
    );

    const data = await response.json();

    const meal = data.meals[0];

    document.getElementById("api-list").innerHTML = `
            <div class="card">
                <div class="pic">🍛</div>
                <div>
                    <h3>Nasi Goreng Kampung</h3>
                    <p>Telur mata sapi, kerupuk, acar</p>
                    <p class="price">Rp25.000</p>
                </div>
            </div>
        `;
  } catch (error) {
    console.error("API Error:", error);
  }
}

getMeals();
