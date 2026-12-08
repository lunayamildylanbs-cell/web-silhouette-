document.addEventListener("DOMContentLoaded", () => {
  // --- 1. REPRODUCTOR WEBGL ---
  const webglContainer = document.getElementById("webglContainer");
  const webglFrame = document.getElementById("webglFrame");
  const btnLaunch = document.getElementById("btnLaunchWebGL");
  const btnReload = document.getElementById("btnReloadWebGL");
  const btnFullscreen = document.getElementById("btnFullscreen");
  const webglStatus = document.getElementById("webglStatus");

  btnLaunch.addEventListener("click", () => {
    const gameUrl = webglFrame.getAttribute("data-src");
    webglFrame.src = gameUrl;
    webglContainer.classList.add("active");
    btnReload.disabled = false;
    btnFullscreen.disabled = false;
    webglStatus.textContent = "Estado: Juego cargado — haz clic dentro para capturar el ratón";
  });

  btnReload.addEventListener("click", () => {
    if (!webglFrame.src) return;
    webglFrame.src = webglFrame.getAttribute("data-src");
    webglStatus.textContent = "Estado: Reiniciando misión...";
    setTimeout(() => {
      webglStatus.textContent = "Estado: Juego activo en navegador";
    }, 1200);
  });

  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      if (webglContainer.requestFullscreen) {
        webglContainer.requestFullscreen();
      } else if (webglContainer.webkitRequestFullscreen) {
        webglContainer.webkitRequestFullscreen();
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  });

  // --- 2. LIGHTBOX PARA AMPLIAR IMÁGENES ---
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");

  document.querySelectorAll(".zoomable").forEach((img) => {
    img.addEventListener("click", () => {
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightboxCaption.textContent = img.alt;
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
    });
  });

  const cerrarLightbox = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.src = "";
  };

  lightboxClose.addEventListener("click", cerrarLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) cerrarLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("open")) {
      cerrarLightbox();
    }
  });
});