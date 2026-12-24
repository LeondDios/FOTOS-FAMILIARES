(() => {
  // 1. Nieve suave en canvas
  const canvas = document.getElementById("snow-canvas");
  const ctx = canvas.getContext("2d");
  const toggleSnowBtn = document.getElementById("toggle-snow");
  let snowActive = true;
  let flakes = [];
  let animId = null;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createFlakes() {
    const count = Math.min(70, Math.floor(window.innerWidth / 20));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.4 + 0.8,
      speedY: Math.random() * 0.7 + 0.35,
      speedX: (Math.random() - 0.5) * 0.35,
      alpha: Math.random() * 0.45 + 0.25,
    }));
  }

  function drawSnow() {
    if (!snowActive) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const f of flakes) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.fill();

      f.y += f.speedY;
      f.x += f.speedX;

      if (f.y > canvas.height) {
        f.y = -5;
        f.x = Math.random() * canvas.width;
      }
      if (f.x > canvas.width) f.x = 0;
      if (f.x < 0) f.x = canvas.width;
    }

    animId = requestAnimationFrame(drawSnow);
  }

  resizeCanvas();
  createFlakes();
  drawSnow();

  window.addEventListener("resize", () => {
    resizeCanvas();
    createFlakes();
  });

  toggleSnowBtn.addEventListener("click", () => {
    snowActive = !snowActive;
    toggleSnowBtn.classList.toggle("off", !snowActive);
    canvas.classList.toggle("paused", !snowActive);
    if (snowActive) {
      drawSnow();
    } else if (animId) {
      cancelAnimationFrame(animId);
    }
  });

  // 2. Sombra en el header al hacer scroll
  const header = document.getElementById("site-header");
  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 20);
  });

  // 3. Animación Reveal al hacer scroll
  const revealEls = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealEls.forEach((el) => observer.observe(el));

  // 4. Filtros de galería
  const filterBtns = document.querySelectorAll(".filter-btn");
  const galleryItems = Array.from(document.querySelectorAll(".gallery-item"));

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const filter = btn.dataset.filter;
      galleryItems.forEach((item) => {
        const match = filter === "all" || item.dataset.category === filter;
        item.classList.toggle("hidden", !match);
      });
    });
  });

  // 5. Lightbox
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxDownloadBtn = document.getElementById("lightbox-download");
  const closeBtn = document.getElementById("lightbox-close");
  const prevBtn = document.getElementById("lightbox-prev");
  const nextBtn = document.getElementById("lightbox-next");

  const downloadModal = document.getElementById("download-modal");
  const downloadModalClose = document.getElementById("download-modal-close");
  const downloadModalName = document.getElementById("download-modal-name");
  const dlWithFrameBtn = document.getElementById("dl-with-frame");
  const dlWithoutFrameBtn = document.getElementById("dl-without-frame");

  let visibleItems = [];
  let currentIndex = 0;
  let pendingDownload = { url: "", title: "" };

  function getHighQualityUrl(url) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname.includes("unsplash.com")) {
        parsed.searchParams.delete("w");
        parsed.searchParams.set("q", "100");
        return parsed.toString();
      }
    } catch {
      // Si es una ruta relativa local, se devuelve tal cual
    }
    return url;
  }

  function openDownloadModal(url, title) {
    pendingDownload = { url, title };
    downloadModalName.textContent = title || "Fotografía de la sesión";
    downloadModal.classList.add("open");
    downloadModal.setAttribute("aria-hidden", "false");
  }

  function closeDownloadModal() {
    downloadModal.classList.remove("open");
    downloadModal.setAttribute("aria-hidden", "true");
  }

  function triggerBlobDownload(blob, filename) {
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
  }

  async function downloadImage(url, title, withFrame = false) {
    const hqUrl = getHighQualityUrl(url);
    const safeName = (title || "navidad-familia")
      .toLowerCase()
      .replace(/[^a-z0-9áéíóúñ]+/gi, "-")
      .replace(/(^-|-$)/g, "");
    const suffix = withFrame ? "-con-marco" : "";
    const filename = `${safeName}${suffix}-bjorn-studio.jpg`;

    try {
      const response = await fetch(hqUrl);
      if (!response.ok) throw new Error("Error al descargar");
      const blob = await response.blob();

      if (!withFrame) {
        triggerBlobDownload(blob, filename);
        return;
      }

      // Dibujar marco de estudio en máxima resolución
      const imgBitmap = await createImageBitmap(blob);
      const pad = Math.round(Math.min(imgBitmap.width, imgBitmap.height) * 0.045);
      const bottomExtra = Math.round(pad * 1.15);
      const outCanvas = document.createElement("canvas");
      outCanvas.width = imgBitmap.width + pad * 2;
      outCanvas.height = imgBitmap.height + pad * 2 + bottomExtra;

      const octx = outCanvas.getContext("2d");
      octx.fillStyle = "#ffffff";
      octx.fillRect(0, 0, outCanvas.width, outCanvas.height);

      // Filete dorado exterior sutil
      octx.strokeStyle = "rgba(198, 159, 89, 0.55)";
      octx.lineWidth = Math.max(2, Math.round(pad * 0.06));
      octx.strokeRect(
        pad * 0.45,
        pad * 0.45,
        outCanvas.width - pad * 0.9,
        outCanvas.height - pad * 0.9
      );

      // Fotografía
      octx.drawImage(imgBitmap, pad, pad);

      // Firma discreta en el marco inferior
      octx.fillStyle = "#6e655f";
      octx.font = `500 ${Math.max(18, Math.round(pad * 0.42))}px Georgia, serif`;
      octx.textAlign = "center";
      octx.fillText(
        "Björn Studio  •  Navidad en Familia",
        outCanvas.width / 2,
        outCanvas.height - pad * 0.65
      );

      outCanvas.toBlob(
        (framedBlob) => {
          if (framedBlob) {
            triggerBlobDownload(framedBlob, filename);
          } else {
            triggerBlobDownload(blob, filename);
          }
        },
        "image/jpeg",
        0.96
      );
    } catch {
      window.open(hqUrl, "_blank", "noopener,noreferrer");
    }
  }

  function updateVisibleItems() {
    visibleItems = galleryItems.filter((item) => !item.classList.contains("hidden"));
  }

  function showSlide(index) {
    if (!visibleItems.length) return;
    currentIndex = (index + visibleItems.length) % visibleItems.length;
    const item = visibleItems[currentIndex];
    const img = item.querySelector("img");
    const title = item.querySelector("h3")?.textContent || "";

    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxTitle.textContent = title;
    lightboxCounter.textContent = `${currentIndex + 1} / ${visibleItems.length}`;
  }

  function openLightbox(item) {
    updateVisibleItems();
    const idx = visibleItems.indexOf(item);
    showSlide(idx >= 0 ? idx : 0);
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  galleryItems.forEach((item) => {
    const img = item.querySelector("img");
    const title = item.querySelector("h3")?.textContent || "foto-navidad";

    const dlBtn = document.createElement("button");
    dlBtn.type = "button";
    dlBtn.className = "card-download-btn";
    dlBtn.textContent = "↓ Descargar";
    dlBtn.title = "Descargar en máxima calidad";
    dlBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openDownloadModal(img.src, title);
    });
    item.appendChild(dlBtn);

    item.addEventListener("click", () => openLightbox(item));
  });

  lightboxDownloadBtn.addEventListener("click", () => {
    const item = visibleItems[currentIndex];
    if (!item) return;
    const img = item.querySelector("img");
    const title = item.querySelector("h3")?.textContent || "foto-navidad";
    openDownloadModal(img.src, title);
  });

  downloadModalClose.addEventListener("click", closeDownloadModal);
  downloadModal.addEventListener("click", (e) => {
    if (e.target === downloadModal) closeDownloadModal();
  });

  dlWithFrameBtn.addEventListener("click", () => {
    closeDownloadModal();
    downloadImage(pendingDownload.url, pendingDownload.title, true);
  });

  dlWithoutFrameBtn.addEventListener("click", () => {
    closeDownloadModal();
    downloadImage(pendingDownload.url, pendingDownload.title, false);
  });

  closeBtn.addEventListener("click", closeLightbox);
  prevBtn.addEventListener("click", () => showSlide(currentIndex - 1));
  nextBtn.addEventListener("click", () => showSlide(currentIndex + 1));

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showSlide(currentIndex - 1);
    if (e.key === "ArrowRight") showSlide(currentIndex + 1);
  });
})();
