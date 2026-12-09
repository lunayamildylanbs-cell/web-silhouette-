document.addEventListener("DOMContentLoaded", () => {
  // --- 0. MENÚ MÓVIL Y RESALTADO DE SECCIÓN ACTIVA ---
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  const navAnchors = navLinks ? Array.from(navLinks.querySelectorAll("a")) : [];

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const abierto = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(abierto));
    });

    navAnchors.forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const secciones = navAnchors
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  function actualizarNavActiva() {
    const scrollPos = window.scrollY + 140;
    let actualId = "";

    for (const sec of secciones) {
      if (scrollPos >= sec.offsetTop && scrollPos < sec.offsetTop + sec.offsetHeight) {
        actualId = `#${sec.id}`;
        break;
      }
    }

    navAnchors.forEach((a) => {
      a.classList.toggle("active", a.getAttribute("href") === actualId);
    });
  }

  window.addEventListener("scroll", actualizarNavActiva, { passive: true });
  actualizarNavActiva();

  // --- 1. REPRODUCTOR WEBGL (CON SOPORTE PARA ARCHIVOS DIVIDIDOS POR PARTES) ---
  const webglContainer = document.getElementById("webglContainer");
  const webglFrame = document.getElementById("webglFrame");
  const btnLaunch = document.getElementById("btnLaunchWebGL");
  const btnReload = document.getElementById("btnReloadWebGL");
  const btnFullscreen = document.getElementById("btnFullscreen");
  const webglStatus = document.getElementById("webglStatus");

  let objectUrlActual = null;
  let cargandoJuego = false;

  function liberarBlobAnterior() {
    if (objectUrlActual) {
      URL.revokeObjectURL(objectUrlActual);
      objectUrlActual = null;
    }
  }

  async function cargarArchivoDesdeManifiesto(urlManifiesto, onProgreso) {
    const respManifiesto = await fetch(urlManifiesto);
    if (!respManifiesto.ok) {
      throw new Error(`Error al cargar manifiesto (${respManifiesto.status})`);
    }

    const manifiesto = await respManifiesto.json();
    const baseUrl = urlManifiesto.substring(0, urlManifiesto.lastIndexOf("/") + 1);
    const chunks = [];
    let bytesDescargados = 0;

    for (let i = 0; i < manifiesto.partes.length; i++) {
      const urlParte = `${baseUrl}${manifiesto.partes[i]}`;
      const respParte = await fetch(urlParte);
      if (!respParte.ok) {
        throw new Error(`Error al descargar parte ${manifiesto.partes[i]} (${respParte.status})`);
      }

      const buffer = await respParte.arrayBuffer();
      chunks.push(buffer);
      bytesDescargados += buffer.byteLength;

      if (typeof onProgreso === "function" && manifiesto.tamanoTotalBytes > 0) {
        const pct = Math.min(100, Math.round((bytesDescargados / manifiesto.tamanoTotalBytes) * 100));
        onProgreso(pct, i + 1, manifiesto.partes.length);
      }
    }

    const blob = new Blob(chunks, { type: "application/octet-stream" });
    return URL.createObjectURL(blob);
  }

  async function lanzarOActualizarJuego(esReinicio = false) {
    if (cargandoJuego) return;

    const manifestUrl =
      webglFrame.getAttribute("data-manifest") ||
      webglContainer.getAttribute("data-manifest");
    const directUrl = webglFrame.getAttribute("data-src");

    webglContainer.classList.add("active");
    btnReload.disabled = false;
    btnFullscreen.disabled = false;

    if (manifestUrl) {
      cargandoJuego = true;
      btnLaunch.disabled = true;
      btnReload.disabled = true;

      try {
        liberarBlobAnterior();
        webglStatus.textContent = esReinicio
          ? "Estado: Reensamblando partes para reiniciar misión..."
          : "Estado: Descargando partes del juego (0%)...";

        const blobUrl = await cargarArchivoDesdeManifiesto(manifestUrl, (pct, parteActual, totalPartes) => {
          webglStatus.textContent = `Estado: Cargando partes ${parteActual}/${totalPartes} (${pct}%)...`;
        });

        objectUrlActual = blobUrl;

        if (directUrl && directUrl.includes("{BLOB_URL}")) {
          webglFrame.src = directUrl.replace("{BLOB_URL}", encodeURIComponent(blobUrl));
        } else if (directUrl) {
          webglFrame.src = directUrl;
        } else {
          webglFrame.src = blobUrl;
        }

        webglFrame.focus();
        webglStatus.textContent = "Estado: Juego cargado — haz clic dentro para capturar el ratón";
      } catch (err) {
        console.error(err);
        webglStatus.textContent = `Estado: Error al cargar las partes — ${err.message}`;
      } finally {
        cargandoJuego = false;
        btnLaunch.disabled = false;
        btnReload.disabled = false;
      }
      return;
    }

    if (!directUrl) return;
    webglFrame.src = directUrl;
    webglFrame.focus();
    webglStatus.textContent = esReinicio
      ? "Estado: Reiniciando misión..."
      : "Estado: Juego cargado — haz clic dentro para capturar el ratón";

    if (esReinicio) {
      setTimeout(() => {
        if (!cargandoJuego) {
          webglStatus.textContent = "Estado: Juego activo en navegador";
        }
      }, 1200);
    }
  }

  btnLaunch.addEventListener("click", () => {
    lanzarOActualizarJuego(false);
  });

  btnReload.addEventListener("click", () => {
    if (!webglFrame.src && !webglFrame.getAttribute("data-manifest")) return;
    lanzarOActualizarJuego(true);
  });

  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      if (webglContainer.requestFullscreen) {
        webglContainer.requestFullscreen();
      } else if (webglContainer.webkitRequestFullscreen) {
        webglContainer.webkitRequestFullscreen();
      }
      webglFrame.focus();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  });

  window.addEventListener("beforeunload", liberarBlobAnterior);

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

  // --- 3. VISOR MODAL PARA EL GDD (PDF) ---
  const pdfModal = document.getElementById("pdfModal");
  const pdfFrame = document.getElementById("pdfFrame");
  const pdfModalClose = document.getElementById("pdfModalClose");
  const pdfModalExternal = document.getElementById("pdfModalExternal");
  const btnOpenGdd = document.getElementById("btnOpenGdd");
  const btnPreviewGdd = document.getElementById("btnPreviewGdd");

  const cerrarPdfModal = () => {
    if (!pdfModal) return;
    pdfModal.classList.remove("open");
    pdfModal.setAttribute("aria-hidden", "true");
    if (pdfFrame) pdfFrame.src = "";
  };

  if (btnPreviewGdd && btnOpenGdd && pdfModal && pdfFrame) {
    btnPreviewGdd.addEventListener("click", () => {
      const pdfUrl = btnOpenGdd.getAttribute("href");
      pdfFrame.src = pdfUrl;
      if (pdfModalExternal) pdfModalExternal.href = pdfUrl;
      pdfModal.classList.add("open");
      pdfModal.setAttribute("aria-hidden", "false");
    });
  }

  if (pdfModalClose) {
    pdfModalClose.addEventListener("click", cerrarPdfModal);
  }

  if (pdfModal) {
    pdfModal.addEventListener("click", (e) => {
      if (e.target === pdfModal) cerrarPdfModal();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (lightbox.classList.contains("open")) cerrarLightbox();
      if (pdfModal && pdfModal.classList.contains("open")) cerrarPdfModal();
    }
  });
});