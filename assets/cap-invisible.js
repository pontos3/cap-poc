document.addEventListener("DOMContentLoaded", function () {
  var scriptTag = document.querySelector("script[data-endpoint]");
  var apiEndpoint = scriptTag ? scriptTag.getAttribute("data-endpoint") : "";

  var form = document.getElementById("contact-form");
  var tokenInput = document.getElementById("cap-token");
  var submitBtn = document.getElementById("submit-btn");

  // Initialisation de Cap en mode invisible
  var cap = new Cap({
    apiEndpoint: apiEndpoint
  });

  form.addEventListener("submit", async function (event) {
    // Si le jeton est déjà résolu, on laisse le formulaire s'envoyer normalement
    if (tokenInput.value) {
      return;
    }

    // Sinon, on bloque temporairement l'envoi le temps de résoudre la preuve de travail
    event.preventDefault();
    submitBtn.disabled = true;
    var originalLabel = submitBtn.value;
    submitBtn.value = "Vérification en cours...";

    try {
      var result = await cap.solve();
      if (result && result.success && result.token) {
        tokenInput.value = result.token;
        form.submit();
      } else {
        alert("Échec de la vérification anti-bot. Veuillez réessayer.");
        submitBtn.disabled = false;
        submitBtn.value = originalLabel;
      }
    } catch (err) {
      alert("Erreur technique lors de la vérification anti-bot.");
      submitBtn.disabled = false;
      submitBtn.value = originalLabel;
    }
  });
});
