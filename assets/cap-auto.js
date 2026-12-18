document.addEventListener("DOMContentLoaded", function () {
  var form = document.getElementById("contact-form");
  var widget = document.getElementById("cap-widget");
  var submitBtn = document.getElementById("submit-btn");

  form.addEventListener("submit", async function (event) {
    // Si le widget détient déjà un jeton valide, on laisse le formulaire partir
    if (widget && widget.token) {
      return;
    }

    event.preventDefault();
    submitBtn.disabled = true;
    var originalLabel = submitBtn.value;
    submitBtn.value = "Vérification automatique...";

    try {
      var result = await widget.solve();
      if (result && result.success && result.token) {
        form.submit();
      } else {
        submitBtn.disabled = false;
        submitBtn.value = originalLabel;
      }
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.value = originalLabel;
    }
  });
});
